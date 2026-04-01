import os
import json
from pathlib import Path
from functools import lru_cache

CONFIG_FILE = Path(__file__).parent / ".app_config.json"


class Settings:
    """Application settings loaded from environment variables,
    with runtime overrides persisted to a local JSON config file.

    In Databricks Apps, DATABRICKS_HOST and auth credentials are injected
    automatically via the service principal. For local dev, load from .env.
    """

    def __init__(self):
        runtime = _load_runtime_config()

        self.databricks_host: str = os.getenv("DATABRICKS_HOST", "")
        self.databricks_token: str = os.getenv("DATABRICKS_TOKEN", "")
        self.warehouse_id: str = (
            runtime.get("warehouse_id") or os.getenv("DATABRICKS_WAREHOUSE_ID", "")
        )
        self.dq_catalog: str = (
            runtime.get("dq_catalog") or os.getenv("DQ_APP_CATALOG", "")
        )
        self.dq_schema: str = (
            runtime.get("dq_schema") or os.getenv("DQ_APP_SCHEMA", "")
        )
        self.app_env: str = os.getenv("APP_ENV", "dev")
        self.initialized: bool = runtime.get("initialized", False)

    @property
    def is_production(self) -> bool:
        return self.app_env == "prod"

    @property
    def is_configured(self) -> bool:
        if not (self.initialized and self.warehouse_id):
            return False
        # "skip-testing" is a local-only bypass and should never be treated
        # as a valid deployed configuration in production.
        if self.warehouse_id == "skip-testing" and self.is_production:
            return False
        return True

    @property
    def has_unity_catalog(self) -> bool:
        return bool(self.dq_catalog and self.dq_schema)

    @property
    def metadata_prefix(self) -> str:
        if self.has_unity_catalog:
            return f"{self.dq_catalog}.{self.dq_schema}"
        return ""


def _load_runtime_config() -> dict:
    if CONFIG_FILE.exists():
        try:
            return json.loads(CONFIG_FILE.read_text())
        except (json.JSONDecodeError, OSError):
            return {}
    return {}


def save_runtime_config(config: dict):
    """Persist runtime configuration and clear the settings cache."""
    existing = _load_runtime_config()
    existing.update(config)
    CONFIG_FILE.write_text(json.dumps(existing, indent=2))
    get_settings.cache_clear()


@lru_cache()
def get_settings() -> Settings:
    return Settings()
