
from io import BytesIO

from fastapi import FastAPI, UploadFile, File, HTTPException, Form
from PIL import Image, UnidentifiedImageError

from predict import predict_image
from predict_m1 import predict_m1
from predict_m2 import predict_m2
from face_validation import contains_face


app = FastAPI(
    title="SkinSense AI Service",
    version="1.0.0"
)


@app.get("/health")
def health():
    return {
        "success": True,
        "message": "SkinSense AI service is running",
        "models": ["m1", "m2", "m3"],
        "face_validation": True
    }


@app.post("/predict")
async def predict(
    file: UploadFile = File(...),
    model: str = Form("m3")
):

    # 1. Validate selected model
    model = model.lower().strip()

    if model not in ["m1", "m2", "m3"]:
        raise HTTPException(
            status_code=400,
            detail="Invalid model. Choose m1, m2, or m3."
        )

    # 2. Check uploaded file type
    if file.content_type not in [
        "image/jpeg",
        "image/png",
        "image/webp"
    ]:
        raise HTTPException(
            status_code=400,
            detail="Please upload a JPEG, PNG, or WebP image."
        )

    try:
        # 3. Read uploaded image
        image_bytes = await file.read()

        if not image_bytes:
            raise HTTPException(
                status_code=400,
                detail="Uploaded image is empty."
            )

        # 4. Open and validate image
        image = Image.open(BytesIO(image_bytes))
        image.load()

        # 5. Face validation
        if not contains_face(image):
            raise HTTPException(
                status_code=400,
                detail="No face detected. Please upload a clear face image."
            )

        # 6. Select prediction model
        if model == "m1":
            result = predict_m1(image)

        elif model == "m2":
            result = predict_m2(image)

        else:
            result = predict_image(image)

        # 7. Return result
        return {
            "success": True,
            "message": "Face image analyzed successfully",
            "selected_model": model,
            "prediction": result
        }

    except UnidentifiedImageError:
        raise HTTPException(
            status_code=400,
            detail="Invalid image file."
        )

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(error)}"
        )
