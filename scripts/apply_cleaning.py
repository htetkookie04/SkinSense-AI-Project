# apply decisions from labels_review.xlsx -> labels_clean.csv, cleaning_log.csv, class_to_idx.json

import json
import sys
from pathlib import Path

import openpyxl
import pandas as pd

CLASSES = [
    "acne_blemishes",
    "dark_spots_pigmentation",
    "dry_flaky",
    "visible_redness",
    "no_obvious_concern",
]
MIN_PER_CLASS = 250

ds = Path(sys.argv[1] if len(sys.argv) > 1 else "SkinSense_Dataset")

labels = pd.read_csv(ds / "labels.csv", encoding="utf-8-sig", dtype=str)

wb = openpyxl.load_workbook(ds / "labels_review.xlsx", read_only=True)
rows = []
for r in wb["review"].iter_rows(min_row=2, min_col=2, max_col=7, values_only=True):
    if not r[0]:
        continue
    image_id, _, action, new_label, reason, note = r
    rows.append({
        "image_id": image_id,
        "action": (action or "").strip(),
        "new_label": (new_label or "").strip(),
        "reason": (reason or "").strip(),
        "note": (note or "").strip(),
    })
wb.close()
dec = pd.DataFrame(rows)

# checks
missing = set(labels.image_id) - set(dec.image_id)
assert not missing, f"{len(missing)} images have no decision, e.g. {sorted(missing)[:5]}"
bad_action = dec[~dec.action.isin(["keep", "remove", "relabel"])]
assert bad_action.empty, f"invalid action:\n{bad_action.head()}"
bad_relabel = dec[(dec.action == "relabel") & ~dec.new_label.isin(CLASSES)]
assert bad_relabel.empty, f"relabel without a valid new_label:\n{bad_relabel.head()}"
no_reason = dec[(dec.action != "keep") & (dec.reason == "")]
assert no_reason.empty, f"remove/relabel without reason:\n{no_reason.head()}"

df = labels.merge(dec, on="image_id", how="left")
df["final_label"] = df.label.where(df.action != "relabel", df.new_label)
df.loc[df.action == "remove", "final_label"] = ""

log = df[["image_id", "file_path", "label", "action", "final_label", "reason", "note"]]
log = log.rename(columns={"label": "original_label"})
log.to_csv(ds / "cleaning_log.csv", index=False, encoding="utf-8-sig")

clean = df[df.action != "remove"].copy()
clean["label"] = clean.final_label
clean["class_id"] = clean.label.map(CLASSES.index)
clean["relabeled"] = (clean.action == "relabel").astype(int)
cols = ["image_id", "file_path", "label", "class_id", "relabeled", "source_dataset",
        "source_license", "original_filename", "width", "height", "sha256", "note"]
clean = clean[cols].sort_values(["class_id", "image_id"])
clean.to_csv(ds / "labels_clean.csv", index=False, encoding="utf-8-sig")

with open(ds / "class_to_idx.json", "w", encoding="utf-8") as f:
    json.dump({c: i for i, c in enumerate(CLASSES)}, f, indent=2)

print(f"labels.csv:       {len(labels)} images")
print(f"labels_clean.csv: {len(clean)} images "
      f"(removed {int((df.action == 'remove').sum())}, relabeled {int(clean.relabeled.sum())})")
print()
counts = clean.label.value_counts().reindex(CLASSES, fill_value=0)
for c, n in counts.items():
    flag = "  < 250" if n < MIN_PER_CLASS else ""
    print(f"  {c:<26}{n:>5}{flag}")
print()
print("removal reasons:")
print(df[df.action == "remove"].reason.value_counts().to_string())
