# DC-SAM on DomainBed

**DC-SAM (Domain-Consistent Sharpness-Aware Minimization): DomainBed's CORAL objective trained with SAM, with a fair, seeded comparison against ERM, SAM and CORAL on PACS and VLCS. Result: plain SAM did best; DC-SAM came second. Built on Facebook Research's [DomainBed](https://github.com/facebookresearch/DomainBed).**

**Project site: [simran-kalkeri.github.io/domain-bed](https://simran-kalkeri.github.io/domain-bed/)**. It explains the idea with two small interactive demos (SAM and CORAL), and a grid of all 96 runs with their accuracies, built from the committed logs.

Image classifiers trained on a few source domains (photos, cartoons, paintings, ...) often fail on a new, unseen domain such as sketches. Two well-known ideas attack this from different sides:

- **SAM** (Sharpness-Aware Minimization) looks for *flat* minima, which tend to generalize better.
- **CORAL** adds a penalty that makes the feature statistics (mean and covariance) of the training domains match, so the features are more *domain-invariant*.

**DC-SAM combines them:** it minimises the CORAL loss with SAM's two-step update, so the domain-alignment penalty is also evaluated at the perturbed weights. The four methods form a 2×2 ablation:

| | Adam update | SAM update |
|---|---|---|
| **Cross-entropy** | ERM | SAM |
| **Cross-entropy + CORAL** | CORAL | **DC-SAM** |

This repository is a copy of the DomainBed code base with SAM and DC-SAM added and scripts that train all four under identical settings. The logs of all 96 comparison runs are committed, and every number in [Results](#results) is rebuilt from them.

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

| Addition | Where | Description |
|---|---|---|
| **DC-SAM algorithm** | `domainbed/algorithms.py` (`class DCSAM`) | DomainBed's CORAL loss minimised with a two-step SAM update (Adam base optimizer). |
| **SAM algorithm** | `domainbed/algorithms.py` (`class SAM`) | Plain SAM on the ERM loss, the baseline DC-SAM must beat. |
| **SAM optimizer** | `domainbed/sam.py` | Two-step SAM wrapper: `first_step` moves to `w + e`, `second_step` restores `w` and applies the base-optimizer update. |
| **AugSAM** (earlier variant) | `domainbed/algorithms.py` (`class AugSAM`) | SAM + output-level augmentation-consistency (KL) loss. Kept for reference, not evaluated here. |
| **Hyper-parameters** | `domainbed/hparams_registry.py` | `rho` for SAM and DC-SAM, `mmd_gamma` for DC-SAM (same default and range as CORAL). Batch size, learning rate and backbone are the same as ERM's. |
| **Comparison script** | `run_comparison.py` | Trains ERM, SAM, CORAL and DC-SAM with identical settings, leave-one-domain-out, over several seeds. |
| **Results table** | `results_table.py` | Builds the Results tables from the committed logs, with DomainBed's model selection. |
| **Server sweep script** | `scripts/run_full_sweep.sh` | One command for a Linux GPU server: gets the data, runs the whole comparison, writes `results/` and the tables. |
| **Kaggle runner** | `scripts/kaggle/` | Runs jobs on a free Kaggle GPU machine (2× T4) and downloads the logs. |
| **Raw results** | `results/` | DomainBed `results.jsonl` logs of all 96 runs reported in Results, plus the generated tables. |
| **Tests** | `domainbed/test/test_sam_dcsam.py` | CPU tests for the SAM optimizer, the CORAL distance, SAM and DC-SAM. |
| **PACS downloader** | `download_pacs_hf.py` | Downloads PACS from Hugging Face (`flwrlabs/pacs`) into the layout DomainBed expects. |

### How DC-SAM works

```
L(w) = mean_d CE_d(w)  +  mmd_gamma · mean_{d<d'} CORAL(φ_d(w), φ_d'(w))

SAM step 1:  e = rho · ∇L(w) / ||∇L(w)||     (move to the "sharpest" nearby point)
SAM step 2:  w ← AdamStep(w, ∇L(w + e))       (use the gradient there, applied at w)
```

- `CE_d`: cross-entropy on training domain `d`. Every domain has the same batch size, so this is the same as the pooled cross-entropy that ERM uses; DC-SAM does no extra domain re-weighting.
- `CORAL(a, b)`: squared difference of the feature means plus squared difference of the feature covariance matrices (both averaged over entries), exactly as in DomainBed's `CORAL`.
- `φ_d`: the ResNet features of domain `d`'s images.
- With `mmd_gamma = 0` DC-SAM is SAM; with `rho = 0` it is CORAL. The tests check both.
- Cost: two forward/backward passes per step, like SAM, so about twice ERM's compute per step.

### Inherited from DomainBed
- 30+ domain-generalization algorithms (ERM, IRM, GroupDRO, Mixup, MLDG, MMD, CORAL, DANN, VREx, Fish, Fishr, SelfReg, ERM++, URM and more); see [`domainbed/algorithms.py`](domainbed/algorithms.py).
- Datasets: RotatedMNIST, ColoredMNIST, VLCS, PACS, OfficeHome, TerraIncognita, DomainNet, SVIRO, WILDS Camelyon17 / FMoW, Spawrious; see [`domainbed/datasets.py`](domainbed/datasets.py).
- Model-selection methods (training-domain validation, leave-one-out, oracle), sweep launcher and result collection scripts.

---

## Results

**In short:** on both datasets, **plain SAM is the best of the four**. DC-SAM comes second: it beats ERM and CORAL, but adding the CORAL term to SAM lowered the average by 0.7–0.8 points instead of raising it. CORAL alone is no better than ERM on average. Where CORAL does help (PACS Sketch, VLCS SUN09), DC-SAM is the best method on that domain, but it loses ground on the others.

All numbers below come from the 96 runs whose logs are committed in [`results/`](results/) (2 datasets × 4 algorithms × 4 test domains × 3 seeds) and can be rebuilt with `python results_table.py`. Each cell is the test-domain accuracy (%) of the checkpoint picked by training-domain validation, as mean ± standard deviation over 3 seeds.

**PACS** (test domain in each column)

| Algorithm | Art painting | Cartoon | Photo | Sketch | **Average** |
|---|---:|---:|---:|---:|---:|
| ERM | 79.1 ± 1.4 | 75.9 ± 3.2 | **94.9 ± 0.3** | 70.1 ± 3.8 | 80.0 ± 1.7 |
| SAM | **79.4 ± 1.5** | **76.7 ± 1.4** | 94.0 ± 0.8 | 77.7 ± 1.4 | **82.0 ± 0.6** |
| CORAL | 78.7 ± 0.7 | 73.5 ± 2.0 | 92.0 ± 1.5 | 76.4 ± 2.9 | 80.1 ± 0.6 |
| DC-SAM | 79.3 ± 0.9 | 73.9 ± 2.4 | 92.2 ± 1.6 | **79.3 ± 2.5** | 81.2 ± 0.5 |

**VLCS** (test domain in each column)

| Algorithm | Caltech101 | LabelMe | SUN09 | VOC2007 | **Average** |
|---|---:|---:|---:|---:|---:|
| ERM | 96.7 ± 1.2 | 62.8 ± 0.5 | 68.0 ± 0.5 | 71.3 ± 1.2 | 74.7 ± 0.6 |
| SAM | **97.9 ± 0.1** | **64.1 ± 1.3** | 68.8 ± 1.3 | **74.0 ± 2.2** | **76.2 ± 0.8** |
| CORAL | 93.8 ± 1.9 | 59.7 ± 1.2 | 70.6 ± 0.8 | 70.9 ± 1.6 | 73.8 ± 0.1 |
| DC-SAM | 96.3 ± 2.6 | 62.0 ± 2.5 | **71.1 ± 0.9** | 72.6 ± 1.3 | 75.5 ± 0.7 |

### Ablation: what each part contributes

| Algorithm | Loss | Update | PACS avg | VLCS avg | Seconds / step |
|---|---|---|---:|---:|---:|
| ERM | cross-entropy | Adam | 80.0 ± 1.7 | 74.7 ± 0.6 | 0.14 |
| SAM | cross-entropy | SAM | **82.0 ± 0.6** | **76.2 ± 0.8** | 0.23 |
| CORAL | cross-entropy + CORAL | Adam | 80.1 ± 0.6 | 73.8 ± 0.1 | 0.13 |
| DC-SAM | cross-entropy + CORAL | SAM | 81.2 ± 0.5 | 75.5 ± 0.7 | 0.22 |

- **SAM's update helps:** +2.0 points over ERM on PACS and +1.5 on VLCS. Adding SAM to CORAL (giving DC-SAM) also helps, by +1.1 and +1.7.
- **The CORAL term doesn't help on average:** +0.1 over ERM on PACS and −0.9 on VLCS; added to SAM, −0.8 and −0.7.
- **How sure is this?** With 3 seeds, the gaps between SAM and DC-SAM are about the size of the seed-to-seed spread, so "SAM is better than DC-SAM" is a tendency, not a settled result. There is no evidence here that DC-SAM is better than SAM.
- **A different checkpoint rule gives the same picture.** Taking the last checkpoint instead of training-domain validation ([`results/tables_oracle.md`](results/tables_oracle.md)) puts SAM first on both datasets again (PACS 82.2, VLCS 74.8).
- **Compute:** SAM and DC-SAM took about 1.7× as long per step as ERM and CORAL (0.22–0.23 s vs 0.13–0.14 s, with three runs sharing each GPU), because they do two forward/backward passes. The comparison is at equal steps, not equal compute.

### Protocol

| Setting | Value (same for every algorithm) |
|---|---|
| Algorithms | ERM, SAM, CORAL, DC-SAM (the 2×2 above) |
| Datasets | PACS, VLCS; leave-one-domain-out (each domain is the test domain once) |
| Backbone | ImageNet-pretrained ResNet-18 |
| Optimizer | Adam, learning rate 5e-5, no weight decay; SAM radius `rho` = 0.05; CORAL weight `mmd_gamma` = 1 |
| Batch | 32 images per training domain (96 per step) |
| Training | 5,000 steps, checkpoint every 500 steps |
| Seeds | 3 trial seeds (0, 1, 2); each seed also changes the train/validation split |
| Model selection | DomainBed's *training-domain validation*: per run, the checkpoint with the best accuracy on the held-out 20% of the training domains; no test-domain data is used to choose |
| Reported number | Accuracy on the test domain's 80% split, mean ± standard deviation (n−1) over the 3 seeds; the Average column averages the four domains within each seed first |

Hyper-parameters are the registry defaults for every algorithm; none were tuned on the test domains (or at all). With tuning, any of the four methods might do better.

**How the runs were made.** `scripts/run_full_sweep.sh` at commit `ffa9472`, on two NVIDIA RTX 6000 Ada GPUs with three runs at a time on each (PyTorch 2.15). DomainBed's own `collect_results` tables for the same logs are in [`results/collect_results_PACS.txt`](results/collect_results_PACS.txt) and [`results/collect_results_VLCS.txt`](results/collect_results_VLCS.txt). Their means match the tables above; their ± is DomainBed's standard error (std / √3), so it is smaller than the standard deviation shown here.

**Data note.** PACS and VLCS come from public Kaggle copies; the scripts check that every domain has the image count DomainBed reports (PACS 9,991 images, VLCS 10,729). Images with a shorter side over 256 px (most of VLCS's photos) are stored downscaled to 256 px before training, for speed; training then crops and resizes every image to 224×224 as usual.

**Earlier numbers were removed.** A previous version of this README reported DC-SAM beating ERM and ERM++ on PACS and VLCS. Those tables were taken out because they couldn't be backed up:
- the training logs were never committed;
- each number was a single run, read at the final checkpoint on the test domain, with no seeds, no error bars and no model selection;
- DC-SAM ran with a different optimizer (SGD, lr 1e-3) and batch size (16) than the ERM baseline it was compared with (Adam, lr 5e-5, batch 32);
- there was no SAM-only or CORAL-only baseline, so it was unclear where any gain came from.

The runs above fix all four points, and they don't support the old claim.

The upstream DomainBed results for its own algorithms are in [`domainbed/results/2020_10_06_7df6f06/`](domainbed/results/2020_10_06_7df6f06/results.tex). They use ResNet-50 and full hyper-parameter sweeps, so they are not directly comparable to the runs here.

---

## Demo / Screenshots

The [project site](https://simran-kalkeri.github.io/domain-bed/) has an interactive version: pick which PACS style to hold out, see how SAM scores a narrow and a wide valley on a toy loss curve, and watch the CORAL penalty shrink as three toy feature clouds are pulled together.

How one DC-SAM training step works:

```mermaid
flowchart LR
    B["Batch: 32 images from<br/>each training domain"] --> F["ResNet-18<br/>features per domain"]
    F --> CE["Cross-entropy<br/>(per domain, averaged)"]
    F --> CO["CORAL penalty<br/>(match feature mean and<br/>covariance across domains)"]
    CE --> L["Loss = CE + mmd_gamma × CORAL"]
    CO --> L
    L --> S1["SAM step 1: move weights<br/>to w + e along the gradient"]
    S1 --> S2["SAM step 2: recompute the loss at w + e,<br/>apply that gradient to w with Adam"]
```

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | None (command-line research code) |
| **Backend** | Python 3, PyTorch, torchvision |
| **ML / AI** | ImageNet-pretrained ResNet-18/50 (torchvision), timm, SAM, Deep CORAL; datasets via DomainBed loaders, `wilds` and Hugging Face `datasets` (PACS download) |
| **Database** | None |
| **Tools & DevOps** | `unittest` test suite, `parameterized`, `tqdm`; Kaggle CLI for GPU runs; DomainBed sweep launchers (`local`, `multi_gpu`, `dummy` in `command_launchers.py`) |

---

## Project Structure

```
domain-bed/
├── domainbed/
│   ├── algorithms.py          # All DG algorithms, incl. SAM, DCSAM and AugSAM (added)
│   ├── sam.py                 # SAM optimizer wrapper (added)
│   ├── hparams_registry.py    # Default + random hyper-parameters (SAM/DCSAM/AugSAM entries added)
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
│   ├── test/                  # DomainBed tests + test_sam_dcsam.py (added)
│   ├── misc/                  # Test sweep fixtures, dataset file lists
│   ├── results/               # Upstream DomainBed results table (2020-10-06)
│   └── requirements.txt       # Extra Python dependencies
├── results/                   # Logs of the 96 runs behind the Results section (added)
│   ├── PACS/<algorithm>_te<domain>_trial<seed>/results.jsonl
│   ├── VLCS/...
│   └── tables.md              # Output of results_table.py
├── scripts/
│   ├── run_full_sweep.sh      # Whole comparison on a Linux GPU server (added)
│   ├── build_site_data.py     # Run grid data for the project site, from results/ (added)
│   └── kaggle/                # run.py, kernel_entry.py, prepare_data.py (added)
├── docs/                      # Project site, served by GitHub Pages (added)
├── run_comparison.py          # ERM vs SAM vs CORAL vs DC-SAM, same settings (added)
├── results_table.py           # Tables from results/ with model selection (added)
├── download_pacs_hf.py        # PACS download from Hugging Face (added)
├── image.png                  # Earlier DC-SAM diagram (outdated: shows the old "domain-balanced" design)
├── LICENSE                    # MIT (DomainBed, Facebook, Inc. and its affiliates)
└── README.md
```

---

## Installation & Setup

### Prerequisites
- Python 3 (3.8+ for the pinned `Pillow==10.3.0`)
- PyTorch and torchvision (not pinned in `requirements.txt`; install the build that matches your CUDA version from [pytorch.org](https://pytorch.org/))
- A CUDA GPU for training. The unit tests run on CPU.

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

The scripts expect datasets under `./data/` (for example `./data/PACS`, `./data/VLCS`).

```bash
# PACS from Hugging Face (creates ./data/PACS/<domain>/<class>/*.jpg)
python download_pacs_hf.py

# VLCS with DomainBed's downloader
python -c "from domainbed.scripts.download import download_vlcs; download_vlcs('./data')"
```

`python -m domainbed.scripts.download --data_dir=./data` currently downloads only TerraIncognita (the other datasets are commented out in its `__main__` block); call the individual `download_*` functions as above for other datasets.

On Kaggle, `scripts/kaggle/prepare_data.py` links PACS and VLCS from public Kaggle datasets instead, after checking that every domain has the image count DomainBed reports (PACS 9,991 images, VLCS 10,729).

### Environment variables
- `DOMAINBED_NUM_WORKERS` (optional): data-loader worker processes for image datasets. Defaults to `0`, which suits a laptop; the Kaggle runs use `2`.
- `DATA_DIR` (optional): only used by the test suite to enable dataset-dependent tests.

---

## Usage

### Run the whole comparison on a GPU server (one command)

```bash
tmux new -s sweep                    # it runs for many hours; keep it alive
bash scripts/run_full_sweep.sh       # PACS + VLCS, 4 algorithms, 4 test domains, 3 seeds, 5,000 steps

# Options (environment variables):
GPUS=0,1 bash scripts/run_full_sweep.sh               # which GPUs (one run at a time on each)
GPUS=0,0 bash scripts/run_full_sweep.sh               # two runs at once on one large GPU
DATASETS=PACS bash scripts/run_full_sweep.sh          # one dataset only
```

If `./data/PACS` or `./data/VLCS` is missing, the script downloads the Kaggle copies (needs `pip install kaggle` and a Kaggle API token in `~/.kaggle/access_token`), checks the image counts and downscales large images. At the end it copies each finished run's `results.jsonl` into `results/` and writes `results/tables.md` (training-domain validation) and `results/tables_oracle.md`. Stopping and re-running it skips finished runs.

### Reproduce the comparison step by step

```bash
# All four algorithms, all four test domains, trial seeds 0 1 2, 5,000 steps.
python run_comparison.py --dataset PACS --data_dir ./data --gpus 0
python run_comparison.py --dataset VLCS --data_dir ./data --gpus 0,1   # two runs at a time

# See the commands without running them
python run_comparison.py --dataset PACS --dry_run

# Tables (training-domain validation model selection)
python results_table.py --results_dir sweeps
python -m domainbed.scripts.collect_results --input_dir sweeps/PACS   # DomainBed's own tables
```

Runs go to `sweeps/<dataset>/<algorithm>_te<domain>_trial<seed>/`. A run with a `done` file is skipped, so an interrupted sweep can be restarted with the same command.

### On a Kaggle GPU

```bash
pip install kaggle   # >= 1.8, with an API token in ~/.kaggle/access_token
python scripts/kaggle/run.py pacs-s0 --ref main --cmd \
  "DOMAINBED_NUM_WORKERS=2 python run_comparison.py --dataset PACS --data_dir /kaggle/tmp/data --trial_seeds 0 --gpus 0,1 --output_dir /kaggle/working/out/PACS"
```

This pushes a private notebook on a 2× T4 machine, waits for it, and downloads its output to `kaggle_runs/pacs-s0/`. The notebook clones the repo from GitHub, so push your code first.

### Train a single DC-SAM model

```bash
python -m domainbed.scripts.train \
    --data_dir ./data \
    --dataset PACS \
    --algorithm DCSAM \
    --test_envs 3 \
    --steps 5000 \
    --hparams '{"resnet18": true, "resnet50_augmix": false, "batch_size": 32}' \
    --output_dir ./train_output_dcsam_pacs_e3
```

PACS test environments: `0` art_painting, `1` cartoon, `2` photo, `3` sketch. VLCS: `0` Caltech101, `1` LabelMe, `2` SUN09, `3` VOC2007.

DC-SAM hyper-parameters:

| Name | Default | Meaning |
|---|---|---|
| `rho` | 0.05 | SAM perturbation radius (same default as `SAM`) |
| `mmd_gamma` | 1.0 | CORAL penalty weight (same default as `CORAL`) |
| `lr`, `weight_decay`, `batch_size` | as ERM | Adam learning rate (5e-5), weight decay (0), images per domain per step (32) |

### DomainBed sweeps (upstream workflow)

```bash
python -m domainbed.scripts.sweep launch \
    --data_dir ./data --output_dir ./sweep_out \
    --command_launcher local \
    --algorithms ERM SAM CORAL DCSAM --datasets PACS VLCS \
    --n_hparams 5 --n_trials 3

python -m domainbed.scripts.collect_results --input_dir ./sweep_out
```

---

## API Documentation

Not applicable; this is a research code base used from the command line.

---

## Testing

```bash
# SAM / DC-SAM tests (CPU, a few seconds)
python -m unittest domainbed.test.test_sam_dcsam

# DomainBed tests that don't need datasets (test_models.py needs a CUDA GPU)
python -m unittest discover

# Also run dataset-dependent tests
DATA_DIR=./data python -m unittest discover
```

`test_sam_dcsam.py` checks that:
- the SAM optimizer's first step moves the weights by exactly `rho` along the gradient, and the second step restores them and descends with the gradient taken at the perturbed point;
- the CORAL distance is 0 for identical feature statistics and positive when the mean or the covariance differs;
- ERM, SAM, CORAL and DC-SAM all train and predict on a small fake 3-domain batch;
- DC-SAM reports exactly CORAL's loss for the same weights, and with `rho = 0` SAM and DC-SAM take the same steps as ERM and CORAL;
- SAM, CORAL and DC-SAM get the same batch size, learning rate and backbone as ERM.

---

## Deployment

The code itself is not a deployed service. The [project site](https://simran-kalkeri.github.io/domain-bed/) is a static page in `docs/`, served by GitHub Pages from the `main` branch (`/docs` folder); it has no build step. After committing new logs under `results/`, run `python scripts/build_site_data.py` to refresh the site's run grid (`docs/assets/runs.js`) and commit it.

For large training runs, use the Kaggle runner above, DomainBed's `command_launchers.py` (`local`, `multi_gpu`), or add a launcher for your cluster scheduler. Datasets, `sweeps/` and `kaggle_runs/` are git-ignored; only the small `results.jsonl` logs are committed.

---

## Contributing

1. Fork the repository and create a branch: `git checkout -b feature/my-change`.
2. New algorithms go in `domainbed/algorithms.py` (add the name to `ALGORITHMS`) with defaults in `domainbed/hparams_registry.py`.
3. Run `python -m unittest domainbed.test.test_sam_dcsam` (and `python -m unittest discover` on a GPU machine) before submitting.
4. Open a pull request explaining the change and, for algorithm changes, the settings and results you observed, with the logs.

Changes to the core DomainBed code are better proposed upstream at [facebookresearch/DomainBed](https://github.com/facebookresearch/DomainBed).

---

## Roadmap / Future Improvements

- Run more seeds (for example 5 to 10) to tell whether the 0.7–0.8 point gap between SAM and DC-SAM is real.
- Tune `rho` and `mmd_gamma` with DomainBed's random hyper-parameter search (the same budget for every algorithm), selecting on training-domain validation only.
- Compare at equal compute as well as equal steps (for example ERM and CORAL with twice the steps).
- Extend to OfficeHome, TerraIncognita and DomainNet, and to a ResNet-50 backbone.
- Try a DC-SAM variant where every domain really shapes the SAM perturbation (for example averaging per-domain normalised gradients). The current version has no such balancing.
- Evaluate or remove the earlier `AugSAM` variant, which still uses a smaller batch size.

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

---

## Contact / Author

**Simran Kalkeri**
- GitHub: [@simran-kalkeri](https://github.com/simran-kalkeri)
- LinkedIn: [simran-kalkeri](https://www.linkedin.com/in/simran-kalkeri/)

Built with a teammate; see all [contributors](https://github.com/simran-kalkeri/domain-bed/graphs/contributors).
