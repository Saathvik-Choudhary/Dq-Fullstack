import { Component, OnInit } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ProfilingService } from './services/profiling.service';
import { ProfileRunSummary } from './models/interfaces';

@Component({
  selector: 'app-health',
  standalone: true,
  imports: [MatIconModule, CommonModule, RouterLink],
  template: `
    <div class="p-8 max-w-6xl mx-auto w-full h-full overflow-y-auto">
      <div class="flex items-start justify-between mb-8">
        <div>
          <h1 class="text-3xl font-bold text-slate-900 tracking-tight">Profiling History</h1>
          <p class="text-slate-500 mt-2 text-base">Monitor execution reliability and data quality trends</p>
        </div>
        <div class="flex gap-2">
          <button *ngFor="let f of filters" (click)="setFilter(f.value)"
                  [class]="filter === f.value
                    ? 'px-4 py-2 bg-blue-600 text-white font-medium rounded-full text-sm shadow-sm transition-colors'
                    : 'px-4 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium rounded-full text-sm transition-colors'">
            {{ f.label }}
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div class="bg-white rounded-2xl p-5 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100">
          <p class="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Total Runs</p>
          <h3 class="text-2xl font-bold text-slate-900">{{ runs.length }}</h3>
        </div>
        <div class="bg-white rounded-2xl p-5 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100">
          <p class="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Completed</p>
          <h3 class="text-2xl font-bold text-emerald-600">{{ completedCount }}</h3>
        </div>
        <div class="bg-white rounded-2xl p-5 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100">
          <p class="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Failed</p>
          <h3 class="text-2xl font-bold text-red-600">{{ failedCount }}</h3>
        </div>
        <div class="bg-white rounded-2xl p-5 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100">
          <p class="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Avg Duration</p>
          <h3 class="text-2xl font-bold text-slate-900">{{ avgDuration }}</h3>
        </div>
      </div>

      <div *ngIf="loading" class="flex items-center justify-center py-20">
        <div class="text-center">
          <mat-icon class="text-blue-400 text-[48px] w-[48px] h-[48px] animate-spin">sync</mat-icon>
          <p class="text-slate-500 mt-4">Loading profile runs...</p>
        </div>
      </div>

      <div *ngIf="!loading && runs.length > 0"
           class="bg-white rounded-3xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100 overflow-hidden mb-8">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-slate-50 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              <th class="p-5 pl-6 font-semibold">Run ID</th>
              <th class="p-5 font-semibold">Table</th>
              <th class="p-5 font-semibold">Status</th>
              <th class="p-5 font-semibold">Started</th>
              <th class="p-5 font-semibold">Rows</th>
              <th class="p-5 font-semibold">Rules</th>
              <th class="p-5 font-semibold">Duration</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-sm">
            <tr *ngFor="let run of runs"
                [routerLink]="['/health/run', run.run_id]"
                class="hover:bg-slate-50 transition-colors cursor-pointer group">
              <td class="p-5 pl-6 font-mono text-xs text-blue-600 font-bold group-hover:text-blue-800">{{ run.run_id }}</td>
              <td class="p-5 font-medium text-slate-900">{{ run.table_full_name }}</td>
              <td class="p-5">
                <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold"
                      [class]="run.status === 'completed' ? 'bg-emerald-50 text-emerald-700' : run.status === 'failed' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'">
                  <div class="w-1.5 h-1.5 rounded-full"
                       [class]="run.status === 'completed' ? 'bg-emerald-500' : run.status === 'failed' ? 'bg-red-500' : 'bg-amber-500'"></div>
                  {{ run.status }}
                </span>
              </td>
              <td class="p-5 text-slate-500">{{ run.started_at }}</td>
              <td class="p-5 text-slate-900 font-medium">{{ run.row_count | number }}</td>
              <td class="p-5 text-slate-900 font-medium">{{ run.rules_generated }}</td>
              <td class="p-5 text-slate-500">{{ run.duration_seconds ? (run.duration_seconds | number:'1.1-1') + 's' : '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div *ngIf="!loading && runs.length === 0" class="text-center py-20 text-slate-400">
        <mat-icon class="text-[48px] w-[48px] h-[48px] mb-4">history</mat-icon>
        <p class="font-medium">No profile runs found</p>
        <p class="text-sm mt-1">Run a profile from the Catalog to see results here</p>
      </div>

      <div class="mt-8 pt-6 border-t border-slate-200 flex justify-between items-center text-xs text-slate-500 pb-8">
        <p>&copy; 2026 UnityTrust Data Observability</p>
      </div>
    </div>
  `
})
export class HealthComponent implements OnInit {
  runs: ProfileRunSummary[] = [];
  filter = '30d';
  loading = false;
  filters = [
    { label: 'Last 24h', value: '24h' },
    { label: '7 Days', value: '7d' },
    { label: '30 Days', value: '30d' },
  ];

  constructor(private profilingService: ProfilingService) {}

  ngOnInit() {
    this.loadRuns();
  }

  setFilter(value: string) {
    this.filter = value;
    this.loadRuns();
  }

  loadRuns() {
    this.loading = true;
    this.profilingService.getProfileRuns(this.filter).subscribe({
      next: (data) => { this.runs = data; this.loading = false; },
      error: () => { this.runs = []; this.loading = false; },
    });
  }

  get completedCount(): number {
    return this.runs.filter((r) => r.status === 'completed').length;
  }

  get failedCount(): number {
    return this.runs.filter((r) => r.status === 'failed').length;
  }

  get avgDuration(): string {
    const completed = this.runs.filter((r) => r.duration_seconds);
    if (!completed.length) return '—';
    const avg = completed.reduce((sum, r) => sum + (r.duration_seconds || 0), 0) / completed.length;
    return avg.toFixed(1) + 's';
  }
}
