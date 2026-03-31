import { Component, OnInit } from '@angular/core';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SetupService } from './services/setup.service';
import { TestConnectionResult, InitializeResult } from './models/interfaces';

interface TableColumnDef {
  name: string;
  type: string;
}

interface MetadataTableDef {
  name: string;
  desc: string;
  columns: TableColumnDef[];
}

@Component({
  selector: 'app-setup',
  standalone: true,
  imports: [MatIconModule, CommonModule, FormsModule, RouterLink],
  templateUrl: './setup.component.html',
})
export class SetupComponent implements OnInit {
  step = 0;
  steps = ['Connection', 'Metadata', 'Initialize'];

  warehouseId = '';
  dqCatalog = 'dq_app';
  dqSchema = 'metadata';

  testing = false;
  connResult: TestConnectionResult | null = null;
  connError = '';

  initializing = false;
  initResult: InitializeResult | null = null;
  initError = '';

  expandedTable: number | null = null;
  reconfiguring = false;

  tableList: MetadataTableDef[] = [
    { name: 'profile_runs', desc: 'Profiling execution history', columns: [
      { name: 'run_id', type: 'STRING' }, { name: 'table_full_name', type: 'STRING' },
      { name: 'status', type: 'STRING' }, { name: 'started_at', type: 'TIMESTAMP' },
      { name: 'completed_at', type: 'TIMESTAMP' }, { name: 'row_count', type: 'BIGINT' },
      { name: 'column_count', type: 'INT' }, { name: 'rules_generated', type: 'INT' },
      { name: 'duration_seconds', type: 'DOUBLE' },
      { name: 'summary_stats', type: 'STRING (JSON)' },
      { name: 'column_profiles', type: 'STRING (JSON)' },
    ]},
    { name: 'quality_rules', desc: 'DQ rule definitions and statuses (pending/accepted/rejected)', columns: [
      { name: 'rule_id', type: 'STRING' }, { name: 'collection_id', type: 'STRING' },
      { name: 'table_full_name', type: 'STRING' }, { name: 'column_name', type: 'STRING' },
      { name: 'rule_name', type: 'STRING' }, { name: 'check_type', type: 'STRING' },
      { name: 'expression', type: 'STRING' }, { name: 'level', type: 'STRING' },
      { name: 'status', type: 'STRING' }, { name: 'confidence', type: 'DOUBLE' },
      { name: 'created_at', type: 'TIMESTAMP' },
    ]},
    { name: 'dq_metrics', desc: 'Quality check execution results and trust scores', columns: [
      { name: 'metric_id', type: 'STRING' }, { name: 'table_full_name', type: 'STRING' },
      { name: 'collection_id', type: 'STRING' }, { name: 'total_rows', type: 'BIGINT' },
      { name: 'valid_rows', type: 'BIGINT' }, { name: 'error_rows', type: 'BIGINT' },
      { name: 'warning_rows', type: 'BIGINT' }, { name: 'trust_score', type: 'DOUBLE' },
      { name: 'rules_evaluated', type: 'INT' }, { name: 'rules_passed', type: 'INT' },
      { name: 'rules_failed', type: 'INT' }, { name: 'checked_at', type: 'TIMESTAMP' },
    ]},
    { name: 'alerts', desc: 'Quality incident tracking and assignment', columns: [
      { name: 'alert_id', type: 'STRING' }, { name: 'table_full_name', type: 'STRING' },
      { name: 'alert_type', type: 'STRING' }, { name: 'severity', type: 'STRING' },
      { name: 'message', type: 'STRING' }, { name: 'created_at', type: 'TIMESTAMP' },
      { name: 'acknowledged', type: 'BOOLEAN' }, { name: 'assigned_to', type: 'STRING' },
    ]},
  ];

  constructor(
    private setupService: SetupService,
    private router: Router,
    private route: ActivatedRoute,
  ) {}

  ngOnInit() {
    this.setupService.getStatus().subscribe({
      next: (status) => {
        if (status.warehouse_id) this.warehouseId = status.warehouse_id;
        if (status.dq_catalog) this.dqCatalog = status.dq_catalog;
        if (status.dq_schema) this.dqSchema = status.dq_schema;
        if (status.configured) this.reconfiguring = true;
      },
    });
  }

  testConn() {
    this.testing = true;
    this.connResult = null;
    this.connError = '';
    this.setupService.testConnection(this.warehouseId.trim()).subscribe({
      next: (result) => { this.connResult = result; this.testing = false; },
      error: (err) => { this.connError = err.message; this.testing = false; },
    });
  }

  initialize() {
    this.initializing = true;
    this.initError = '';
    this.setupService
      .initialize(this.warehouseId.trim(), this.dqCatalog.trim(), this.dqSchema.trim())
      .subscribe({
        next: (result) => { this.initResult = result; this.initializing = false; this.step = 3; },
        error: (err) => { this.initError = err.message; this.initializing = false; },
      });
  }

  toggleSchema(index: number) {
    this.expandedTable = this.expandedTable === index ? null : index;
  }

  goToDashboard() {
    this.router.navigate(['/dashboard']);
  }
}
