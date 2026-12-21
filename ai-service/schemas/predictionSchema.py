
from pydantic import BaseModel
from typing import Optional, Any


class PredictionResponse(BaseModel):
    success: bool
    status: str
    message: Optional[str] = None
    selected_model: Optional[str] = None
    prediction: Optional[dict[str, Any]] = None
