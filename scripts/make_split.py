# group split 70/15/15 (seed 42) -> split_manifest.csv + split/

import re
import shutil
import sys
from pathlib import Path

import imagehash
import numpy as np
import pandas as pd
from PIL import Image

SEED = 42
GROUP_DIST = 10
TEST_SHARE = 0.15
BIG_GROUP = 8  # bigger groups go to train
SPLITS = ["train", "validation", "test"]

ds = Path(sys.argv[1] if len(sys.argv) > 1 else "SkinSense_Dataset")
df = pd.read_csv(ds / "labels_clean.csv", encoding="utf-8-sig", dtype=str).fillna("")
df["class_id"] = df.class_id.astype(int)
n = len(df)
ids = df.image_id.tolist()
pos = {x: i for i, x in enumerate(ids)}

# union-find
parent = list(range(n))


def find(i):
    while parent[i] != i:
        parent[i] = parent[parent[i]]
        i = parent[i]
    return i


def union(i, j):
    a, b = find(i), find(j)
    if a != b:
        parent[b] = a


# similar images (phash)
print("hashing images ...")
bits = np.zeros((n, 64), dtype=np.uint8)
for i, p in enumerate(df.file_path):
    with Image.open(ds / p) as im:
        bits[i] = imagehash.phash(im.convert("RGB")).hash.flatten()
for i in range(n):
    d = (bits[i + 1:] != bits[i]).sum(axis=1)
    for j in np.nonzero(d <= GROUP_DIST)[0]:
        union(i, i + 1 + j)

# same subject / near-duplicate from notes
for i, (image_id, note) in enumerate(zip(df.image_id, df.note)):
    for ref in re.findall(r"(?:same subject as|near-duplicate of)\s+(\S+)", note):
        if not ref.startswith(tuple("abcdefghijklmnopqrstuvwxyz")):
            ref = image_id.rsplit("_", 1)[0] + "_" + ref
        if ref in pos:
            union(i, pos[ref])

roots = [find(i) for i in range(n)]
df["group_id"] = pd.factorize(pd.Series(roots))[0]
sizes = df.group_id.value_counts()
print(f"{n} images -> {df.group_id.nunique()} groups "
      f"({(sizes > 1).sum()} groups with more than one image, largest {sizes.max()})")

# split
big = sizes[sizes > BIG_GROUP].index
df["split"] = "train"
rng = np.random.default_rng(SEED)
group_label = df.groupby("group_id").label.agg(lambda s: s.mode()[0])
for c in sorted(df.label.unique()):
    target = round(TEST_SHARE * (df.label == c).sum())
    groups = [g for g in group_label[group_label == c].index if g not in big]
    rng.shuffle(groups)
    filled = {"test": 0, "validation": 0}
    for g in groups:
        k = int(sizes[g])
        for s in ("test", "validation"):
            if filled[s] + k <= target:
                df.loc[df.group_id == g, "split"] = s
                filled[s] += k
                break
print(f"{len(big)} large groups ({int(sizes[big].sum())} images) fixed to train")

# checks
leak = df.groupby("group_id").split.nunique()
assert (leak == 1).all(), f"{(leak > 1).sum()} groups appear in more than one split"
assert df.image_id.is_unique

table = pd.crosstab(df.label, df.split)[SPLITS]
ratio = pd.crosstab(df.label, df.split, normalize="columns")[SPLITS]
print()
print(table.assign(total=table.sum(axis=1)).to_string())
print()
print("split size:", {s: f"{(df.split == s).mean():.1%}" for s in SPLITS})
spread = (ratio.max(axis=1) - ratio.min(axis=1)).max()
print(f"largest class-ratio difference between splits: {spread:.1%}")
print("leakage check: passed (every group is in one split only)")

# save
df[["image_id", "file_path", "label", "class_id", "group_id", "split"]].to_csv(
    ds / "split_manifest.csv", index=False, encoding="utf-8-sig")

out = ds / "split"
if out.exists():
    shutil.rmtree(out)
for r in df.itertuples():
    dst = out / r.split / r.label / Path(r.file_path).name
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(ds / r.file_path, dst)
print(f"copied {n} images to {out}")
