"""CPU unit tests for the SAM optimizer, the CORAL distance, and the SAM and
DCSAM algorithms. Run with:  python -m unittest domainbed.test.test_sam_dcsam
"""

import copy
import types
import unittest

import torch

from domainbed import algorithms, datasets, hparams_registry
from domainbed.sam import SAM as SAMOptimizer


def make_minibatches(dataset, batch_size=8, n_domains=3):
    out = []
    for env in list(dataset)[:n_domains]:
        x = torch.stack([env[i][0] for i in range(batch_size)])
        y = torch.stack([torch.as_tensor(env[i][1]) for i in range(batch_size)])
        out.append((x, y))
    return out


def build(algorithm, dataset_name="Debug28", **overrides):
    hparams = hparams_registry.default_hparams(algorithm, dataset_name)
    hparams.update(overrides)
    dataset = datasets.get_dataset_class(dataset_name)("", [], hparams)
    torch.manual_seed(0)
    algo = algorithms.get_algorithm_class(algorithm)(
        dataset.input_shape, dataset.num_classes, len(dataset), hparams)
    return algo, dataset


def flat_params(module):
    return torch.cat([p.detach().flatten() for p in module.parameters()])


class TestSAMOptimizer(unittest.TestCase):

    def setUp(self):
        torch.manual_seed(0)
        self.target = torch.randn(5)
        self.w = torch.nn.Parameter(torch.randn(5))

    def loss(self, w):
        # Non-quadratic so the gradient at the perturbed point differs.
        return ((w - self.target) ** 4).sum()

    def test_first_step_moves_rho_along_gradient(self):
        rho = 0.1
        opt = SAMOptimizer([self.w], torch.optim.SGD, rho=rho, lr=0.01)
        w0 = self.w.detach().clone()
        self.loss(self.w).backward()
        g = self.w.grad.detach().clone()
        opt.first_step(zero_grad=True)
        step = self.w.detach() - w0
        self.assertAlmostEqual(step.norm().item(), rho, places=5)
        cos = torch.nn.functional.cosine_similarity(step, g, dim=0)
        self.assertAlmostEqual(cos.item(), 1.0, places=5)
        self.assertIsNone(self.w.grad)

    def test_second_step_uses_gradient_at_perturbed_point(self):
        rho, lr = 0.1, 0.01
        opt = SAMOptimizer([self.w], torch.optim.SGD, rho=rho, lr=lr)
        w0 = self.w.detach().clone()

        self.loss(self.w).backward()
        g0 = self.w.grad.detach().clone()
        opt.first_step(zero_grad=True)
        w_adv = (w0 + rho * g0 / g0.norm()).requires_grad_()
        g_adv = torch.autograd.grad(self.loss(w_adv), w_adv)[0]

        self.loss(self.w).backward()
        opt.second_step(zero_grad=True)

        expected = w0 - lr * g_adv
        self.assertTrue(torch.allclose(self.w.detach(), expected, atol=1e-6))
        # It is a real descent step from w0 (not from the perturbed point).
        self.assertLess(self.loss(self.w).item(), self.loss(w0).item())

    def test_second_step_restores_params_without_gradient(self):
        other = torch.nn.Parameter(torch.ones(3))
        opt = SAMOptimizer([self.w, other], torch.optim.SGD, rho=0.1, lr=0.0)
        w0, o0 = self.w.detach().clone(), other.detach().clone()
        (self.loss(self.w) + other.sum() ** 2).backward()
        opt.first_step(zero_grad=True)
        self.assertFalse(torch.equal(other.detach(), o0))
        self.loss(self.w).backward()      # no gradient reaches `other` now
        opt.second_step(zero_grad=True)
        self.assertTrue(torch.allclose(other.detach(), o0))
        self.assertTrue(torch.allclose(self.w.detach(), w0))  # lr = 0

    def test_plain_step_is_refused(self):
        opt = SAMOptimizer([self.w], torch.optim.SGD, rho=0.1, lr=0.01)
        with self.assertRaises(RuntimeError):
            opt.step()


