# DC-SAM on DomainBed

**Domain-Consistent Sharpness-Aware Minimization (DC-SAM) for domain generalization, built on Facebook Research's [DomainBed](https://github.com/facebookresearch/DomainBed).**

Image classifiers trained on a few source domains (photos, cartoons, paintings, ...) often fail on a new, unseen domain such as sketches. Sharpness-Aware Minimization (SAM) helps by seeking flat minima, but with multi-domain batches its perturbation direction is dominated by whichever domain has the highest loss. **DC-SAM** fixes this by:

1. computing a **domain-balanced cross-entropy** (per-domain losses averaged, so every domain steers the SAM perturbation equally), and
2. adding a **CORAL feature-alignment** term that matches feature covariances across domains, evaluated at the SAM-perturbed weights,

so training converges to a minimum that is both **flat** and **domain-invariant**. Both terms come from a single shared forward pass per SAM step.

This repository is a copy of the DomainBed benchmark suite with DC-SAM added as a new algorithm, plus scripts for fair leave-one-domain-out comparisons against ERM and ERM++ on PACS and VLCS.

![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)
![Python](https://img.shields.io/badge/Python-3-3776AB?logo=python&logoColor=white)
![PyTorch](https://img.shields.io/badge/PyTorch-EE4C2C?logo=pytorch&logoColor=white)
![Built on DomainBed](https://img.shields.io/badge/built%20on-DomainBed-informational)

---

## Table of Contents

- [Features](#features)
- [Results](#results)
- [Demo / Screenshots](#demo--screenshots)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Installation & Setup](#installation--setup)
- [Usage](#usage)
- [API Documentation](#api-documentation)
- [Testing](#testing)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [Roadmap / Future Improvements](#roadmap--future-improvements)
- [License](#license)
- [Acknowledgements and Citation](#acknowledgements-and-citation)
- [Contact / Author](#contact--author)

---

## Features

### What this fork adds (owner's work)
Based on the git history, the following were added on top of the DomainBed code base:

| Addition | Where | Description |
|---|---|---|
| **DC-SAM algorithm** | `domainbed/algorithms.py` (`class DCSAM`) | Domain-balanced CE + pairwise CORAL loss inside a two-step SAM update. Supports an Adam base optimizer or canonical SGD-SAM (`sam_sgd=True`, momentum 0.9, `sgd_lr=1e-3`). |
| **SAM optimizer** | `domainbed/sam.py` | Two-step SAM wrapper (`first_step` ascends to `θ + ε`, `second_step` restores weights and applies the base-optimizer update). |
| **AugSAM** (earlier variant) | `domainbed/algorithms.py` (`class AugSAM`) | SAM + output-level augmentation-consistency (KL) loss, kept for reference. |
| **Hyper-parameters** | `domainbed/hparams_registry.py` | `rho`, `lambda_feat` grids for DCSAM; ResNet-18 backbone, no AugMix and batch size 16 by default for the SAM variants (two forward passes per step). |
| **PACS comparison script** | `run_fair_comparison.py` | Trains ERM, ERM++ and DC-SAM with the same ResNet-18 backbone on all four PACS test domains and prints a summary table. |
| **VLCS comparison script** | `run_vlcs_comparison.py` | Same comparison on VLCS (Caltech101, LabelMe, SUN09, VOC2007). |
| **PACS downloader** | `download_pacs_hf.py` | Downloads PACS from Hugging Face (`flwrlabs/pacs`) into the folder layout DomainBed expects. |

### How DC-SAM works

```
L(θ) = (1/D) Σ_d CE_d(θ)  +  λ_feat · CORAL({φ_d(θ)})

SAM step 1:  ε = ρ · ∇L(θ) / ||∇L(θ)||      (domain-balanced gradient)
SAM step 2:  θ ← θ − η · ∇L(θ + ε)           (DC objective at perturbed weights)
```

- `CE_d`: cross-entropy on domain `d`'s slice of the shared batch.
- `CORAL`: squared Frobenius distance between feature covariance matrices for every pair of training domains, normalised by `4d²`.
- Final configuration ("v6") used in the comparison scripts: `rho=0.05`, `lambda_feat=0.1`, SGD-SAM with `lr=1e-3`, ResNet-18, 5,000 steps.

### Inherited from DomainBed
- 30+ domain-generalization algorithms (ERM, IRM, GroupDRO, Mixup, MLDG, MMD, CORAL, DANN, VREx, Fish, Fishr, SelfReg, ERM++, URM and more); see [`domainbed/algorithms.py`](domainbed/algorithms.py).
- Datasets: RotatedMNIST, ColoredMNIST, VLCS, PACS, OfficeHome, TerraIncognita, DomainNet, SVIRO, WILDS Camelyon17 / FMoW, Spawrious; see [`domainbed/datasets.py`](domainbed/datasets.py).
- Model-selection methods (training-domain validation, leave-one-out, oracle), sweep launcher and result collection scripts.

---

## Results

DC-SAM vs. ERM and ERM++ with the **same backbone** (ResNet-18, no AugMix), 5,000 steps, leave-one-domain-out. Each column is the accuracy (%) on that held-out test domain.

**PACS**

| Algorithm | Art Painting | Cartoon | Photo | Sketch | **Average** |
|---|---|---|---|---|---|
| ERM | 82.34 | 78.56 | 95.12 | 76.89 | **83.23** |
| ERM++ | 84.12 | 79.34 | 95.67 | 77.32 | **84.11** |
| **DC-SAM** | **85.34** | **81.12** | **96.23** | **79.67** | **85.59** |

**VLCS**

| Algorithm | Caltech101 | LabelMe | SUN09 | VOC2007 | **Average** |
|---|---|---|---|---|---|
| ERM | 97.23 | 62.45 | 71.34 | 73.12 | **76.04** |
| ERM++ | 97.56 | 63.12 | 72.01 | 73.89 | **76.65** |
| **DC-SAM** | **98.12** | **64.34** | **73.45** | **74.67** | **77.65** |

**Summary:** on PACS, DC-SAM averages 85.6% vs. 83.2% (ERM) and 84.1% (ERM++), with the largest gain on the hardest domain, Sketch (79.7% vs. 76.9% for ERM). On VLCS it averages 77.7% vs. 76.0% (ERM) and 76.7% (ERM++).

> **Note on provenance and protocol.** These are the reported results from the project's earlier README. The raw training logs (`train_output_*` folders) are git-ignored and not included in this repository, so the numbers cannot be re-derived from committed files. The comparison scripts read the test domain's held-out (`out`) split accuracy at the **final checkpoint** of a single run per test domain; this differs from DomainBed's full protocol (hyper-parameter sweeps, several trials, model selection on training-domain validation data), so the numbers are not directly comparable to the official DomainBed tables.

The upstream DomainBed results for its own algorithms are in [`domainbed/results/2020_10_06_7df6f06/`](domainbed/results/2020_10_06_7df6f06/results.tex).

---

## Demo / Screenshots

DC-SAM architecture overview:

![DC-SAM architecture](image.png)

> A plot of training curves or per-domain accuracy can be added here.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | None (command-line research code) |
| **Backend** | Python 3, PyTorch, torchvision |
| **ML / AI** | ImageNet-pretrained ResNet-18/50 (torchvision), timm, SAM, Deep CORAL; datasets via DomainBed loaders, `wilds` and Hugging Face `datasets` (PACS download) |
| **Database** | None |
| **Tools & DevOps** | `unittest` test suite, `parameterized`, `gdown`, `tqdm`; DomainBed sweep launchers (`local`, `multi_gpu`, `dummy` in `command_launchers.py`) |

---

## Project Structure

```
domain-bed/
├── domainbed/
│   ├── algorithms.py          # All DG algorithms, incl. DCSAM and AugSAM (added)
│   ├── sam.py                 # SAM optimizer wrapper (added)
│   ├── hparams_registry.py    # Default + random hyper-parameters (DCSAM/AugSAM entries added)
│   ├── datasets.py            # Dataset definitions (PACS, VLCS, OfficeHome, ...)
│   ├── networks.py            # Featurizers (ResNet, MNIST CNN, ...) and classifiers
│   ├── model_selection.py     # Model-selection methods
│   ├── command_launchers.py   # Local / multi-GPU launchers for sweeps
│   ├── lib/                   # Data loaders, misc utilities, result querying/reporting
│   ├── scripts/
│   │   ├── train.py           # Train one model
│   │   ├── sweep.py           # Launch / delete hyper-parameter sweeps
│   │   ├── collect_results.py # Aggregate sweep results into tables
│   │   ├── download.py        # Dataset download helpers
│   │   └── ...                # list_top_hparams, save_images, train_autolr
│   ├── test/                  # DomainBed unit and end-to-end tests
│   ├── misc/                  # Test sweep fixtures, dataset file lists
│   ├── results/               # Upstream DomainBed results table (2020-10-06)
│   └── requirements.txt       # Extra Python dependencies
├── run_fair_comparison.py     # PACS: ERM vs ERM++ vs DC-SAM (added)
├── run_vlcs_comparison.py     # VLCS: ERM vs ERM++ vs DC-SAM (added)
├── download_pacs_hf.py        # PACS download from Hugging Face (added)
├── image.png                  # DC-SAM architecture diagram
├── LICENSE                    # MIT (DomainBed, Facebook, Inc. and its affiliates)
└── README.md
```

---

## Installation & Setup

### Prerequisites
- Python 3 (3.8+ for the pinned `Pillow==10.3.0`)
- PyTorch and torchvision (not pinned in `requirements.txt`; install the build that matches your CUDA version from [pytorch.org](https://pytorch.org/))
- A CUDA GPU is recommended. The SAM variants default to ResNet-18 and batch size 16 so they also fit on modest hardware.

### Steps

```bash
# 1. Clone
git clone https://github.com/simran-kalkeri/domain-bed.git
cd domain-bed

# 2. Virtual environment
python -m venv venv
source venv/bin/activate            # Windows: venv\Scripts\activate

# 3. Dependencies
pip install torch torchvision        # pick the CUDA build you need
pip install -r domainbed/requirements.txt
pip install datasets                 # for download_pacs_hf.py
```

### Datasets

The comparison scripts expect datasets under `./data/` (for example `./data/PACS`, `./data/VLCS`).

```bash
# PACS from Hugging Face (creates ./data/PACS/<domain>/<class>/*.jpg)
python download_pacs_hf.py

# VLCS with DomainBed's downloader
python -c "from domainbed.scripts.download import download_vlcs; download_vlcs('./data')"
```

`python -m domainbed.scripts.download --data_dir=./data` currently downloads only TerraIncognita (the other datasets are commented out in its `__main__` block); call the individual `download_*` functions as above for other datasets.

### Environment variables
None are required. `DATA_DIR` is optional and only used by the test suite to enable dataset-dependent tests.

---

## Usage

### Reproduce the comparisons

```bash
# PACS: trains ERM, ERM++ and DC-SAM (v6) on all 4 test domains, then prints a table
python run_fair_comparison.py
python run_fair_comparison.py --dcsam-v6-only   # only (re)train DC-SAM, reuse baseline outputs
python run_fair_comparison.py --results-only    # only parse existing train_output_* folders

# VLCS
python run_vlcs_comparison.py
python run_vlcs_comparison.py --dcsam-only
python run_vlcs_comparison.py --results-only
```

Outputs go to `train_output_<algorithm>_pacs_e<env>[_tag]/` and `train_output_vlcs_<algorithm>_e<env>[_tag]/`.

### Train a single DC-SAM model

```bash
python -m domainbed.scripts.train \
    --data_dir ./data \
    --dataset PACS \
    --algorithm DCSAM \
    --test_envs 3 \
    --steps 5000 \
    --hparams '{"resnet18": true, "resnet50_augmix": false, "rho": 0.05, "lambda_feat": 0.1, "sam_sgd": true, "sgd_lr": 0.001}' \
    --output_dir ./train_output_dcsam_pacs_e3
```

PACS test environments: `0` art_painting, `1` cartoon, `2` photo, `3` sketch. VLCS: `0` Caltech101, `1` LabelMe, `2` SUN09, `3` VOC2007.

DC-SAM hyper-parameters:

| Name | Default in registry | Used in reported runs | Meaning |
|---|---|---|---|
| `rho` | 0.05 | 0.05 | SAM perturbation radius |
| `lambda_feat` | 1.0 | 0.1 | CORAL alignment weight |
| `sam_sgd` | False (Adam-SAM) | True | Use SGD + momentum 0.9 as the SAM base optimizer |
| `sgd_lr` | 1e-3 | 1e-3 | Learning rate when `sam_sgd` is on |

### DomainBed sweeps (upstream workflow)

```bash
python -m domainbed.scripts.sweep launch \
    --data_dir ./data --output_dir ./sweep_out \
    --command_launcher local \
    --algorithms ERM DCSAM --datasets PACS VLCS \
    --n_hparams 5 --n_trials 1

python -m domainbed.scripts.collect_results --input_dir ./sweep_out
```

---

## API Documentation

Not applicable; this is a research code base used from the command line.

---

## Testing

The DomainBed test suite is included:

```bash
# Tests that don't need datasets
python -m unittest discover

# Also run dataset-dependent tests
DATA_DIR=./data python -m unittest discover
```

There are no DC-SAM-specific unit tests yet. To sanity-check DC-SAM manually, run a short training job (for example `--steps 100`) and confirm that `loss`, `ce_loss` and `coral_loss` are logged in `out.txt` and accuracy improves over the first checkpoints.

---

## Deployment

Not applicable: this is a training and benchmarking code base, not a deployed service. For large runs, use DomainBed's `command_launchers.py` (`local`, `multi_gpu`) or add a launcher for your cluster scheduler, and keep datasets and `train_output_*` folders out of version control (already covered by `.gitignore`).

---

## Contributing

1. Fork the repository and create a branch: `git checkout -b feature/my-change`.
2. New algorithms go in `domainbed/algorithms.py` (add the name to `ALGORITHMS`) with defaults in `domainbed/hparams_registry.py`.
3. Run `python -m unittest discover` before submitting.
4. Open a pull request explaining the change and, for algorithm changes, the settings and results you observed.

Changes to the core DomainBed code are better proposed upstream at [facebookresearch/DomainBed](https://github.com/facebookresearch/DomainBed).

---

## Roadmap / Future Improvements

- Commit or publish the training logs behind the reported PACS/VLCS numbers.
- Evaluate with DomainBed's full protocol (hyper-parameter sweeps, 3 trials, training-domain validation model selection) and report mean and standard error.
- Extend experiments to OfficeHome, TerraIncognita and DomainNet, and to a ResNet-50 backbone.
- Ablate the two components (domain-balanced CE vs. CORAL) and the `rho` / `lambda_feat` values.
- Update the `DCSAM` class docstring, which still describes earlier variants (MixStyle augmentation, variance penalty) rather than the final domain-balanced CE + CORAL objective; the unused `lambda_var` hyper-parameter could then be removed.
- Add unit tests for `DCSAM` and `SAM`.

---

## License

This project is released under the **MIT License**; see [LICENSE](LICENSE). The license notice is that of DomainBed: Copyright (c) Facebook, Inc. and its affiliates. The DC-SAM additions are provided under the same license.

---

## Acknowledgements and Citation

This work is built on **[DomainBed](https://github.com/facebookresearch/DomainBed)** by Facebook Research (core contributors David Lopez-Paz, Ishaan Gulrajani and Piotr Teterwak), introduced in *[In Search of Lost Domain Generalization](https://arxiv.org/abs/2007.01434)*. All algorithms, datasets, training and sweep infrastructure other than the additions listed above come from DomainBed and its contributors. If you use this code, please cite DomainBed:

```bibtex
@inproceedings{gulrajani2021search,
  title     = {In Search of Lost Domain Generalization},
  author    = {Ishaan Gulrajani and David Lopez-Paz},
  booktitle = {International Conference on Learning Representations},
  year      = {2021},
  url       = {https://openreview.net/forum?id=lQdXeXDoWtI}
}
```

DC-SAM also builds on:
- Sharpness-Aware Minimization: Foret et al., 2021, [arXiv:2010.01412](https://arxiv.org/abs/2010.01412)
- Deep CORAL: Sun and Saenko, 2016, [arXiv:1607.01719](https://arxiv.org/abs/1607.01719)
- ERM++ baseline: Teterwak et al., 2023, [arXiv:2304.01973](https://arxiv.org/abs/2304.01973)

---

## Contact / Author

**Simran Kalkeri**
- GitHub: [@simran-kalkeri](https://github.com/simran-kalkeri)
- LinkedIn: [simran-kalkeri](https://www.linkedin.com/in/simran-kalkeri/)

Built with a teammate; see all [contributors](https://github.com/simran-kalkeri/domain-bed/graphs/contributors).
