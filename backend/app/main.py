"""FastAPI application entry point."""

import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.database import engine, Base

# Import all models so Base.metadata knows about them
from app.models.user import User          # noqa: F401
from app.models.profile import Profile    # noqa: F401
from app.models.diet_plan import DietPlan # noqa: F401
from app.models.feedback import Feedback  # noqa: F401
from app.models.progress_log import ProgressLog  # noqa: F401

# Import routers
from app.routers import auth, users, profiles, diet_plans, feedback, progress, webhooks

settings = get_settings()
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: create tables
    logger.info("Creating database tables...")
    Base.metadata.create_all(bind=engine)
    logger.info("Database ready.")

    # Seed a default admin if the DB is empty
    from app.database import SessionLocal
    from app.utils.security import hash_password
    from app.models.user import UserRole
    db = SessionLocal()
    try:
        if db.query(User).count() == 0:
            admin = User(
                email="admin@dietconsultant.com",
                username="admin",
                hashed_password=hash_password("admin123"),
                full_name="System Administrator",
                role=UserRole.ADMIN,
            )
            nutritionist = User(
                email="nutritionist@dietconsultant.com",
                username="nutritionist",
                hashed_password=hash_password("nutri123"),
                full_name="Dr. Sarah Chen",
                role=UserRole.NUTRITIONIST,
            )
            db.add_all([admin, nutritionist])
            db.commit()
            logger.info("Seeded default admin and nutritionist accounts.")
    finally:
        db.close()

    yield
    # Shutdown
    logger.info("Application shutting down.")


app = FastAPI(
    title="AI-Powered Diet Consultant Management System",
    description=(
        "Intelligent diet management platform integrating AI-based diet plan generation, "
        "nutritionist feedback, progress tracking, and workflow automation."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(profiles.router)
app.include_router(diet_plans.router)
app.include_router(feedback.router)
app.include_router(progress.router)
app.include_router(webhooks.router)


@app.get("/")
def root():
    return {
        "name": settings.APP_NAME,
        "version": "1.0.0",
        "docs": "/docs",
        "status": "running",
    }
