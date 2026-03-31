import { Component, OnInit } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { CommonModule } from '@angular/common';
import { AlertsService } from './services/alerts.service';
import { AlertInfo } from './models/interfaces';

@Component({
  selector: 'app-alerts',
  standalone: true,
  imports: [MatIconModule, CommonModule],
  template: `
    <div class="p-8 max-w-6xl mx-auto w-full h-full overflow-y-auto">
      <div class="flex items-start justify-between mb-8">
        <div>
          <h1 class="text-3xl font-bold text-slate-900 tracking-tight">Alerts & Anomalies</h1>
          <p class="text-slate-500 mt-2 text-base">Monitor quality incidents across your data estate</p>
        </div>
        <div class="flex gap-2">
          <button (click)="setFilter('all')"
                  [class]="filter === 'all' ? 'px-4 py-2 bg-blue-600 text-white font-medium rounded-full text-sm shadow-sm' : 'px-4 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium rounded-full text-sm'">
            All
          </button>
          <button (click)="setFilter('active')"
                  [class]="filter === 'active' ? 'px-4 py-2 bg-red-600 text-white font-medium rounded-full text-sm shadow-sm' : 'px-4 py-2 bg-red-50 text-red-700 hover:bg-red-100 font-medium rounded-full text-sm'">
            Active ({{ activeCount }})
          </button>
          <button (click)="setFilter('acknowledged')"
                  [class]="filter === 'acknowledged' ? 'px-4 py-2 bg-emerald-600 text-white font-medium rounded-full text-sm shadow-sm' : 'px-4 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium rounded-full text-sm'">
            Acknowledged
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div class="bg-white rounded-2xl p-5 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100">
          <p class="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Total Alerts</p>
          <h3 class="text-2xl font-bold text-slate-900">{{ alerts.length }}</h3>
        </div>
        <div class="bg-white rounded-2xl p-5 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100">
          <p class="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Critical</p>
          <h3 class="text-2xl font-bold text-red-600">{{ criticalCount }}</h3>
        </div>
        <div class="bg-white rounded-2xl p-5 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100">
          <p class="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Acknowledged</p>
          <h3 class="text-2xl font-bold text-emerald-600">{{ acknowledgedCount }}</h3>
        </div>
      </div>

      <div *ngIf="loading" class="flex items-center justify-center py-20">
        <div class="text-center">
          <mat-icon class="text-blue-400 text-[48px] w-[48px] h-[48px] animate-spin">sync</mat-icon>
          <p class="text-slate-500 mt-4">Loading alerts...</p>
        </div>
      </div>

      <div *ngIf="!loading" class="space-y-4">
        <div *ngFor="let alert of filteredAlerts"
             class="bg-white rounded-2xl p-5 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border transition-colors"
             [class]="alert.severity === 'critical' ? 'border-red-200' : 'border-slate-100'">
          <div class="flex items-start justify-between">
            <div class="flex items-start gap-4">
              <div class="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                   [class]="alert.severity === 'critical' ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-600'">
                <mat-icon>{{ alert.severity === 'critical' ? 'error' : 'warning' }}</mat-icon>
              </div>
              <div>
                <div class="flex items-center gap-2">
                  <p class="font-bold text-slate-900">{{ alert.message }}</p>
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider"
                        [class]="alert.severity === 'critical' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'">
                    {{ alert.severity }}
                  </span>
                </div>
                <p class="text-sm text-slate-500 mt-1 font-mono text-xs">{{ alert.table_full_name }}</p>
                <div class="flex items-center gap-4 mt-2 text-xs text-slate-400">
                  <span>{{ alert.alert_type }}</span>
                  <span>{{ alert.created_at }}</span>
                  <span *ngIf="alert.assigned_to" class="text-blue-600">Assigned: {{ alert.assigned_to }}</span>
                </div>
              </div>
            </div>
            <div class="flex gap-2 ml-4">
              <button *ngIf="!alert.acknowledged" (click)="acknowledgeAlert(alert)"
                      class="px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-full text-xs font-bold hover:bg-emerald-100 transition-colors">
                Acknowledge
              </button>
              <button *ngIf="!alert.assigned_to" (click)="assignAlert(alert)"
                      class="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-full text-xs font-bold hover:bg-blue-100 transition-colors">
                Assign
              </button>
              <span *ngIf="alert.acknowledged"
                    class="px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-full text-xs font-bold">
                Acknowledged
              </span>
            </div>
          </div>
        </div>
      </div>

      <div *ngIf="!loading && filteredAlerts.length === 0" class="text-center py-20 text-slate-400">
        <mat-icon class="text-[48px] w-[48px] h-[48px] mb-4">{{ filter === 'all' ? 'notifications_off' : 'check_circle' }}</mat-icon>
        <p class="font-medium">{{ filter === 'all' ? 'No alerts' : 'No ' + filter + ' alerts' }}</p>
        <p class="text-sm mt-1">Alerts are generated when quality checks detect issues</p>
      </div>

      <div class="mt-8 pt-6 border-t border-slate-200 flex justify-between items-center text-xs text-slate-500 pb-8">
        <p>&copy; 2026 UnityTrust Data Observability</p>
      </div>
    </div>
  `
})
export class AlertsComponent implements OnInit {
  alerts: AlertInfo[] = [];
  filteredAlerts: AlertInfo[] = [];
  filter = 'all';
  loading = false;

  constructor(private alertsService: AlertsService) {}

  ngOnInit() {
    this.loadAlerts();
  }

  setFilter(value: string) {
    this.filter = value;
    this.applyFilter();
  }

  loadAlerts() {
    this.loading = true;
    this.alertsService.getAlerts().subscribe({
      next: (data) => {
        this.alerts = data;
        this.applyFilter();
        this.loading = false;
      },
      error: () => { this.alerts = []; this.filteredAlerts = []; this.loading = false; },
    });
  }

  applyFilter() {
    if (this.filter === 'active') {
      this.filteredAlerts = this.alerts.filter((a) => !a.acknowledged);
    } else if (this.filter === 'acknowledged') {
      this.filteredAlerts = this.alerts.filter((a) => a.acknowledged);
    } else {
      this.filteredAlerts = [...this.alerts];
    }
  }

  acknowledgeAlert(alert: AlertInfo) {
    this.alertsService.acknowledgeAlert(alert.alert_id).subscribe({
      next: () => {
        alert.acknowledged = true;
        this.applyFilter();
      },
    });
  }

  assignAlert(alert: AlertInfo) {
    const assignee = 'Current User';
    this.alertsService.assignAlert(alert.alert_id, assignee).subscribe({
      next: () => {
        alert.assigned_to = assignee;
      },
    });
  }

  get activeCount(): number { return this.alerts.filter((a) => !a.acknowledged).length; }
  get criticalCount(): number { return this.alerts.filter((a) => a.severity === 'critical').length; }
  get acknowledgedCount(): number { return this.alerts.filter((a) => a.acknowledged).length; }
}
