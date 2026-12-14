import torch


class SAM(torch.optim.Optimizer):
    """
    Sharpness-Aware Minimization (Foret et al., 2021) around a base optimizer.

    Usage, per training step:
        loss_fn(w).backward();         opt.first_step(zero_grad=True)   # w -> w + e
        loss_fn(w + e).backward();     opt.second_step(zero_grad=True)  # back to w, base step

    first_step moves every parameter by e = rho * g / ||g|| (g = current
    gradient, ||g|| its global L2 norm). second_step restores the original
    weights and lets the base optimizer step with the gradient computed at
    the perturbed point.
    """

    def __init__(self, params, base_optimizer, rho=0.05, **kwargs):
        if rho < 0:
            raise ValueError(f"rho must be non-negative, got {rho}")
        defaults = dict(rho=rho, **kwargs)
        super(SAM, self).__init__(params, defaults)

        self.base_optimizer = base_optimizer(self.param_groups, **kwargs)

    @torch.no_grad()
    def first_step(self, zero_grad=True):
        grad_norm = self._grad_norm()

        for group in self.param_groups:
            scale = group["rho"] / (grad_norm + 1e-12)

            for p in group["params"]:
                if p.grad is None:
                    continue

                e_w = p.grad * scale.to(p)
                p.add_(e_w)
                self.state[p]["e_w"] = e_w

        if zero_grad:
            self.zero_grad()

    @torch.no_grad()
    def second_step(self, zero_grad=True):
        # Restore every parameter that was perturbed, even if it got no
        # gradient at the perturbed point.
        for group in self.param_groups:
            for p in group["params"]:
                e_w = self.state[p].pop("e_w", None)
                if e_w is not None:
                    p.sub_(e_w)

        self.base_optimizer.step()

        if zero_grad:
            self.zero_grad()

    def step(self, closure=None):
        raise RuntimeError("SAM needs two passes: call first_step() and "
                           "second_step() instead of step().")

    def _grad_norm(self):
        device = self.param_groups[0]["params"][0].device
        norm = torch.norm(
            torch.stack([
                p.grad.norm(p=2).to(device)
                for group in self.param_groups
                for p in group["params"]
                if p.grad is not None
            ]),
            p=2
        )
        return norm
