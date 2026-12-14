#!/usr/bin/env bash
# Full comparison on a Linux GPU server: ERM, SAM, CORAL and DC-SAM on PACS
# and VLCS, every test domain, 3 trial seeds, 5,000 steps, then the tables.
#
# Run from the repo root, ideally inside tmux/screen (it takes many hours):
#     bash scripts/run_full_sweep.sh
#
# Settings (environment variables, all optional):
#     GPUS=0,1        GPU ids, one concurrent run per entry. A big GPU can take
#                     two runs at once: GPUS=0,0 (default: every visible GPU)
#     DATASETS="PACS VLCS"   SEEDS="0 1 2"   STEPS=5000   CKPT=500
#     DOMAINBED_NUM_WORKERS  data-loader workers per loader (default: from CPU count)
#     DATA_DIR=./data  RAW_DIR=./data_raw
#
# Datasets: if $DATA_DIR/PACS or $DATA_DIR/VLCS is missing, the script
# downloads the same Kaggle copies the Kaggle runs used (needs the Kaggle CLI
# and an API token in ~/.kaggle/access_token), checks the image counts and
# stores images with a shorter side over 256 px downscaled.
#
# The sweep can be stopped and restarted: finished runs are skipped.
set -euo pipefail
cd "$(dirname "$0")/.."

DATASETS=${DATASETS:-"PACS VLCS"}
SEEDS=${SEEDS:-"0 1 2"}
STEPS=${STEPS:-5000}
CKPT=${CKPT:-500}
DATA_DIR=${DATA_DIR:-./data}
RAW_DIR=${RAW_DIR:-./data_raw}
PY=${PYTHON:-python}

if [ -z "${GPUS:-}" ]; then
    n=$(nvidia-smi -L 2>/dev/null | grep -c '^GPU' || true)
    if [ "$n" -gt 0 ]; then GPUS=$(seq -s, 0 $((n - 1))); else GPUS=cpu; fi
fi
n_lanes=$(echo "$GPUS" | tr ',' '\n' | wc -l)
if [ -z "${DOMAINBED_NUM_WORKERS:-}" ]; then
    # 3 training loaders per run; leave a core for the main processes.
    w=$(( ($(nproc) - n_lanes) / (3 * n_lanes) ))
    [ "$w" -lt 1 ] && w=1
    [ "$w" -gt 8 ] && w=8
    export DOMAINBED_NUM_WORKERS=$w
fi
echo "datasets: $DATASETS | seeds: $SEEDS | steps: $STEPS | GPUs: $GPUS | workers: $DOMAINBED_NUM_WORKERS"

# ---- 1. data -----------------------------------------------------------
declare -A KAGGLE_SRC=(
    [PACS]=tranductuankien/domain-generalization-dataset
    [VLCS]=iamjanvijay/vlcsdataset
)
for ds in $DATASETS; do
    if [ -d "$DATA_DIR/$ds" ]; then
        echo "$ds: using $DATA_DIR/$ds"
        continue
    fi
    src=${KAGGLE_SRC[$ds]}
    if [ ! -d "$RAW_DIR/$ds" ]; then
        command -v kaggle >/dev/null || { echo "install the Kaggle CLI: pip install kaggle"; exit 1; }
        mkdir -p "$RAW_DIR/$ds"
        kaggle datasets download "$src" -p "$RAW_DIR/$ds" --unzip
    fi
    $PY scripts/kaggle/prepare_data.py --search_root "$RAW_DIR/$ds" \
        --data_dir "$DATA_DIR" --resize_short_side 256 "$ds"
done

# ---- 2. sweep ----------------------------------------------------------
mkdir -p sweeps
for ds in $DATASETS; do
    $PY run_comparison.py --dataset "$ds" --data_dir "$DATA_DIR" \
        --trial_seeds $SEEDS --steps "$STEPS" --checkpoint_freq "$CKPT" \
        --gpus "$GPUS" --output_dir "sweeps/$ds" 2>&1 | tee -a "sweeps/$ds.log" || true
done

# ---- 3. results --------------------------------------------------------
# Copy the small results.jsonl of every finished run into results/.
for ds in $DATASETS; do
    for run in sweeps/"$ds"/*/; do
        name=$(basename "$run")
        if [ -f "$run/done" ]; then
            mkdir -p "results/$ds/$name"
            cp "$run/results.jsonl" "results/$ds/$name/"
        fi
    done
done
$PY results_table.py --results_dir results --out results/tables.md
$PY results_table.py --results_dir results --selection oracle --out results/tables_oracle.md
for ds in $DATASETS; do
    $PY -m domainbed.scripts.collect_results --input_dir "results/$ds" \
        > "results/collect_results_$ds.txt" 2>/dev/null || true
done
cat results/tables.md
echo "done: results/ holds the logs and tables to commit"
