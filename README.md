# SkinSense

AI-assisted skin condition information and skincare guidance project.

## Project structure
- `client/` — React + Vite frontend
- `server/` — Node.js + Express API
- `ai-service/` — Python + FastAPI model integration placeholder
- `docs/` — integration notes

## Requirements
- Node.js LTS and npm
- Python 3.10+
- MongoDB (local or hosted) when database features are enabled

## Run the frontend
```bash
cd client
npm install
npm run dev
```

## Run the backend
```bash
cd server
npm install
copy .env.example .env
npm run dev
```
On Windows PowerShell, `copy` works. Edit `.env` if needed. Test:
`http://localhost:5000/api/health`

## Run the AI service (placeholder)
```bash
cd ai-service
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
The AI endpoint is a placeholder until the model team supplies the trained model and its preprocessing/class mapping details.

## Important
This starter does not diagnose skin disease. Predictions are informational only and should be reviewed by qualified professionals. Do not store skin images without informed consent and appropriate security.
