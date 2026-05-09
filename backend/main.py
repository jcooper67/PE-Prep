from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.config import settings
from app.routers import auth, questions, sessions, stats

app = FastAPI(title="Structural PE Prep API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/static", StaticFiles(directory="static"), name="static")

app.include_router(auth.router,      prefix="/api/auth",      tags=["auth"])
app.include_router(questions.router, prefix="/api/questions", tags=["questions"])
app.include_router(sessions.router,  prefix="/api/sessions",  tags=["sessions"])
app.include_router(stats.router,     prefix="/api/stats",     tags=["stats"])


@app.get("/api/health")
def health():
    return {"status": "ok"}
