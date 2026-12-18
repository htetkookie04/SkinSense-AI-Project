# API documentation

## Current endpoints
- `GET /` — basic API welcome message
- `GET /api/health` — backend health check

## Planned endpoints
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/analysis`
- `GET /api/analysis/:id`
- `GET /api/analysis/history`
- `DELETE /api/analysis/:id`
- `GET /api/recommendations/:class`

Implement authentication, upload validation, ownership checks, and storage policies before exposing user data.
