# UnityTrust Data Observability

A secure, fully-Python data quality application for Azure Databricks. Profiles tables, auto-generates DQ rules via the DQX library, executes quality checks, and tracks anomalies — all through Unity Catalog.

## Architecture

- **Backend**: Python FastAPI serving Jinja2 HTML templates and REST APIs
- **Frontend**: Server-rendered HTML with Tailwind CSS (CDN) and vanilla JavaScript
- **Data Layer**: Unity Catalog Delta tables for metadata; DQX library for profiling and checks
- **Auth**: Databricks Apps service principal (auto-injected OAuth)

No Node.js, no Angular, no external API calls — everything runs as a single Python process.

## Project Structure

```
├── app.yaml                    # Databricks Apps deployment config
├── requirements.txt            # Python dependencies
├── backend/
│   ├── main.py                 # FastAPI app with page routes + API routes
│   ├── config.py               # Settings from env + runtime config
│   ├── __init__.py
│   ├── templates/              # Jinja2 HTML templates
│   │   ├── base.html           # Shared layout with navbar
│   │   ├── base_sidebar.html   # Layout with catalog sidebar
│   │   ├── setup.html          # First-time setup wizard
│   │   ├── dashboard.html      # Quality overview dashboard
│   │   ├── catalog.html        # Unity Catalog browser
│   │   ├── schemas.html        # Schema explorer
│   │   ├── tables.html         # Table explorer
│   │   ├── dataset_details.html# Table detail + profiling
│   │   ├── health.html         # Profiling history
│   │   ├── profile_run.html    # Run detail view
│   │   ├── rules.html          # Rule collection library
│   │   ├── rule_collection.html# Rule accept/reject/apply
│   │   └── alerts.html         # Alert management
│   ├── static/js/
│   │   ├── utils.js            # Shared API + DOM helpers
│   │   └── setup.js            # Setup wizard logic
│   ├── routers/                # FastAPI API routers
│   ├── services/               # Databricks SDK + DQX integrations
│   └── models/                 # Pydantic schemas
```

## Deployment to Azure Databricks

### Prerequisites

1. Azure Databricks workspace with Unity Catalog enabled
2. Databricks CLI installed and configured
3. A running SQL Warehouse

### Deploy

```bash
# Install Databricks CLI if needed
pip install databricks-cli

# Deploy the app
databricks apps deploy unity-trust --source-code-path . --app-config app.yaml
```

### First-Time Setup

On first launch, the setup wizard will guide you through:
1. **SQL Warehouse** — enter your warehouse ID
2. **Metadata Location** — choose catalog/schema for app metadata tables
3. **Initialize** — auto-creates 4 metadata tables (profile_runs, quality_rules, dq_metrics, alerts)

### Required Permissions

| Permission | Scope | Purpose |
|---|---|---|
| `CAN USE` | SQL Warehouse | Execute queries |
| `CREATE CATALOG` | Metastore (or `USE CATALOG` + `CREATE SCHEMA`) | Create metadata storage |
| `SELECT` | Source tables | Profile data |
| `CREATE TABLE` | Source schema | DQX writes `_dq_output` / `_dq_quarantine` tables |

## Local Development

```bash
# Create a .env file
cp .env.example .env
# Edit .env with your DATABRICKS_HOST and DATABRICKS_TOKEN

# Install dependencies
pip install -r requirements.txt

# Run the server
uvicorn backend.main:app --reload --port 8000
```

Open `http://localhost:8000` in your browser.
