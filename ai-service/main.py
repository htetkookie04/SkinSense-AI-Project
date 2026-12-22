
from io import BytesIO

from fastapi import FastAPI, UploadFile, File, HTTPException, Form
from PIL import Image, ImageOps, UnidentifiedImageError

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

        # Phone photos are often stored sideways with an EXIF rotation tag
        image = ImageOps.exif_transpose(image)

        # 5. Face check (advisory only: the detector misses close-up skin
        #    photos, which the models were trained on)
        face_detected = contains_face(image)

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
            "message": "Image analyzed successfully",
            "selected_model": model,
            "face_detected": face_detected,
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


# Run directly: python main.py
# AI_HOST stays 127.0.0.1 so only the Express server (same machine) can reach it.
if __name__ == "__main__":
    import os

    import uvicorn

    uvicorn.run(
        app,
        host=os.getenv("AI_HOST", "127.0.0.1"),
        port=int(os.getenv("AI_PORT", "8000")),
    )
