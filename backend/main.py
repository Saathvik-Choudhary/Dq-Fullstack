from pathlib import Path
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse, RedirectResponse, FileResponse
from fastapi.templating import Jinja2Templates

from backend.config import get_settings
from backend.routers import catalog, profiling, rules, dashboard, alerts, setup

load_dotenv()

BACKEND_DIR = Path(__file__).parent
templates = Jinja2Templates(directory=str(BACKEND_DIR / "templates"))


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    print(f"UnityTrust DQ App starting in {settings.app_env} mode")
    print(f"Databricks host: {settings.databricks_host or '(auto-detected)'}")
    yield
    print("UnityTrust DQ App shutting down")


app = FastAPI(
    title="UnityTrust Data Observability",
    version="1.0.0",
    lifespan=lifespan,
)

settings = get_settings()
if not settings.is_production:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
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


def _guard(request: Request):
    """Redirect to /setup if not configured."""
    s = get_settings()
    if not s.is_configured:
        return RedirectResponse(url="/setup")
    return None


@app.get("/", response_class=HTMLResponse)
def index():
    return RedirectResponse(url="/dashboard")


@app.get("/setup", response_class=HTMLResponse)
def setup_page(request: Request):
    return templates.TemplateResponse("setup.html", {"request": request, "hide_navbar": True})


@app.get("/dashboard", response_class=HTMLResponse)
def dashboard_page(request: Request):
    r = _guard(request)
    if r: return r
    return templates.TemplateResponse("dashboard.html", {"request": request, "active": "dashboard"})


@app.get("/catalog", response_class=HTMLResponse)
def catalog_page(request: Request):
    r = _guard(request)
    if r: return r
    return templates.TemplateResponse("catalog.html", {"request": request, "active": "catalog", "sidebar_active": "catalog"})


@app.get("/schemas", response_class=HTMLResponse)
def schemas_page(request: Request):
    r = _guard(request)
    if r: return r
    return templates.TemplateResponse("schemas.html", {"request": request, "active": "catalog", "sidebar_active": "schemas"})


@app.get("/tables", response_class=HTMLResponse)
def tables_page(request: Request):
    r = _guard(request)
    if r: return r
    return templates.TemplateResponse("tables.html", {"request": request, "active": "catalog", "sidebar_active": "tables"})


@app.get("/catalog/dataset/{dataset_name:path}", response_class=HTMLResponse)
def dataset_details_page(request: Request, dataset_name: str):
    r = _guard(request)
    if r: return r
    return templates.TemplateResponse("dataset_details.html", {"request": request, "active": "catalog", "sidebar_active": "", "dataset_name": dataset_name})


@app.get("/health", response_class=HTMLResponse)
def health_page(request: Request):
    r = _guard(request)
    if r: return r
    return templates.TemplateResponse("health.html", {"request": request, "active": "health"})


@app.get("/health/run/{run_id}", response_class=HTMLResponse)
def profile_run_page(request: Request, run_id: str):
    r = _guard(request)
    if r: return r
    return templates.TemplateResponse("profile_run.html", {"request": request, "active": "health", "run_id": run_id})


@app.get("/rules", response_class=HTMLResponse)
def rules_page(request: Request):
    r = _guard(request)
    if r: return r
    return templates.TemplateResponse("rules.html", {"request": request, "active": "rules"})


@app.get("/rules/collection/{collection_id}", response_class=HTMLResponse)
def rule_collection_page(request: Request, collection_id: str):
    r = _guard(request)
    if r: return r
    return templates.TemplateResponse("rule_collection.html", {"request": request, "active": "rules", "collection_id": collection_id})


@app.get("/alerts", response_class=HTMLResponse)
def alerts_page(request: Request):
    r = _guard(request)
    if r: return r
    return templates.TemplateResponse("alerts.html", {"request": request, "active": "alerts"})


app.mount("/static", StaticFiles(directory=str(BACKEND_DIR / "static")), name="static")

FAVICON_PATH = BACKEND_DIR / "static" / "favicon.ico"


@app.get("/favicon.ico", include_in_schema=False)
def favicon():
    if FAVICON_PATH.exists():
        return FileResponse(str(FAVICON_PATH))
    return RedirectResponse(url="/static/favicon.ico")
