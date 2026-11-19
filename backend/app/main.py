import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

load_dotenv()

from app.database import Base, engine
from app.seed import seed_database
from app.routes import courses, tasks, blocks, profile, ai

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize DB & Seed data on startup
    Base.metadata.create_all(bind=engine)
    try:
        seed_database()
    except Exception as e:
        print(f"Seed note: {e}")
    yield

app = FastAPI(
    title="Adaptive AI Study Planner API",
    description="Deterministic backward scheduler + Gemini active recall quizzes & syllabus parser",
    version="1.0.0",
    lifespan=lifespan
)

# CORS configuration
origins = os.getenv("CORS_ORIGINS", "*").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if "*" in origins else origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(courses.router)
app.include_router(tasks.router)
app.include_router(blocks.router)
app.include_router(profile.router)
app.include_router(ai.router)

@app.get("/api/health")
def health_check():
    gemini_key_configured = bool(os.getenv("GEMINI_API_KEY", "").strip()) and os.getenv("GEMINI_API_KEY") != "your_gemini_api_key_here"
    return {
        "status": "healthy",
        "service": "Adaptive AI Study Planner API",
        "gemini_live_mode": gemini_key_configured,
        "scheduler_engine": "Deterministic Backward Engine (Zero Date LLM Arithmetic)",
        "version": "1.0.0"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
