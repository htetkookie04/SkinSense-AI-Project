from pydantic import BaseModel
from typing import Optional

class PredictionResponse(BaseModel):
    success: bool
    status: str
    message: Optional[str] = None
