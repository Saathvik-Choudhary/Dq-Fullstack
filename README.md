# UnityTrust Data Observability

Data quality profiling and monitoring for Azure Databricks Unity Catalog, powered by the DQX library.

## Architecture

- **Frontend**: Angular 21 SPA (Tailwind CSS, Material Icons)
- **Backend**: Python FastAPI (DQX library, Databricks SDK)
- **Deployment**: Azure Databricks Apps
- **Storage**: Unity Catalog Delta tables

## Prerequisites

- Node.js 20+
- Python 3.10+
- Azure Databricks workspace with Unity Catalog enabled
- A running SQL Warehouse

## Local Development

### Frontend

```bash
npm install
npm start
```

The Angular dev server runs on `http://localhost:4200` and proxies `/api/*` to the FastAPI backend.

### Backend

```bash
pip install -r backend/requirements.txt
cp .env.example .env
# Edit .env with your Databricks credentials
uvicorn backend.main:app --reload --port 8000
```

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABRICKS_HOST` | Workspace URL (auto-injected in Databricks Apps) | Local dev only |
| `DATABRICKS_TOKEN` | Personal access token (auto-injected in Databricks Apps) | Local dev only |
| `DATABRICKS_WAREHOUSE_ID` | SQL Warehouse ID | Yes |
| `DQ_APP_CATALOG` | Catalog for app metadata (default: `dq_app`) | No |
| `DQ_APP_SCHEMA` | Schema for app metadata (default: `metadata`) | No |
| `APP_ENV` | `dev`, `test`, or `prod` | No |

## Deploying to Azure Databricks

### Step 1: Build the frontend

```bash
npm install
npm run build:prod
```

This produces `dist/browser/browser/` which FastAPI serves as static files.

### Step 2: Deploy via Databricks CLI

```bash
# Install Databricks CLI if not already installed
pip install databricks-cli

# Configure authentication
databricks configure --host https://your-workspace.azuredatabricks.net

# Deploy the app
databricks apps deploy unitytrust --source-code-path . --app-config app.yaml
```

### Step 3: First-time setup

1. Open the deployed app URL in your browser
2. You'll be redirected to the **Setup Wizard** automatically
3. Enter your **SQL Warehouse ID**
4. Click **Test Connection** to verify
5. Choose a catalog/schema name for metadata storage
6. Click **Initialize** — the app auto-creates all required tables

### What the setup creates

The app provisions 4 Delta tables in your chosen catalog/schema:

| Table | Purpose |
|-------|---------|
| `profile_runs` | Profiling execution history |
| `quality_rules` | DQ rule definitions and statuses |
| `dq_metrics` | Quality check results and trust scores |
| `alerts` | Quality incident tracking |

### Required permissions

The Databricks Apps service principal needs:

- `CAN USE` on the SQL Warehouse
- `CREATE CATALOG` on the metastore (or `USE CATALOG` + `CREATE SCHEMA` if the catalog exists)
- `SELECT` on any tables you want to profile
- `CREATE TABLE` on source schemas where you apply quality checks (DQX creates `_dq_output` / `_dq_quarantine` tables)

## Project Structure

```
├── app.yaml                  # Databricks Apps deployment config
├── backend/
│   ├── main.py               # FastAPI entry point
│   ├── config.py             # Settings with persistent runtime config
│   ├── routers/              # API route handlers
│   │   ├── setup.py          # Setup wizard endpoints
│   │   ├── catalog.py        # Unity Catalog browsing
│   │   ├── profiling.py      # DQX profiling
│   │   ├── rules.py          # Rule management
│   │   ├── dashboard.py      # Dashboard analytics
│   │   └── alerts.py         # Alert management
│   ├── services/             # Business logic
│   │   ├── databricks_service.py  # SDK + SQL execution
│   │   ├── metadata.py       # Table provisioning
│   │   ├── dqx_profiling.py  # DQX profiler integration
│   │   ├── dqx_rules.py      # Rule lifecycle
│   │   └── dqx_dashboard.py  # Aggregation + alerts
│   └── models/
│       └── schemas.py        # Pydantic models
├── src/app/
│   ├── setup.component.*     # Setup wizard UI
│   ├── dashboard.component.ts
│   ├── catalog.component.ts
│   ├── health.component.ts
│   ├── rules.component.ts
│   ├── alerts.component.ts
│   ├── services/             # Angular HTTP services + route guard
│   └── models/interfaces.ts  # TypeScript interfaces
└── proxy.conf.json           # Dev proxy config
```
