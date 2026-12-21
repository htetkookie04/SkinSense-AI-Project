
from pathlib import Path

import torch
import torch.nn.functional as F
from torchvision.models import efficientnet_b0

from preprocessing import preprocess_image


# Model configuration
MODEL_PATH = Path(__file__).parent / "models" / "best_model.pt"

CLASS_NAMES = [
    "acne_blemishes",
    "dark_spots_pigmentation",
    "dry_flaky",
    "visible_redness",
    "no_obvious_concern",
]

CONFIDENCE_THRESHOLD = 0.90
UNCERTAIN_MARGIN = 0.10

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")


def load_model():
    """Load the trained EfficientNet-B0 model."""

    if not MODEL_PATH.exists():
        raise FileNotFoundError(
            f"Trained model not found: {MODEL_PATH}"
        )

    # Create EfficientNet-B0
    model = efficientnet_b0(weights=None)

    # Change the final classifier to 5 output classes
    model.classifier[1] = torch.nn.Linear(
        model.classifier[1].in_features,
        len(CLASS_NAMES)
    )

    # Load trained model weights
    state_dict = torch.load(
        MODEL_PATH,
        map_location=DEVICE,
        weights_only=False
    )

    model.load_state_dict(state_dict, strict=True)

    model.to(DEVICE)
    model.eval()

    return model


# Load model once when the module starts
model = load_model()


def predict_image(image):
    """Predict a skin-condition class from a PIL image."""

    image_tensor = preprocess_image(image)
    image_tensor = image_tensor.to(DEVICE)

    with torch.inference_mode():
        outputs = model(image_tensor)
        probabilities = F.softmax(outputs, dim=1)

    probabilities = probabilities[0]

    top_values, top_indices = torch.topk(
        probabilities,
        k=2
    )

    predicted_index = top_indices[0].item()
    confidence = top_values[0].item()

    second_confidence = top_values[1].item()
    margin = confidence - second_confidence

    is_uncertain = (
        confidence < CONFIDENCE_THRESHOLD
        or margin < UNCERTAIN_MARGIN
    )

    return {
        "predicted_class": CLASS_NAMES[predicted_index],
        "confidence": round(confidence, 4),
        "is_uncertain": is_uncertain,
        "probabilities": {
            CLASS_NAMES[i]: round(probabilities[i].item(), 4)
            for i in range(len(CLASS_NAMES))
        }
    }
