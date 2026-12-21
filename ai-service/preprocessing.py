
from PIL import Image
from torchvision import transforms

# Preprocessing settings confirmed by the model team
IMAGE_SIZE = (224, 224)

NORMALIZE_MEAN = [0.485, 0.456, 0.406]
NORMALIZE_STD = [0.229, 0.224, 0.225]

# Convert the image into the format expected by EfficientNet-B0
image_transform = transforms.Compose([
    transforms.Resize(
        IMAGE_SIZE,
        interpolation=transforms.InterpolationMode.BILINEAR
    ),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=NORMALIZE_MEAN,
        std=NORMALIZE_STD
    )
])


def preprocess_image(image: Image.Image):
    """
    Prepare an uploaded image for EfficientNet-B0.

    1. Convert to RGB.
    2. Resize to 224 x 224 using bilinear interpolation.
    3. Convert pixels to tensors.
    4. Normalize using ImageNet mean and standard deviation.
    """
    image = image.convert("RGB")

    tensor = image_transform(image)

    # Add batch dimension: [1, 3, 224, 224]
    return tensor.unsqueeze(0)
