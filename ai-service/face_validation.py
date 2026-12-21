
import cv2
import numpy as np
from PIL import Image


# Load OpenCV's pre-trained face detector
face_cascade = cv2.CascadeClassifier(
    cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
)


def contains_face(image: Image.Image) -> bool:
    # Convert PIL image to OpenCV format
    image_array = np.array(image.convert("RGB"))

    # Convert RGB to grayscale
    gray_image = cv2.cvtColor(
        image_array,
        cv2.COLOR_RGB2GRAY
    )

    # Detect faces
    faces = face_cascade.detectMultiScale(
        gray_image,
        scaleFactor=1.1,
        minNeighbors=5,
        minSize=(80, 80)
    )

    return len(faces) > 0