class TestCoralDistance(unittest.TestCase):
    """AbstractMMD.mmd with the mean/covariance kernel (used by CORAL and DCSAM)."""

    def coral(self, x, y):
        stub = types.SimpleNamespace(kernel_type="mean_cov")
        return algorithms.AbstractMMD.mmd(stub, x, y).item()

    def test_zero_for_identical_statistics(self):
        x = torch.randn(64, 10)
        self.assertAlmostEqual(self.coral(x, x.clone()), 0.0, places=7)
        # Same samples in a different order: same mean and covariance.
        self.assertAlmostEqual(self.coral(x, x[torch.randperm(64)]), 0.0, places=6)

    def test_positive_when_covariance_differs(self):
        x = torch.randn(64, 10)
        self.assertGreater(self.coral(x, 2 * x), 1e-3)

    def test_positive_when_mean_differs(self):
        x = torch.randn(64, 10)
        self.assertGreater(self.coral(x, x + 1.0), 1e-3)


class TestSAMAndDCSAM(unittest.TestCase):

    def test_init_update_predict(self):
        for name in ["ERM", "SAM", "CORAL", "DCSAM"]:
            with self.subTest(algorithm=name):
                algo, dataset = build(name)
                mbs = make_minibatches(dataset)
                before = flat_params(algo)
                for _ in range(2):
                    stats = algo.update(mbs)
                    self.assertIn("loss", stats)
                self.assertFalse(torch.equal(before, flat_params(algo)))
                algo.eval()
                out = algo.predict(mbs[0][0])
                self.assertEqual(list(out.shape), [8, dataset.num_classes])

    def test_dcsam_reports_coral_objective(self):
        """DCSAM's loss is CORAL's loss: same weights -> same loss and penalty."""
        coral, dataset = build("CORAL")
        dcsam, _ = build("DCSAM")
        dcsam.network.load_state_dict(coral.network.state_dict())
        mbs = make_minibatches(dataset)
        a = coral.update(mbs)
        b = dcsam.update(mbs)
        self.assertAlmostEqual(a["loss"], b["loss"], places=5)
        self.assertAlmostEqual(a["penalty"], b["penalty"], places=5)
        self.assertGreater(b["penalty"], 0.0)

    def test_rho_zero_reduces_to_base_algorithm(self):
        """With rho = 0 the SAM step is an ordinary Adam step."""
        for sam_name, base_name in [("SAM", "ERM"), ("DCSAM", "CORAL")]:
            with self.subTest(algorithm=sam_name):
                base, dataset = build(base_name)
                sam, _ = build(sam_name, rho=0.0)
                sam.network.load_state_dict(base.network.state_dict())
                mbs = make_minibatches(dataset)
                for _ in range(3):
                    base.update(mbs)
                    sam.update(mbs)
                self.assertTrue(torch.allclose(flat_params(base),
                                               flat_params(sam), atol=1e-5))

    def test_rho_positive_changes_the_step(self):
        base, dataset = build("ERM")
        sam, _ = build("SAM", rho=0.05)
        sam.network.load_state_dict(base.network.state_dict())
        mbs = make_minibatches(dataset)
        base.update(mbs)
        sam.update(mbs)
        self.assertFalse(torch.allclose(flat_params(base), flat_params(sam),
                                        atol=1e-6))


class TestHparams(unittest.TestCase):

    def test_shared_defaults_match_erm(self):
        for dataset in ["PACS", "VLCS", "Debug28"]:
            erm = hparams_registry.default_hparams("ERM", dataset)
            for name in ["SAM", "CORAL", "DCSAM"]:
                hp = hparams_registry.default_hparams(name, dataset)
                for key in ["batch_size", "lr", "weight_decay", "resnet18",
                            "resnet50_augmix"]:
                    self.assertEqual(hp[key], erm[key], (dataset, name, key))

    def test_dcsam_uses_sam_and_coral_settings(self):
        for seed in [0, 1, 7]:
            fn = (hparams_registry.default_hparams if seed == 0 else
                  lambda a, d: hparams_registry.random_hparams(a, d, seed))
            dc = fn("DCSAM", "PACS")
            self.assertEqual(dc["rho"], fn("SAM", "PACS")["rho"])
            self.assertEqual(dc["mmd_gamma"], fn("CORAL", "PACS")["mmd_gamma"])
        self.assertNotIn("lambda_feat", hparams_registry.default_hparams("DCSAM", "PACS"))
        self.assertNotIn("lambda_var", hparams_registry.default_hparams("DCSAM", "PACS"))


if __name__ == "__main__":
    unittest.main()
