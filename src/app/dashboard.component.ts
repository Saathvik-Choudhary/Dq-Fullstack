import { Component, OnInit } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DashboardService } from './services/dashboard.service';
import { DashboardSummary, TrendPoint } from './models/interfaces';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [MatIconModule, CommonModule, RouterLink],
  template: `
    <div class="p-8 max-w-6xl mx-auto w-full h-full overflow-y-auto">
      <div class="flex items-start justify-between mb-8">
        <div>
          <h1 class="text-3xl font-bold text-slate-900 tracking-tight">Dashboard</h1>
          <p class="text-slate-500 mt-2 text-base">Data quality observability overview</p>
        </div>
        <div class="flex gap-3">
          <button (click)="setTimePeriod(7)"
                  [class]="timePeriod === 7 ? 'px-4 py-2 bg-blue-600 text-white font-medium rounded-full text-sm shadow-sm' : 'px-4 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium rounded-full text-sm'">
            7 Days
          </button>
          <button (click)="setTimePeriod(30)"
                  [class]="timePeriod === 30 ? 'px-4 py-2 bg-blue-600 text-white font-medium rounded-full text-sm shadow-sm' : 'px-4 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium rounded-full text-sm'">
            30 Days
          </button>
          <button (click)="exportDashboard()"
                  class="px-4 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium rounded-full text-sm transition-colors flex items-center gap-2">
            <mat-icon class="text-[16px] w-[16px] h-[16px]">download</mat-icon> Generate Report
          </button>
        </div>
      </div>

      <div *ngIf="loading" class="flex items-center justify-center py-20">
        <div class="text-center">
          <mat-icon class="text-blue-400 text-[48px] w-[48px] h-[48px] animate-spin">sync</mat-icon>
          <p class="text-slate-500 mt-4">Loading dashboard...</p>
        </div>
      </div>

      <div *ngIf="!loading">
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div class="bg-white rounded-2xl p-5 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100">
            <div class="flex justify-between items-start mb-3">
              <div class="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
                <mat-icon>monitoring</mat-icon>
              </div>
              <span class="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tables</span>
            </div>
            <h3 class="text-3xl font-bold text-slate-900">{{ summary.total_tables_monitored }}</h3>
            <p class="text-sm text-slate-500 mt-1">monitored</p>
          </div>

          <div class="bg-white rounded-2xl p-5 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100">
            <div class="flex justify-between items-start mb-3">
              <div class="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600">
                <mat-icon>verified_user</mat-icon>
              </div>
              <span class="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Trust</span>
            </div>
            <h3 class="text-3xl font-bold text-slate-900">{{ summary.global_trust_score }} / 10</h3>
            <div class="w-full bg-slate-100 h-2 rounded-full overflow-hidden mt-2">
              <div class="bg-emerald-500 h-full rounded-full" [style.width.%]="summary.global_trust_score * 10"></div>
            </div>
          </div>

          <div class="bg-white rounded-2xl p-5 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100">
            <div class="flex justify-between items-start mb-3">
              <div class="w-10 h-10 rounded-full bg-purple-50 flex items-center justify-center text-purple-600">
                <mat-icon>rule</mat-icon>
              </div>
              <span class="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Active Rules</span>
            </div>
            <h3 class="text-3xl font-bold text-slate-900">{{ summary.active_rules }}</h3>
            <p class="text-sm text-slate-500 mt-1">{{ summary.total_profile_runs }} profile runs</p>
          </div>

          <div class="bg-white rounded-2xl p-5 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100">
            <div class="flex justify-between items-start mb-3">
              <div class="w-10 h-10 rounded-full flex items-center justify-center"
                   [class]="summary.total_alerts > 0 ? 'bg-red-50 text-red-600' : 'bg-slate-50 text-slate-400'">
                <mat-icon>{{ summary.total_alerts > 0 ? 'warning' : 'check_circle' }}</mat-icon>
              </div>
              <span class="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Alerts</span>
            </div>
            <h3 class="text-3xl font-bold" [class]="summary.total_alerts > 0 ? 'text-red-600' : 'text-slate-900'">{{ summary.total_alerts }}</h3>
            <p class="text-sm text-slate-500 mt-1">{{ summary.tables_at_risk }} at-risk tables</p>
          </div>
        </div>

        <div *ngIf="trends.length > 0" class="bg-white rounded-3xl p-6 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100 mb-8">
          <h3 class="text-lg font-bold text-slate-900 mb-4">Quality Trend</h3>
          <div class="flex items-end gap-2 h-32">
            <div *ngFor="let point of trends" class="flex-1 flex flex-col items-center gap-1">
              <div class="w-full rounded-t-sm transition-all"
                   [class]="point.trust_score >= 8 ? 'bg-emerald-400' : point.trust_score >= 5 ? 'bg-amber-400' : 'bg-red-400'"
                   [style.height.%]="point.trust_score * 10"></div>
              <span class="text-[9px] text-slate-400 truncate max-w-full">{{ point.date | slice:-5 }}</span>
            </div>
          </div>
        </div>

        <div *ngIf="atRiskTables.length > 0"
             class="bg-white rounded-3xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100 overflow-hidden mb-8">
          <div class="p-6 border-b border-slate-100 flex justify-between items-center">
            <h3 class="text-lg font-bold text-slate-900">At-Risk Datasets</h3>
            <a routerLink="/health" class="text-sm font-medium text-blue-600 hover:text-blue-700">View All</a>
          </div>
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-slate-50 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                <th class="p-4 pl-6 font-semibold">Table</th>
                <th class="p-4 font-semibold">Trust Score</th>
                <th class="p-4 font-semibold">Errors</th>
                <th class="p-4 font-semibold">Checked</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 text-sm">
              <tr *ngFor="let t of atRiskTables" class="hover:bg-slate-50 transition-colors">
                <td class="p-4 pl-6 font-medium text-slate-900 font-mono text-xs">{{ t['table_full_name'] }}</td>
                <td class="p-4">
                  <span class="font-bold" [class]="getScoreColor(t['trust_score'])">{{ t['trust_score'] }}</span>
                </td>
                <td class="p-4 text-red-600 font-bold">{{ t['error_rows'] }}</td>
                <td class="p-4 text-slate-500">{{ t['checked_at'] }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div *ngIf="summary.total_tables_monitored === 0" class="text-center py-20 text-slate-400">
          <mat-icon class="text-[48px] w-[48px] h-[48px] mb-4">dashboard</mat-icon>
          <p class="font-medium">No data yet</p>
          <p class="text-sm mt-1">Start by browsing the <a routerLink="/catalog" class="text-blue-600 hover:underline">Catalog</a> and profiling tables</p>
        </div>
      </div>

      <div class="mt-8 pt-6 border-t border-slate-200 flex justify-between items-center text-xs text-slate-500 pb-8">
        <p>&copy; 2026 UnityTrust Data Observability</p>
      </div>
    </div>
  `
})
export class DashboardComponent implements OnInit {
  summary: DashboardSummary = {
    total_tables_monitored: 0, global_trust_score: 0, total_profile_runs: 0,
    active_rules: 0, total_alerts: 0, tables_at_risk: 0,
  };
  trends: TrendPoint[] = [];
  atRiskTables: Record<string, unknown>[] = [];
  timePeriod = 30;
  loading = false;

  constructor(private dashboardService: DashboardService) {}

  ngOnInit() {
    this.loadDashboard();
  }

  setTimePeriod(days: number) {
    this.timePeriod = days;
    this.loadDashboard();
  }

  loadDashboard() {
    this.loading = true;
    this.dashboardService.getSummary().subscribe({
      next: (data) => { this.summary = data; },
      error: () => {},
    });
    this.dashboardService.getTrends(this.timePeriod).subscribe({
      next: (data) => { this.trends = data; },
      error: () => {},
    });
    this.dashboardService.getAtRiskTables().subscribe({
      next: (data) => { this.atRiskTables = data; this.loading = false; },
      error: () => { this.loading = false; },
    });
  }

  getScoreColor(score: unknown): string {
    const s = Number(score) || 0;
    if (s >= 8) return 'text-emerald-600';
    if (s >= 5) return 'text-amber-600';
    return 'text-red-600';
  }

  exportDashboard() {
    const report = {
      summary: this.summary,
      trends: this.trends,
      atRiskTables: this.atRiskTables,
      generatedAt: new Date().toISOString(),
    };
    const json = JSON.stringify(report, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dashboard-report-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
