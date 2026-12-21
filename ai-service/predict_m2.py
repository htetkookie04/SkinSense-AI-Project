
import torch
import joblib
from torchvision import models, transforms
from PIL import Image

from pathlib import Path

# Model paths
BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "models" / "m2_logreg.joblib"

# Device
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")

# Image preprocessing from the original M2 training notebook
IMG_SIZE = 224

MEAN = [0.485, 0.456, 0.406]
STD = [0.229, 0.224, 0.225]

eval_transform = transforms.Compose([
    transforms.Resize((IMG_SIZE, IMG_SIZE)),
    transforms.ToTensor(),
    transforms.Normalize(MEAN, STD),
])

# Load trained EfficientNet-B0 feature extractor
backbone = models.efficientnet_b0(
    weights=models.EfficientNet_B0_Weights.IMAGENET1K_V1
)

backbone.classifier = torch.nn.Identity()
backbone = backbone.to(DEVICE)
backbone.eval()

# Load trained Logistic Regression pipeline
m2_model = joblib.load(MODEL_PATH)


def predict_m2(image: Image.Image):
    """
    Predict using M2:
    EfficientNet-B0 feature extraction + Logistic Regression.
    """

    image = image.convert("RGB")
    image_tensor = eval_transform(image).unsqueeze(0).to(DEVICE)

    # Extract 1280 features
    with torch.inference_mode():
        features = backbone(image_tensor)

    features = features.cpu().numpy()

    # Predict probabilities
    probabilities = m2_model.predict_proba(features)[0]

    # Find top class
    predicted_index = int(probabilities.argmax())
    confidence = float(probabilities[predicted_index])

    # Class mapping
    classes = [
        "acne_blemishes",
        "dark_spots_pigmentation",
        "dry_flaky",
        "visible_redness",
        "no_obvious_concern",
    ]

    predicted_class = classes[predicted_index]

    # Sort all classes by probability
    ranked = sorted(
        zip(classes, probabilities.tolist()),
        key=lambda item: item[1],
        reverse=True
    )

    top_3 = [
        {
            "class_name": name,
            "confidence": float(score)
        }
        for name, score in ranked[:3]
    ]

    return {
        "model": "M2",
        "predicted_class": predicted_class,
        "confidence": confidence,
        "is_uncertain": confidence < 0.90,
        "probabilities": {
            name: float(score)
            for name, score in zip(classes, probabilities.tolist())
        },
        "top_3": top_3
    }
