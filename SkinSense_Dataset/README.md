# SkinSense AI Dataset

Skin images in 5 classes for the SkinSense AI image-classification project.
`images/` holds the full raw collection (2,598 images). Cleaning decisions are in `labels_review.xlsx`.
After cleaning, 1,527 images remain (`labels_clean.csv`), split into train/validation/test (`split/`).

## Contents

```
SkinSense_Dataset/
  images/
    acne_blemishes/            400 images
    dark_spots_pigmentation/   300 images
    dry_flaky/                 584 images
    visible_redness/           914 images
    no_obvious_concern/        400 images
  split/
    train/<class>/             1,067 images
    validation/<class>/          230 images
    test/<class>/                230 images
  labels.csv                   one row per image (source label)
  labels_review.xlsx           cleaning decision for every image
  cleaning_log.csv             what happened to each image, and why
  labels_clean.csv             images kept after cleaning, with final label
  class_to_idx.json            fixed class order
  split_manifest.csv           image_id, label, group_id, split
  README.md
```

**Total: 2,598 raw images, 1,527 after cleaning**

## Classes

| class_id | label | Meaning |
|---|---|---|
| 0 | acne_blemishes | Pimples, bumps, blemishes |
| 1 | dark_spots_pigmentation | Dark spots, uneven skin tone |
| 2 | dry_flaky | Dry, flaky or peeling skin |
| 3 | visible_redness | Visible redness / rosacea-type redness |
| 4 | no_obvious_concern | None of the above clearly visible |

Images may show the face or other body skin, such as arms or legs. Both are accepted.

## labels.csv columns

| Column | Description |
|---|---|
| image_id | Unique ID, same as the file name without extension |
| file_path | Path relative to this folder |
| label | Class name from the source (before cleaning) |
| class_id | Class number (0–4) |
| source_dataset | Where the image came from |
| source_license | License of that source |
| original_filename | File name or path in the original source |
| width, height | Image size in pixels |
| sha256 | File hash, for duplicate checking |

The file is UTF-8 with BOM, so it opens correctly in Excel.

## Cleaning status (labels_review.xlsx)

Every image has a first-pass decision from a visual review:
- `action`: keep / remove / relabel
- `new_label`: the corrected class, for relabel rows
- `reason`: ok, watermark, not_face, ad_stock, wrong_label, ambiguous, low_quality, heavy_filter or censored
- `note`: extra information, such as the image source group or a near duplicate. Images with an unclear label were set to remove (reason `ambiguous`).

Images expected to remain after cleaning (keep + relabel into the class):

| Class | Images | After cleaning |
|---|---:|---:|
| acne_blemishes | 400 | 278 |
| dark_spots_pigmentation | 300 | 231 |
| dry_flaky | 584 | 227 |
| visible_redness | 914 | 525 |
| no_obvious_concern | 400 | 266 |
| **Total** | **2,598** | **1,527** |

The `summary` sheet recalculates these numbers when decisions change.

## Sources and licenses

| Source | Used for | Images | License |
|---|---|---:|---|
| Kaggle — Skin Assessment Dataset (uploader: jhirshaikh), 13-class release — https://www.kaggle.com/datasets/jhirshaikh/skin-assessment-dataset | acne, dark spots, redness, normal | 1,395 | CC0 as declared by the uploader. It was built from 5 other Kaggle datasets, so rights for each photo are not guaranteed. Many images are DermNet photos. |
| Roboflow Universe — test-itme1/dark-spots-fr6g1 v1 | dark spots | 49 | CC BY 4.0 |
| Roboflow Universe — mositureprojesi/dry_oily_normal-skin v4 | dry, normal | 163 | CC BY 4.0 |
| Hugging Face — Prajantha/skintype2 (dry folder) | dry | 274 | Not stated |
| Roboflow Universe — test-itme1/redness-7qf1p v1 | redness | 267 | CC BY 4.0 |
| Roboflow Universe — skin-4rjsn/rosacea-2m-ruuor v1 | redness | 97 | CC BY 4.0 |
| Roboflow Universe — facialanalysis/skinmoisture-redness v1 | redness, dry | 70 | CC BY 4.0 |
| Roboflow Universe — dental-caries-mlx7r/face-skin-problems v1 | redness, dry | 66 | CC BY 4.0 |
| Roboflow Universe — skinsightproject/facial-skin-classification-crpmo v3 | redness | 65 | CC BY 4.0 |
| Roboflow Universe — deneme-lpg5a/dryness_segmentation-aph3f v3 | dry | 96 | CC BY 4.0 |
| Roboflow Universe — thanhs-workspace-scico/skin-4tchc v2 | dry | 22 | CC BY 4.0 |
| Roboflow Universe — sanjanar-yktgw/dry-pqv8w v1 | dry | 20 | CC BY 4.0 |
| Roboflow Universe — skin-dncny/skin-problem-qm4em v4 | dry | 14 | CC BY 4.0 |

