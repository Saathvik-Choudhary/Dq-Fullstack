import { Component, OnInit } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ProfilingService } from './services/profiling.service';
import { ProfileRunDetail } from './models/interfaces';

@Component({
  selector: 'app-profile-run-details',
  standalone: true,
  imports: [MatIconModule, CommonModule, RouterLink],
  template: `
    <div class="p-8 max-w-6xl mx-auto w-full h-full overflow-y-auto">
      <a routerLink="/health" class="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors mb-6">
        <mat-icon class="text-[18px] w-[18px] h-[18px]">arrow_back</mat-icon> Back to Profiling History
      </a>

      <div *ngIf="loading" class="flex items-center justify-center py-20">
        <div class="text-center">
          <mat-icon class="text-blue-400 text-[48px] w-[48px] h-[48px] animate-spin">sync</mat-icon>
          <p class="text-slate-500 mt-4">Loading run details...</p>
        </div>
      </div>

      <div *ngIf="!loading && run">
        <div class="flex items-start justify-between mb-8">
          <div>
            <h1 class="text-3xl font-bold text-slate-900 tracking-tight">Run #{{ run.run_id }}</h1>
            <p class="text-slate-500 mt-2">{{ run.table_full_name }}</p>
          </div>
          <div class="flex gap-3">
            <button (click)="rerun()" [disabled]="rerunning"
                    class="px-5 py-2.5 bg-white border border-slate-200 text-slate-700 font-medium rounded-full text-sm transition-colors flex items-center gap-2 shadow-sm hover:bg-slate-50 disabled:opacity-50">
              <mat-icon class="text-[18px] w-[18px] h-[18px]">{{ rerunning ? 'sync' : 'replay' }}</mat-icon>
              {{ rerunning ? 'Running...' : 'Rerun' }}
            </button>
            <button (click)="exportReport()"
                    class="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-full text-sm transition-colors flex items-center gap-2 shadow-sm">
              <mat-icon class="text-[18px] w-[18px] h-[18px]">download</mat-icon> Export Report
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
          <div class="bg-white rounded-2xl p-5 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100">
            <p class="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Status</p>
            <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold"
                  [class]="run.status === 'completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'">
              {{ run.status }}
            </span>
          </div>
          <div class="bg-white rounded-2xl p-5 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100">
            <p class="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Rows Profiled</p>
            <h3 class="text-2xl font-bold text-slate-900">{{ run.row_count | number }}</h3>
          </div>
          <div class="bg-white rounded-2xl p-5 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100">
            <p class="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Columns</p>
            <h3 class="text-2xl font-bold text-slate-900">{{ run.column_count }}</h3>
          </div>
          <div class="bg-white rounded-2xl p-5 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100">
            <p class="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Rules Generated</p>
            <h3 class="text-2xl font-bold text-blue-600">{{ run.rules_generated }}</h3>
          </div>
          <div class="bg-white rounded-2xl p-5 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100">
            <p class="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Duration</p>
            <h3 class="text-2xl font-bold text-slate-900">{{ run.duration_seconds ? (run.duration_seconds | number:'1.1-1') + 's' : '—' }}</h3>
          </div>
        </div>

        <div *ngIf="run.column_profiles && run.column_profiles.length"
             class="bg-white rounded-3xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100 overflow-hidden mb-8">
          <div class="p-6 border-b border-slate-100">
            <h3 class="text-lg font-bold text-slate-900">Column Profiles</h3>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-slate-50 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  <th class="p-4 pl-6 font-semibold">Column</th>
                  <th class="p-4 font-semibold">Non-Null</th>
                  <th class="p-4 font-semibold">Null</th>
                  <th class="p-4 font-semibold">Distinct</th>
                  <th class="p-4 font-semibold">Min</th>
                  <th class="p-4 font-semibold">Max</th>
                  <th class="p-4 font-semibold">Mean</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 text-sm">
                <tr *ngFor="let col of run.column_profiles" class="hover:bg-slate-50 transition-colors">
                  <td class="p-4 pl-6 font-medium text-slate-900">{{ col.column_name }}</td>
                  <td class="p-4 text-slate-900">{{ col.count_non_null | number }}</td>
                  <td class="p-4" [class]="col.count_null > 0 ? 'text-red-600 font-bold' : 'text-slate-500'">{{ col.count_null | number }}</td>
                  <td class="p-4 text-slate-500">{{ col.distinct_count ?? '—' }}</td>
                  <td class="p-4 text-slate-500 font-mono text-xs">{{ col.min_value ?? '—' }}</td>
                  <td class="p-4 text-slate-500 font-mono text-xs">{{ col.max_value ?? '—' }}</td>
                  <td class="p-4 text-slate-500">{{ col.mean != null ? (col.mean | number:'1.2-2') : '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div *ngIf="run.rules && run.rules.length"
             class="bg-white rounded-3xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100 overflow-hidden mb-8">
          <div class="p-6 border-b border-slate-100 flex justify-between items-center">
            <h3 class="text-lg font-bold text-slate-900">Generated Rules</h3>
            <a *ngIf="run.collection_id" [routerLink]="['/rules/collection', run.collection_id]"
               class="text-sm font-medium text-blue-600 hover:text-blue-700">View Collection</a>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-slate-50 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  <th class="p-4 pl-6 font-semibold">Rule</th>
                  <th class="p-4 font-semibold">Column</th>
                  <th class="p-4 font-semibold">Expression</th>
                  <th class="p-4 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 text-sm">
                <tr *ngFor="let rule of run.rules" class="hover:bg-slate-50 transition-colors">
                  <td class="p-4 pl-6 font-medium text-slate-900">{{ rule.rule_name }}</td>
                  <td class="p-4 text-slate-500">{{ rule.column_name || '—' }}</td>
                  <td class="p-4 text-slate-500 font-mono text-xs">{{ rule.expression || '—' }}</td>
                  <td class="p-4">
                    <span class="px-2.5 py-1 rounded-full text-xs font-bold"
                          [class]="(rule.status || 'pending') === 'accepted' ? 'bg-emerald-50 text-emerald-700' : (rule.status || 'pending') === 'rejected' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'">
                      {{ rule.status || 'pending' }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="bg-white rounded-3xl p-6 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100 mb-8">
          <h3 class="text-lg font-bold text-slate-900 mb-4">Execution Details</h3>
          <div class="grid grid-cols-2 gap-4 text-sm">
            <div><p class="text-slate-500 font-medium">Started</p><p class="font-medium text-slate-900">{{ run.started_at }}</p></div>
            <div><p class="text-slate-500 font-medium">Completed</p><p class="font-medium text-slate-900">{{ run.completed_at || '—' }}</p></div>
            <div><p class="text-slate-500 font-medium">Engine</p><p class="font-medium text-slate-900">DQX Profiler</p></div>
            <div><p class="text-slate-500 font-medium">Table</p><p class="font-medium text-slate-900 font-mono text-xs">{{ run.table_full_name }}</p></div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class ProfileRunDetailsComponent implements OnInit {
  run: ProfileRunDetail | null = null;
  loading = false;
  rerunning = false;

  constructor(
    private route: ActivatedRoute,
    private profilingService: ProfilingService,
  ) {}

  ngOnInit() {
    this.route.params.subscribe((params) => {
      if (params['runId']) {
        this.loadRun(params['runId']);
      }
    });
  }

  loadRun(runId: string) {
    this.loading = true;
    this.profilingService.getProfileRun(runId).subscribe({
      next: (data) => { this.run = data; this.loading = false; },
      error: () => { this.loading = false; },
    });
  }

  rerun() {
    if (!this.run) return;
    this.rerunning = true;
    this.profilingService.rerunProfile(this.run.run_id).subscribe({
      next: (data) => { this.run = data; this.rerunning = false; },
      error: () => { this.rerunning = false; },
    });
  }

  exportReport() {
    if (!this.run) return;
    const json = JSON.stringify(this.run, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `profile-run-${this.run.run_id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
