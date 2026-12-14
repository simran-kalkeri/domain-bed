"""
run_comparison.py
-----------------
Train ERM, SAM, CORAL and DC-SAM on one DomainBed dataset with identical
settings, leave-one-domain-out, over several trial seeds.

Every run gets the same backbone, batch size, learning rate and step count
(SHARED_HPARAMS below); the algorithms differ only in their own
hyper-parameters (rho for SAM/DC-SAM, mmd_gamma for CORAL/DC-SAM), which
keep their registry defaults. Model checkpoints are not saved, and the
training domains' training splits are not evaluated (model selection does
not use them). Each run writes DomainBed's results.jsonl, which
results_table.py and `python -m domainbed.scripts.collect_results` read.

Examples:
    # full sweep for PACS, two runs at a time on GPUs 0 and 1
    python run_comparison.py --dataset PACS --data_dir ./data --gpus 0,1

    # one quick run on CPU
    python run_comparison.py --dataset PACS --algorithms ERM --test_envs 0 \
        --trial_seeds 0 --steps 20 --checkpoint_freq 10 --gpus cpu

    # print the commands without running them
    python run_comparison.py --dataset VLCS --dry_run

Runs whose output folder already has a `done` file are skipped, so an
interrupted sweep can be restarted with the same command.
"""

import argparse
import json
import os
import subprocess
import sys
import threading
import time
from queue import Queue, Empty

ALGORITHMS = ["ERM", "SAM", "CORAL", "DCSAM"]

# Identical for every algorithm.
SHARED_HPARAMS = {
    "resnet18": True,          # ImageNet-pretrained ResNet-18
    "resnet50_augmix": False,  # (would replace the backbone with a ResNet-50)
    "batch_size": 32,          # per training domain, so 96 images per step
    "lr": 5e-5,                # Adam
    "weight_decay": 0.0,
}

ENV_COUNT = {"PACS": 4, "VLCS": 4, "OfficeHome": 4, "TerraIncognita": 4,
             "DomainNet": 6}


def run_name(algorithm, test_env, trial_seed):
    return f"{algorithm}_te{test_env}_trial{trial_seed}"


def build_jobs(args):
    test_envs = args.test_envs
    if test_envs is None:
        test_envs = list(range(ENV_COUNT[args.dataset]))
    jobs = []
    # Seed-major order: a partial sweep still covers every algorithm/env.
    for trial_seed in args.trial_seeds:
        for test_env in test_envs:
            for algorithm in args.algorithms:
                out = os.path.join(args.output_dir,
                                   run_name(algorithm, test_env, trial_seed))
                cmd = [
                    sys.executable, "-m", "domainbed.scripts.train",
                    "--data_dir", args.data_dir,
                    "--dataset", args.dataset,
                    "--algorithm", algorithm,
                    "--test_envs", str(test_env),
                    "--trial_seed", str(trial_seed),
                    "--seed", str(trial_seed),
                    "--hparams_seed", "0",
                    "--steps", str(args.steps),
                    "--hparams", json.dumps(SHARED_HPARAMS),
                    "--output_dir", out,
                    "--skip_model_save",
                    # training accuracy isn't used by model selection
                    "--skip_train_in_eval",
                ]
                if args.checkpoint_freq:
                    cmd += ["--checkpoint_freq", str(args.checkpoint_freq)]
                jobs.append((out, cmd))
    return jobs


def worker(device, queue, log):
    env = dict(os.environ)
    if device != "cpu":
        env["CUDA_VISIBLE_DEVICES"] = device
    else:
        env["CUDA_VISIBLE_DEVICES"] = ""
    while True:
        try:
            out, cmd = queue.get_nowait()
        except Empty:
            return
        t0 = time.time()
        os.makedirs(out, exist_ok=True)
        with open(os.path.join(out, "stdout.txt"), "w") as fh:
            code = subprocess.call(cmd, env=env, stdout=fh,
                                   stderr=subprocess.STDOUT)
        minutes = (time.time() - t0) / 60
        log(f"[{device}] {os.path.basename(out)}: exit {code}, "
            f"{minutes:.1f} min")


def main():
    ap = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--dataset", required=True)
    ap.add_argument("--data_dir", default="./data")
    ap.add_argument("--algorithms", nargs="+", default=ALGORITHMS)
    ap.add_argument("--test_envs", nargs="+", type=int, default=None,
                    help="default: every domain in turn")
    ap.add_argument("--trial_seeds", nargs="+", type=int, default=[0, 1, 2])
    ap.add_argument("--steps", type=int, default=5000)
    ap.add_argument("--checkpoint_freq", type=int, default=None,
                    help="default: the dataset's (300 for PACS and VLCS)")
    ap.add_argument("--output_dir", default=None,
                    help="default: sweeps/<dataset>")
    ap.add_argument("--gpus", default="0",
                    help="comma-separated GPU ids, one concurrent run per id; "
                         "or 'cpu'")
    ap.add_argument("--dry_run", action="store_true")
    args = ap.parse_args()
    args.output_dir = args.output_dir or os.path.join("sweeps", args.dataset)

    jobs = build_jobs(args)
    todo = [(o, c) for o, c in jobs
            if not os.path.exists(os.path.join(o, "done"))]
    print(f"{len(jobs)} runs, {len(jobs) - len(todo)} already done, "
          f"{len(todo)} to run", flush=True)
    if args.dry_run:
        for _, cmd in todo:
            print(" ".join(cmd))
        return

    queue = Queue()
    for job in todo:
        queue.put(job)
    lock = threading.Lock()

    def log(msg):
        with lock:
            print(msg, flush=True)

    threads = [threading.Thread(target=worker, args=(d.strip(), queue, log))
               for d in args.gpus.split(",")]
    for t in threads:
        t.start()
    for t in threads:
        t.join()

    failed = [o for o, _ in jobs if not os.path.exists(os.path.join(o, "done"))]
    if failed:
        print(f"{len(failed)} runs did not finish:", *failed, sep="\n  ")
        sys.exit(1)


if __name__ == "__main__":
    main()
