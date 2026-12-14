"""
build_site_data.py
------------------
Write docs/assets/runs.js, the data behind the project site's run ledger.

The site shows one cell per planned run of the comparison (2 datasets x
4 algorithms x 4 test domains x 3 trial seeds = 96 runs). A run counts as
finished only if its log is committed under results/<dataset>/<run>/
results.jsonl; its number is the test-domain accuracy of the checkpoint
chosen by training-domain validation, the same selection results_table.py
uses. Runs without a committed log stay empty on the site.

Usage (from the repository root):
    python scripts/build_site_data.py
"""

import json
import os
import sys
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

DATASETS = {
    "PACS": ["Art painting", "Cartoon", "Photo", "Sketch"],
    "VLCS": ["Caltech101", "LabelMe", "SUN09", "VOC2007"],
}
ALGORITHMS = ["ERM", "SAM", "CORAL", "DCSAM"]
SEEDS = [0, 1, 2]


def run_name(algorithm, test_env, trial_seed):
    # Same naming as run_comparison.run_name
    return f"{algorithm}_te{test_env}_trial{trial_seed}"


def finished_runs(results_dir):
    """{"PACS/DCSAM_te3_trial0": {"acc": 81.2, "steps": 5000}} for committed logs."""
    found = {}
    for dataset in DATASETS:
        ds_dir = os.path.join(results_dir, dataset)
        if not os.path.isdir(ds_dir):
            continue
        # Imported only when there is something to read.
        from domainbed import model_selection
        from domainbed.lib import reporting
        records = reporting.load_records(ds_dir)
        if not len(records):
            continue
        method = model_selection.IIDAccuracySelectionMethod
        for group in reporting.get_grouped_records(records):
            acc = method.sweep_acc(group["records"])
            if acc is None:
                continue
            key = f"{dataset}/{run_name(group['algorithm'], group['test_env'], group['trial_seed'])}"
            steps = max(r["step"] for r in group["records"])
            found[key] = {"acc": round(100 * acc, 2), "steps": int(steps)}
    return found


def main():
    data = {
        "generated": date.today().isoformat(),
        "datasets": DATASETS,
        "algorithms": ALGORITHMS,
        "seeds": SEEDS,
        "runs": finished_runs(os.path.join(ROOT, "results")),
    }
    out = os.path.join(ROOT, "docs", "assets", "runs.js")
    with open(out, "w", encoding="utf-8", newline="\n") as fh:
        fh.write("/* Built by scripts/build_site_data.py from results/. Do not edit by hand. */\n")
        fh.write("window.DCSAM_RUNS = " + json.dumps(data, indent=1) + ";\n")
    total = len(DATASETS) * len(ALGORITHMS) * 4 * len(SEEDS)
    print(f"wrote {out}: {len(data['runs'])} of {total} runs have committed logs")


if __name__ == "__main__":
    main()
