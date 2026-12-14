"""
results_table.py
----------------
Turn the committed results (results/<dataset>/<run>/results.jsonl) into the
Markdown tables used in the README.

For every (dataset, algorithm, test domain, trial seed) it picks one
checkpoint with DomainBed's model selection and reports that checkpoint's
accuracy on the test domain (its 80% "in" split, as collect_results does):

  * training-domain validation (default, the main protocol): the checkpoint
    with the best accuracy on the held-out 20% of the *training* domains.
  * oracle (--selection oracle): the last checkpoint (DomainBed's oracle
    variant without early stopping), kept only for reference.

Cells are mean ± standard deviation over trial seeds (sample std, n-1).
The "Avg" column averages the domains within each seed first, then takes
mean ± std over seeds.

Usage:
    python results_table.py                      # all datasets under results/
    python results_table.py --results_dir results --selection oracle
"""

import argparse
import os
import sys

import numpy as np

from domainbed import datasets, model_selection
from domainbed.lib import reporting

ORDER = ["ERM", "SAM", "CORAL", "DCSAM"]
LABEL = {"DCSAM": "DC-SAM"}
METHODS = {
    "train": model_selection.IIDAccuracySelectionMethod,
    "oracle": model_selection.OracleSelectionMethod,
}


def fmt(values):
    values = 100 * np.asarray(values, dtype=float)
    if len(values) == 0:
        return "–"
    if len(values) == 1:
        return f"{values[0]:.1f}"
    return f"{values.mean():.1f} ± {values.std(ddof=1):.1f}"


def selected_accs(records, method):
    """{(algorithm, test_env, trial_seed): test_acc} after model selection."""
    out = {}
    for group in reporting.get_grouped_records(records):
        acc = method.sweep_acc(group["records"])
        if acc is not None:
            out[(group["algorithm"], group["test_env"], group["trial_seed"])] = acc
    return out


def step_times(records):
    """Mean seconds per training step, per algorithm (from the logs)."""
    times = {}
    for r in records:
        if r["step"] > 0 and "step_time" in r:
            times.setdefault(r["args"]["algorithm"], []).append(r["step_time"])
    return {a: float(np.mean(t)) for a, t in times.items()}


def dataset_table(dataset, records, method):
    envs = datasets.get_dataset_class(dataset).ENVIRONMENTS
    accs = selected_accs(records, method)
    algos = [a for a in ORDER if any(k[0] == a for k in accs)]
    algos += sorted({k[0] for k in accs} - set(algos))
    seeds = sorted({k[2] for k in accs})

    lines = [f"| Algorithm | {' | '.join(envs)} | Avg | Seeds |",
             "|---|" + "---:|" * (len(envs) + 2)]
    averages = {}
    for a in algos:
        cells = []
        for e in range(len(envs)):
            cells.append(fmt([accs[(a, e, s)] for s in seeds if (a, e, s) in accs]))
        complete = [s for s in seeds
                    if all((a, e, s) in accs for e in range(len(envs)))]
        per_seed_avg = [np.mean([accs[(a, e, s)] for e in range(len(envs))])
                        for s in complete]
        averages[a] = per_seed_avg
        lines.append(f"| {LABEL.get(a, a)} | {' | '.join(cells)} | "
                     f"{fmt(per_seed_avg)} | {len(complete)} |")
    return "\n".join(lines), averages


def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--results_dir", default="results")
    ap.add_argument("--selection", choices=list(METHODS), default="train")
    ap.add_argument("--out", default=None, help="also write the tables here (UTF-8)")
    args = ap.parse_args()
    method = METHODS[args.selection]
    if args.out:
        sys.stdout = open(args.out, "w", encoding="utf-8")
    elif hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    names = [d for d in datasets.DATASETS
             if os.path.isdir(os.path.join(args.results_dir, d))]
    all_avgs, all_times = {}, {}
    for dataset in names:
        records = reporting.load_records(os.path.join(args.results_dir, dataset))
        if not len(records):
            continue
        table, avgs = dataset_table(dataset, records, method)
        all_avgs[dataset] = avgs
        all_times[dataset] = step_times(records)
        print(f"### {dataset} (test-domain accuracy %, model selection: "
              f"{method.name})\n")
        print(table + "\n")

    if not all_avgs:
        print(f"no results.jsonl files under {args.results_dir}/<dataset>/")
        return

    # Ablation view: the four algorithms are a 2x2 of loss x optimizer.
    print("### Ablation (average over test domains)\n")
    head = " | ".join(all_avgs)
    print(f"| Algorithm | Loss | Update | {head} | Seconds / step |")
    print("|---|---|---|" + "---:|" * (len(all_avgs) + 1))
    loss = {"ERM": "CE", "SAM": "CE", "CORAL": "CE + CORAL", "DCSAM": "CE + CORAL"}
    update = {"ERM": "Adam", "SAM": "SAM (Adam)", "CORAL": "Adam",
              "DCSAM": "SAM (Adam)"}
    for a in ORDER:
        if not any(a in v for v in all_avgs.values()):
            continue
        cells = [fmt(all_avgs[d].get(a, [])) for d in all_avgs]
        secs = [all_times[d][a] for d in all_times if a in all_times[d]]
        sec = f"{np.mean(secs):.2f}" if secs else "–"
        print(f"| {LABEL.get(a, a)} | {loss[a]} | {update[a]} | "
              f"{' | '.join(cells)} | {sec} |")


if __name__ == "__main__":
    main()
