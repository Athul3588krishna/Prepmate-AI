# Installation, Environment & Deployment Guide — PrepMate AI

## 1. Environment Configuration

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env`:

| Variable | Description | Default / Example |
|---|---|---|
| `NODE_ENV` | `development` or `production` | `development` |
| `PORT` | Backend HTTP port | `5000` |
| `CLIENT_URL` | Allowed CORS origin(s), comma-separated | `http://localhost:5173` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/prepmate_ai` |
| `JWT_SECRET` | **Required in prod** (32+ random chars) | `replace_with_strong_secret` |
| `JWT_EXPIRES_IN` | JWT lifetime | `7d` |
| `GEMINI_API_KEY` | Google Gemini API key (optional; deterministic fallback if omitted) | `""` |
| `GEMINI_MODEL` | Gemini model ID | `gemini-2.5-flash` |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window in ms | `900000` |
| `RATE_LIMIT_MAX_REQUESTS` | General API max requests/window | `200` |
| `AI_RATE_LIMIT_MAX_REQUESTS` | AI endpoint max requests/window | `40` |
| `MAX_FILE_SIZE_MB` | Max uploaded resource size | `10` |

### Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env`:
- `VITE_API_URL=/api` (or `http://localhost:5000/api`)
- `VITE_SOCKET_URL=http://localhost:5000`

---

## 2. Local Installation & Verification

```bash
# 1. Backend
cd backend
npm install
npm test
npm run dev

# 2. Frontend (in a separate terminal)
cd frontend
npm install
npm run build
npm run dev
```

---

## 3. Production Deployment (Docker Compose)

A production `docker-compose.yml` is provided at the repository root, orchestrating:
- `mongo` (MongoDB 7 with persistent volume `mongo_data`)
- `backend` (Node 22 Alpine running `src/server.js`)
- `frontend` (Multi-stage Vite build served via Nginx with `/api` and `/socket.io` reverse proxy)

```bash
# Set production secrets in your shell or root .env
export JWT_SECRET="your_strong_32_plus_char_secret_key"
export GEMINI_API_KEY="your_google_gemini_api_key"

docker compose up -d --build
```

The application will be available at `http://localhost:8080`.
