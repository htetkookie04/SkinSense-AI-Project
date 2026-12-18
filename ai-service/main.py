from fastapi import FastAPI

app = FastAPI(title="SkinSense AI Service", version="0.1.0")

@app.get("/health")
def health():
    return {"success": True, "message": "SkinSense AI service is running"}

@app.post("/predict")
def predict():
    # Placeholder only. Replace with the model team's confirmed preprocessing
    # and inference code. Do not return a fabricated skin-condition prediction.
    return {
        "success": False,
        "status": "model_not_connected",
        "message": "The trained model has not been connected yet."
    }