Each Roboflow project's URL is `https://universe.roboflow.com/<workspace>/<project>`.
CC BY 4.0 sources must be credited in any report or presentation.
**Use for academic work only. Do not publish or redistribute these images.**

## How it was built

1. **First collection (1,881 images)**
   - Kaggle `acne`, `dark_spots or Hyperpigmentation`, `Rosacea` and `normal` folders. The disease classes were not used.
   - Roboflow dry_oily_normal `dry` and `normal` folders.
   - Roboflow Dark Spots, all images.
   - Prajantha/skintype2 `dry` folder.
   - Left out:
     - Kaggle `aug_*` files, which are pre-augmented copies.
     - WhatsApp photos, for privacy.
     - Exact duplicates (SHA-256) and near duplicates (pHash distance ≤ 8).
   - Capped at 400 images per class (random, seed 42).
2. **First-pass review.** Most Kaggle redness images (about 360 of 400) and many acne images carry a "©DermNet" watermark, so they were marked remove. After that, dry and redness had too few images.
3. **Second collection (717 images added)**
   - Searched Roboflow Universe for redness, rosacea and dry-skin datasets with a CC BY 4.0 license.
   - Image-level labels came from the class folders, or from `_classes.csv` for multi-label exports.
   - For detection/multi-label sources, images marked with redness went to `visible_redness`. Images marked dry, and not marked redness, went to `dry_flaky`.
   - Roboflow augmented copies were removed: one image was kept per original file name (the part before `.rf.`).
   - Near duplicates were removed against the existing dataset and within the new pool (pHash distance ≤ 8).
   - 2,928 candidates were reduced to 1,380 by de-duplication. These were reviewed visually, and only keep and relabel images (717) were added.

## Known issues

1. **Remaining watermarks.** Faint watermarks may have been missed.
2. **Non-face skin.** Some classes include arm, leg or body skin, especially `no_obvious_concern` (hairy arm and leg patches). A model could learn "body skin = normal". Check results separately for face and body images.
3. **Image style differs by source.**
   - Clinical close-ups, selfies and 640×640 stretched Roboflow exports, some with black padding.
   - A model could learn the style instead of the skin.
4. **Class imbalance after cleaning.** redness 525 vs dry 227. Cap or weight classes during training.
5. **Same person, several photos.** Some sources contain several photos of one person. When splitting, keep near-duplicates in the same split.

## Train / validation / test split

Made with `scripts/make_split.py` (seed 42):
- Images with perceptual hash distance ≤ 10, or noted as the same subject / near-duplicate, form one group. A group is always in one split only (checked in the script).
- 4 large groups (69 rosacea images of the same few patients) are always in train.
- Each class is split 70 / 15 / 15, so every split has the same class ratio (largest difference 0.7%).

| Class | Train | Validation | Test | Total |
|---|---:|---:|---:|---:|
| acne_blemishes | 195 | 42 | 41 | 278 |
| dark_spots_pigmentation | 160 | 35 | 36 | 231 |
| dry_flaky | 159 | 34 | 34 | 227 |
| visible_redness | 367 | 79 | 79 | 525 |
| no_obvious_concern | 186 | 40 | 40 | 266 |
| **Total** | **1,067** | **230** | **230** | **1,527** |

Do not use the test split for any decision before final evaluation.

## Rebuilding

If `labels_review.xlsx` is changed, run from the project folder:

```
python scripts/apply_cleaning.py
python scripts/make_split.py
```
