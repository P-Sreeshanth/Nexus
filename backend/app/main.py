"""
NEXUS Backend - FastAPI Application
Agentic GraphRAG Platform powered by LangGraph and Groq
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .api.routes import router
from .config import get_settings

settings = get_settings()

app = FastAPI(
    title="NEXUS API",
    description="Agentic GraphRAG Platform - Knowledge Intelligence Backend",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.frontend_url,
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routes
app.include_router(router, prefix="/api")


@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "name": "NEXUS API",
        "version": "1.0.0",
        "status": "running",
        "docs": "/docs",
    }


@app.on_event("startup")
async def startup_event():
    """Application startup tasks."""
    print("🚀 NEXUS API Starting...")
    print(f"📡 Frontend URL: {settings.frontend_url}")
    print(f"🤖 Groq Model: {settings.groq_model}")
    print("✅ Ready to accept connections")


@app.on_event("shutdown")
async def shutdown_event():
    """Application shutdown tasks."""
    print("👋 NEXUS API Shutting down...")
