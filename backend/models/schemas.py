from pydantic import BaseModel
from typing import Optional


class CatalogInfo(BaseModel):
    name: str
    comment: Optional[str] = None
    owner: Optional[str] = None
    schema_count: int = 0


class SchemaInfo(BaseModel):
    name: str
    catalog_name: str
    comment: Optional[str] = None
    owner: Optional[str] = None
    table_count: int = 0


class ColumnInfo(BaseModel):
    name: str
    type_name: str
    type_text: str
    position: int
    nullable: bool = True
    comment: Optional[str] = None


class TableInfo(BaseModel):
    name: str
    catalog_name: str
    schema_name: str
    table_type: Optional[str] = None
    data_source_format: Optional[str] = None
    columns: list[ColumnInfo] = []
    comment: Optional[str] = None
    owner: Optional[str] = None
    storage_location: Optional[str] = None
    created_at: Optional[str] = None
    updated_at: Optional[str] = None

    @property
    def full_name(self) -> str:
        return f"{self.catalog_name}.{self.schema_name}.{self.name}"


class TableSampleRow(BaseModel):
    values: dict


class ProfileRunRequest(BaseModel):
    table_full_name: str
    sample_fraction: float = 0.3
    limit: int = 1000


class BatchProfileRequest(BaseModel):
    patterns: list[str]
    sample_fraction: float = 0.3
    limit: int = 1000


class ProfileRunSummary(BaseModel):
    run_id: str
    table_full_name: str
    status: str
    started_at: str
    completed_at: Optional[str] = None
    row_count: int = 0
    column_count: int = 0
    rules_generated: int = 0
    duration_seconds: Optional[float] = None


class ColumnProfile(BaseModel):
    column_name: str
    type_name: str
    count: int = 0
    count_non_null: int = 0
    count_null: int = 0
    null_percentage: float = 0.0
    distinct_count: Optional[int] = None
    mean: Optional[float] = None
    stddev: Optional[float] = None
    min_value: Optional[str] = None
    max_value: Optional[str] = None


class ProfileRunDetail(BaseModel):
    run_id: str
    table_full_name: str
    status: str
    started_at: str
    completed_at: Optional[str] = None
    row_count: int = 0
    column_count: int = 0
    rules_generated: int = 0
    duration_seconds: Optional[float] = None
    column_profiles: list[ColumnProfile] = []
    rules: list[dict] = []


class RuleCandidate(BaseModel):
    rule_id: str
    collection_id: str
    table_full_name: str
    column_name: Optional[str] = None
    rule_name: str
    check_type: str
    expression: str
    level: str = "error"
    status: str = "pending"
    confidence: Optional[float] = None


class RuleCollection(BaseModel):
    collection_id: str
    table_full_name: str
    created_at: str
    profile_run_id: Optional[str] = None
    total_rules: int = 0
    accepted_rules: int = 0
    rejected_rules: int = 0
    pending_rules: int = 0


class RuleActionRequest(BaseModel):
    rule_id: str


class ApplyRulesRequest(BaseModel):
    collection_id: str
    table_full_name: str


class QualityCheckResult(BaseModel):
    table_full_name: str
    total_rows: int = 0
    valid_rows: int = 0
    error_rows: int = 0
    warning_rows: int = 0
    trust_score: float = 0.0
    rules_evaluated: int = 0
    rules_passed: int = 0
    rules_failed: int = 0
    checked_at: str = ""


class DashboardSummary(BaseModel):
    total_tables_monitored: int = 0
    global_trust_score: float = 0.0
    total_profile_runs: int = 0
    active_rules: int = 0
    total_alerts: int = 0
    tables_at_risk: int = 0


class TrendPoint(BaseModel):
    date: str
    trust_score: float
    tables_checked: int = 0


class AlertInfo(BaseModel):
    alert_id: str
    table_full_name: str
    alert_type: str
    severity: str
    message: str
    created_at: str
    acknowledged: bool = False
    assigned_to: Optional[str] = None
