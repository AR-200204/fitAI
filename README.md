# FitAI — AI Virtual Try-On & Clothing Fit Prediction Platform

FitAI is a functional MVP that helps online clothing shoppers evaluate **two completely separate results**:

1. **Section A — AI Virtual Try-On:** Uses the official open-source [`fashn-ai/fashn-vton-1.5`](https://huggingface.co/spaces/fashn-ai/fashn-vton-1.5) Hugging Face Space via `gradio_client` (free ZeroGPU, no paid FASHN API key required).
2. **Section B — Physical Clothing Fit Prediction:** A transparent, rule-based measurement engine comparing body measurements against actual garment measurements using garment-specific ease thresholds and fabric stretch rules. It never uses a generated image alone to claim a garment physically fits.

---

## Project Structure

```text
FitAI/
├── backend/
│   ├── app/
│   │   ├── main.py                     # FastAPI entry point & CORS
│   │   ├── config.py                   # Environment-driven settings
│   │   ├── database.py                 # Modular SQLite persistence (measurements/metadata only)
│   │   ├── routes/
│   │   │   ├── health.py               # GET /api/health
│   │   │   ├── profile.py              # GET/POST /api/profile, GET /api/sessions
│   │   │   ├── fit.py                  # POST /api/fit-prediction
│   │   │   └── tryon.py                # POST /api/tryon
│   │   ├── schemas/                    # Pydantic request/response models
│   │   ├── services/
│   │   │   ├── virtual_tryon.py        # Modular FASHN VTON 1.5 HF Space adapter
│   │   │   └── fit_predictor.py        # Transparent rule-based fit engine
│   │   └── utils/
│   │       └── image_validation.py     # File type, size & Pillow integrity checks
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js                  # Dev proxy (/api -> http://127.0.0.1:8000)
│   ├── tailwind.config.js
│   └── src/
│       ├── App.jsx
│       ├── services/api.js
│       ├── components/                 # Navbar, Footer, ImageUploadCard, FitStatusBadge
│       └── pages/                      # Landing, Dashboard, Body Profile, Try-On, Fit Results
├── .gitignore
└── README.md
```

---

## Verified FASHN VTON 1.5 Space Interface

Live inspection of `https://huggingface.co/spaces/fashn-ai/fashn-vton-1.5`:

- **Hardware:** Hugging Face ZeroGPU (`zero-a10g`) — free public queue, not unlimited
- **SDK:** Gradio 6.3.0
- **API endpoint:** `/try_on`
- **Parameters:**
  - `person_image` (front-facing JPG/PNG via `gradio_client.handle_file`)
  - `garment_image` (JPG/PNG via `gradio_client.handle_file`)
  - `category` (`"tops"`, `"bottoms"`, or `"one-pieces"`, default `"tops"`)
  - `garment_photo_type` (`"model"` or `"flat-lay"`, default `"model"`)
  - `num_timesteps` (default `50`)
  - `guidance_scale` (default `1.5`)
  - `seed` (default `42`)
  - `segmentation_free` (default `true`)
- **Output:** Single generated `Image`

> **Note:** Free ZeroGPU Spaces have shared queues and daily/per-user quota limits. If the Space is sleeping, busy, or rate-limited, FitAI returns an honest error message instead of faking a result.

---

## Environment Variables (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` if you want to customize settings:

```env
HF_SPACE_ID=fashn-ai/fashn-vton-1.5
HF_TOKEN=
TRYON_TIMEOUT_SECONDS=180
MAX_UPLOAD_MB=10
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

- `HF_TOKEN` is **optional** (only needed if a Space requires authentication or to associate your free Hugging Face account with ZeroGPU requests). Never commit `.env` or hardcode tokens.
- For separate production frontend deployment, set `VITE_API_BASE_URL` in the frontend hosting environment to your backend URL.

---

## Running on Windows (CMD)

### 1. Start the Backend (FastAPI)

```cmd
cd /d c:\Users\User\Desktop\fitAI\backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

If `.venv` was already created, just run:

```cmd
cd /d c:\Users\User\Desktop\fitAI\backend
.venv\Scripts\activate
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Backend URL: `http://127.0.0.1:8000`
Interactive API docs: `http://127.0.0.1:8000/docs`

### 2. Start the Frontend (React + Vite)

Open a **second** CMD window:

```cmd
cd /d c:\Users\User\Desktop\fitAI\frontend
npm install
npm run dev
```

Frontend URL: `http://localhost:5173`

---

## Privacy & Security Notes

- Personal body photos are validated (JPG/JPEG/PNG, max 10 MB, verified with Pillow) and kept only in browser memory on the client.
- When you explicitly consent and click **Generate Try-On**, the backend writes short-lived temp files, calls the official `fashn-ai/fashn-vton-1.5` Space, and immediately deletes the temp files in a `finally` block.
- SQLite (`backend/data/fitai.db`) stores **only** numeric body measurements and try-on session metadata (never image bytes).
- Never logs image content or tokens.

---

## Current Limitations

- **Free ZeroGPU quotas:** End-to-end virtual try-on depends on the public `fashn-ai/fashn-vton-1.5` Space availability and queue limits.
- **Single-view try-on:** The official FASHN VTON 1.5 Space accepts one front-facing person photo; optional side/back photos are reference-only.
- **Garment measurements:** Physical fit prediction requires real garment measurements; FitAI never guesses them from a product image.
- **Size recommendation:** Recommending a specific label size (e.g., `M` vs `L`) via the API requires supplying a `size_chart` array with per-size measurements.
