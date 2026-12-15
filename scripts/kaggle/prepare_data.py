"""
Find PACS / VLCS inside the Kaggle input folder and lay them out the way
DomainBed expects (<data_dir>/PACS/<domain>/<class>/*.jpg), using symlinks.

The image count of every domain is checked against the numbers DomainBed
reports, so a wrong or partial copy of a dataset stops the job early.

With --resize_short_side N, images whose shorter side is larger than N are
written as downscaled JPEG copies (aspect ratio kept) instead of linked.
The Kaggle copy of VLCS holds full-size photos whose decoding made training
about 6x slower than PACS. The transforms crop and resize every image to
224x224 anyway, so a 256-pixel shorter side changes little (PACS images are
227x227 to begin with and are only linked).

    python scripts/kaggle/prepare_data.py --data_dir /kaggle/tmp/data PACS VLCS
    python scripts/kaggle/prepare_data.py --resize_short_side 256 VLCS
"""
import argparse
import os
import sys
from multiprocessing import Pool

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


def _resize_one(job):
    src, dst, short = job
    from PIL import Image, ImageFile
    # Same as domainbed/datasets.py: a few VLCS JPEGs are truncated, and
    # training loads them anyway.
    ImageFile.LOAD_TRUNCATED_IMAGES = True
    with Image.open(src) as im:
        w, h = im.size
        if min(w, h) <= short:
            if not os.path.exists(dst):
                os.symlink(os.path.abspath(src), dst)
            return 0
        scale = short / min(w, h)
        im = im.convert("RGB").resize(
            (max(1, round(w * scale)), max(1, round(h * scale))), Image.BICUBIC)
        im.save(dst, "JPEG", quality=95)
        return 1


def resized_copy(src_root, dest, domains, short):
    jobs = []
    for d in domains:
        for cls in os.scandir(os.path.join(src_root, d)):
            if not cls.is_dir():
                continue
            out_dir = os.path.join(dest, d, cls.name)
            os.makedirs(out_dir, exist_ok=True)
            for f in os.scandir(cls.path):
                if f.is_file() and f.name.lower().endswith(IMG_EXT):
                    stem = os.path.splitext(f.name)[0]
                    jobs.append((f.path, os.path.join(out_dir, stem + ".jpg"), short))
    with Pool(os.cpu_count()) as pool:
        n = sum(pool.imap_unordered(_resize_one, jobs, chunksize=64))
    print(f"resized {n} of {len(jobs)} images to a {short}px shorter side")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("datasets", nargs="+", choices=list(EXPECTED))
    ap.add_argument("--search_root", default="/kaggle/input")
    ap.add_argument("--data_dir", default="/kaggle/tmp/data")
    ap.add_argument("--resize_short_side", type=int, default=0,
                    help="downscale larger images to this shorter side (0: link as is)")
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
        if args.resize_short_side:
            resized_copy(chosen, dest, expected, args.resize_short_side)
            counts = {d: count_images(os.path.join(dest, d)) for d in expected}
            if counts != expected:
                print(f"{name}: resized copy has {counts}, expected {expected}")
                ok = False
                continue
        else:
            for d in expected:
                link = os.path.join(dest, d)
                if not os.path.exists(link):
                    os.symlink(os.path.abspath(os.path.join(chosen, d)), link)
        print(f"{name}: ready at {dest} ({sum(expected.values())} images)")
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
