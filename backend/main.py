import os
from pathlib import Path
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from backend.config import get_settings
from backend.routers import catalog, profiling, rules, dashboard, alerts, setup

load_dotenv()


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    print(f"UnityTrust DQ App starting in {settings.app_env} mode")
    print(f"Databricks host: {settings.databricks_host or '(auto-detected)'}")
    yield
    print("UnityTrust DQ App shutting down")


app = FastAPI(
    title="UnityTrust Data Observability",
    description="Data quality profiling and monitoring for Azure Databricks Unity Catalog",
    version="1.0.0",
    lifespan=lifespan,
)

settings = get_settings()
if not settings.is_production:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:4200", "http://localhost:3000"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

app.include_router(setup.router)
app.include_router(catalog.router)
app.include_router(profiling.router)
app.include_router(rules.router)
app.include_router(dashboard.router)
app.include_router(alerts.router)


@app.get("/api/health")
def health_check():
    return {"status": "ok", "env": settings.app_env}


DIST_DIR = Path(__file__).parent.parent / "dist" / "browser" / "browser"
if DIST_DIR.exists():
    app.mount("/", StaticFiles(directory=str(DIST_DIR), html=True), name="spa")
