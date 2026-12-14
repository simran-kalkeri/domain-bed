"""
Find PACS / VLCS inside the Kaggle input folder and lay them out the way
DomainBed expects (<data_dir>/PACS/<domain>/<class>/*.jpg), using symlinks.

The image count of every domain is checked against the numbers DomainBed
reports, so a wrong or partial copy of a dataset stops the job early.

    python scripts/kaggle/prepare_data.py --data_dir /kaggle/tmp/data PACS VLCS
"""
import argparse
import os
import sys

EXPECTED = {
    "PACS": {"art_painting": 2048, "cartoon": 2344, "photo": 1670, "sketch": 3929},
    "VLCS": {"Caltech101": 1415, "LabelMe": 2656, "SUN09": 3282, "VOC2007": 3376},
}
IMG_EXT = (".jpg", ".jpeg", ".png", ".bmp", ".ppm", ".pgm", ".tif", ".tiff", ".webp")


def count_images(domain_dir):
    n = 0
    for cls in os.scandir(domain_dir):
        if cls.is_dir():
            n += sum(1 for f in os.scandir(cls.path)
                     if f.is_file() and f.name.lower().endswith(IMG_EXT))
    return n


def find_root(search_root, domains, max_depth=7):
    """Folders below search_root that contain every domain as a sub-folder."""
    hits = []
    base = search_root.rstrip(os.sep).count(os.sep)
    for dirpath, dirnames, _ in os.walk(search_root, followlinks=True):
        if dirpath.count(os.sep) - base >= max_depth:
            dirnames[:] = []
            continue
        if set(domains) <= set(dirnames):
            hits.append(dirpath)
            dirnames[:] = []
    return hits


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("datasets", nargs="+", choices=list(EXPECTED))
    ap.add_argument("--search_root", default="/kaggle/input")
    ap.add_argument("--data_dir", default="/kaggle/tmp/data")
    args = ap.parse_args()

    ok = True
    for name in args.datasets:
        expected = EXPECTED[name]
        candidates = find_root(args.search_root, expected)
        chosen = None
        for root in candidates:
            counts = {d: count_images(os.path.join(root, d)) for d in expected}
            print(f"{name}: {root} -> {counts}")
            if counts == expected:
                chosen = root
                break
        if chosen is None:
            print(f"{name}: no folder with the expected image counts {expected}")
            ok = False
            continue
        dest = os.path.join(args.data_dir, name)
        os.makedirs(dest, exist_ok=True)
        for d in expected:
            link = os.path.join(dest, d)
            if not os.path.exists(link):
                os.symlink(os.path.join(chosen, d), link)
        print(f"{name}: ready at {dest} ({sum(expected.values())} images)")
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
