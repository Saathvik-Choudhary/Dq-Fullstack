export interface CatalogInfo {
  name: string;
  comment?: string;
  owner?: string;
  schema_count?: number;
}

export interface SchemaInfo {
  name: string;
  catalog_name: string;
  comment?: string;
  owner?: string;
  table_count?: number;
}

export interface ColumnInfo {
  name: string;
  type_name: string;
  type_text: string;
  position: number;
  nullable: boolean;
  comment?: string;
}

export interface TableInfo {
  name: string;
  catalog_name: string;
  schema_name: string;
  table_type?: string;
  data_source_format?: string;
  columns: ColumnInfo[];
  comment?: string;
  owner?: string;
  storage_location?: string;
  created_at?: string;
  updated_at?: string;
}

export interface ProfileRunSummary {
  run_id: string;
  table_full_name: string;
  status: string;
  started_at: string;
  completed_at?: string;
  row_count: number;
  column_count: number;
  rules_generated: number;
  duration_seconds?: number;
}

export interface ColumnProfile {
  column_name: string;
  type_name?: string;
  count: number;
  count_non_null: number;
  count_null: number;
  null_percentage?: number;
  distinct_count?: number;
  mean?: number;
  stddev?: number;
  min_value?: string;
  max_value?: string;
}

export interface ProfileRunDetail extends ProfileRunSummary {
  column_profiles: ColumnProfile[];
  rules: RuleCandidate[];
  collection_id?: string;
  summary_stats?: string;
}

export interface RuleCandidate {
  rule_id: string;
  collection_id: string;
  table_full_name: string;
  column_name?: string;
  rule_name: string;
  check_type: string;
  expression: string;
  level: string;
  status: string;
  confidence?: number;
}

export interface RuleCollection {
  collection_id: string;
  table_full_name: string;
  created_at: string;
  profile_run_id?: string;
  total_rules: number;
  accepted_rules: number;
  rejected_rules: number;
  pending_rules: number;
}

export interface QualityCheckResult {
  table_full_name: string;
  total_rows: number;
  valid_rows: number;
  error_rows: number;
  warning_rows: number;
  trust_score: number;
  rules_evaluated: number;
  rules_passed: number;
  rules_failed: number;
  checked_at: string;
}

export interface DashboardSummary {
  total_tables_monitored: number;
  global_trust_score: number;
  total_profile_runs: number;
  active_rules: number;
  total_alerts: number;
  tables_at_risk: number;
}

export interface TrendPoint {
  date: string;
  trust_score: number;
  tables_checked: number;
}

export interface AlertInfo {
  alert_id: string;
  table_full_name: string;
  alert_type: string;
  severity: string;
  message: string;
  created_at: string;
  acknowledged: boolean;
  assigned_to?: string;
}

export interface SetupStatus {
  configured: boolean;
  warehouse_id: string;
  dq_catalog: string;
  dq_schema: string;
  databricks_host: string;
  has_credentials: boolean;
}

export interface TestConnectionResult {
  success: boolean;
  user: string;
  warehouse_accessible: boolean;
  available_catalogs: string[];
}

export interface InitializeResult {
  success: boolean;
  catalog_created: string;
  schema_created: string;
  tables_created: string[];
  message: string;
}
