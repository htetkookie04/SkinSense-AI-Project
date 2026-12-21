
import joblib
import cv2
import numpy as np

from pathlib import Path
from PIL import Image
from skimage.feature import local_binary_pattern


BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "models" / "m1_baseline.joblib"

IMG_SIZE = 224

CLASSES = [
    "acne_blemishes",
    "dark_spots_pigmentation",
    "dry_flaky",
    "visible_redness",
    "no_obvious_concern",
]

m1_model = joblib.load(MODEL_PATH)


def hist(channel, bins, value_range):
    h, _ = np.histogram(
        channel,
        bins=bins,
        range=value_range
    )
    return h / max(h.sum(), 1)


def extract_features(image):
    image = image.convert("RGB").resize(
        (IMG_SIZE, IMG_SIZE),
        Image.BILINEAR
    )

    rgb = np.asarray(image)

    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB)
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)

    features = [
        hist(hsv[..., 0], 18, (0, 180)),
        hist(hsv[..., 1], 8, (0, 256)),
        hist(hsv[..., 2], 8, (0, 256)),

        hist(lab[..., 0], 8, (0, 256)),
        hist(lab[..., 1], 16, (0, 256)),
        hist(lab[..., 2], 16, (0, 256)),

        np.concatenate([
            hsv.reshape(-1, 3).mean(0),
            hsv.reshape(-1, 3).std(0),
            lab.reshape(-1, 3).mean(0),
            lab.reshape(-1, 3).std(0),
        ]) / 255.0,
    ]

    for P, R in [(8, 1), (16, 2)]:
        lbp = local_binary_pattern(
            gray,
            P,
            R,
            method="uniform"
        )

        features.append(
            hist(lbp, P + 2, (0, P + 2))
        )

    return np.concatenate(features).astype(np.float32)


def predict_m1(image):
    features = extract_features(image).reshape(1, -1)

    if features.shape[1] != 114:
        raise ValueError(
            f"Expected 114 features, got {features.shape[1]}"
        )

    predicted_index = int(m1_model.predict(features)[0])
    predicted_class = CLASSES[predicted_index]

    decision_scores = m1_model.decision_function(features)[0]

    ranked = sorted(
        zip(m1_model.classes_, decision_scores),
        key=lambda item: item[1],
        reverse=True
    )

    top_3 = [
        {
            "class_name": CLASSES[int(class_id)],
            "decision_score": float(score)
        }
        for class_id, score in ranked[:3]
    ]

    return {
        "model": "M1",
        "predicted_class": predicted_class,
        "confidence": None,
        "confidence_type": "not_available",
        "is_uncertain": None,
        "decision_scores": {
            CLASSES[int(class_id)]: float(score)
            for class_id, score in ranked
        },
        "top_3": top_3
    }
