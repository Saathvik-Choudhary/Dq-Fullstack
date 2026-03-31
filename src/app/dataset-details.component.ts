import { Component, OnInit } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CatalogService } from './services/catalog.service';
import { ProfilingService } from './services/profiling.service';
import { TableInfo, ColumnInfo } from './models/interfaces';

@Component({
  selector: 'app-dataset-details',
  standalone: true,
  imports: [MatIconModule, CommonModule, RouterLink],
  template: `
    <div class="p-8 max-w-6xl mx-auto w-full h-full overflow-y-auto">
      <a routerLink="/catalog" class="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors mb-6">
        <mat-icon class="text-[18px] w-[18px] h-[18px]">arrow_back</mat-icon> Back to Catalog
      </a>

      <div *ngIf="loading" class="flex items-center justify-center py-20">
        <div class="text-center">
          <mat-icon class="text-blue-400 text-[48px] w-[48px] h-[48px] animate-spin">sync</mat-icon>
          <p class="text-slate-500 mt-4">Loading table details...</p>
        </div>
      </div>

      <div *ngIf="!loading && table">
        <div class="flex items-start justify-between mb-8">
          <div class="flex items-center gap-4">
            <div class="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <mat-icon class="text-[32px] w-[32px] h-[32px]">table_chart</mat-icon>
            </div>
            <div>
              <h1 class="text-3xl font-bold text-slate-900 tracking-tight">{{ table.name }}</h1>
              <div class="flex items-center gap-3 mt-2">
                <span *ngIf="table.data_source_format" class="px-2.5 py-1 bg-blue-50 text-blue-700 rounded text-xs font-bold uppercase tracking-wider">{{ table.data_source_format }}</span>
                <span *ngIf="table.table_type" class="px-2.5 py-1 bg-slate-100 text-slate-600 rounded text-xs font-bold uppercase tracking-wider">{{ table.table_type }}</span>
                <span class="text-sm text-slate-500 font-medium">{{ table.catalog_name }}.{{ table.schema_name }}.{{ table.name }}</span>
              </div>
            </div>
          </div>
          <div class="flex gap-3">
            <button (click)="runProfile()" [disabled]="profiling"
                    class="px-5 py-2.5 bg-white border border-slate-200 text-slate-700 font-medium rounded-full text-sm transition-colors flex items-center gap-2 shadow-sm hover:bg-slate-50 disabled:opacity-50">
              <mat-icon class="text-[18px] w-[18px] h-[18px]">{{ profiling ? 'sync' : 'play_arrow' }}</mat-icon>
              {{ profiling ? 'Profiling...' : 'Run Profile' }}
            </button>
            <button [routerLink]="['/rules']"
                    class="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-full text-sm transition-colors flex items-center gap-2 shadow-sm">
              <mat-icon class="text-[18px] w-[18px] h-[18px]">edit</mat-icon> View Rules
            </button>
          </div>
        </div>

        <div *ngIf="profileMessage" class="mb-6 p-4 rounded-xl text-sm font-medium"
             [class]="profileError ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'">
          {{ profileMessage }}
        </div>

        <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div class="bg-white rounded-2xl p-5 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100">
            <p class="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Columns</p>
            <h3 class="text-2xl font-bold text-slate-900">{{ table.columns.length }}</h3>
          </div>
          <div class="bg-white rounded-2xl p-5 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100">
            <p class="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Format</p>
            <h3 class="text-2xl font-bold text-slate-900">{{ table.data_source_format || 'Delta' }}</h3>
          </div>
          <div class="bg-white rounded-2xl p-5 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100">
            <p class="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Owner</p>
            <h3 class="text-lg font-bold text-slate-900 truncate">{{ table.owner || '—' }}</h3>
          </div>
          <div class="bg-white rounded-2xl p-5 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100">
            <p class="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Updated</p>
            <h3 class="text-lg font-bold text-slate-900">{{ table.updated_at || '—' }}</h3>
          </div>
        </div>

        <div class="flex gap-6 border-b border-slate-200 mb-8">
          <button *ngFor="let t of tabs" (click)="activeTab = t"
                  [class]="activeTab === t ? 'pb-4 text-sm font-bold text-blue-600 border-b-2 border-blue-600' : 'pb-4 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors'">
            {{ t }}
          </button>
        </div>

        <div *ngIf="activeTab === 'Schema'" class="bg-white rounded-3xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100 overflow-hidden mb-8">
          <div class="p-6 border-b border-slate-100">
            <h3 class="text-lg font-bold text-slate-900">Column Schema</h3>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-slate-50 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  <th class="p-4 pl-6 font-semibold">#</th>
                  <th class="p-4 font-semibold">Column</th>
                  <th class="p-4 font-semibold">Type</th>
                  <th class="p-4 font-semibold">Nullable</th>
                  <th class="p-4 font-semibold">Comment</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 text-sm">
                <tr *ngFor="let col of table.columns" class="hover:bg-slate-50 transition-colors">
                  <td class="p-4 pl-6 text-slate-400">{{ col.position }}</td>
                  <td class="p-4 font-medium text-slate-900">{{ col.name }}</td>
                  <td class="p-4 text-slate-500 font-mono text-xs">{{ col.type_text || col.type_name }}</td>
                  <td class="p-4">
                    <span [class]="col.nullable ? 'text-amber-600' : 'text-emerald-600'" class="text-xs font-bold">{{ col.nullable ? 'YES' : 'NO' }}</span>
                  </td>
                  <td class="p-4 text-slate-500 text-xs">{{ col.comment || '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div *ngIf="activeTab === 'Metadata'" class="bg-white rounded-3xl p-6 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100 mb-8">
          <h3 class="text-lg font-bold text-slate-900 mb-4">Metadata</h3>
          <div class="space-y-4 text-sm">
            <div>
              <p class="text-slate-500 font-medium mb-1">Owner</p>
              <p class="font-medium text-slate-900">{{ table.owner || '—' }}</p>
            </div>
            <div>
              <p class="text-slate-500 font-medium mb-1">Storage Location</p>
              <p class="font-mono text-xs text-slate-900 break-all">{{ table.storage_location || '—' }}</p>
            </div>
            <div>
              <p class="text-slate-500 font-medium mb-1">Format</p>
              <p class="font-medium text-slate-900">{{ table.data_source_format || 'Delta Lake' }}</p>
            </div>
            <div>
              <p class="text-slate-500 font-medium mb-1">Description</p>
              <p class="text-slate-900">{{ table.comment || 'No description provided' }}</p>
            </div>
          </div>
        </div>

        <div *ngIf="activeTab === 'Overview'" class="text-center py-12 text-slate-400">
          <mat-icon class="text-[48px] w-[48px] h-[48px] mb-4">analytics</mat-icon>
          <p class="font-medium">Run a profile to see quality metrics</p>
          <p class="text-sm mt-1">Click "Run Profile" to analyze this table with DQX</p>
        </div>
      </div>
    </div>
  `
})
export class DatasetDetailsComponent implements OnInit {
  table: TableInfo | null = null;
  loading = false;
  profiling = false;
  profileMessage = '';
  profileError = false;
  activeTab = 'Schema';
  tabs = ['Overview', 'Schema', 'Metadata'];

  private catalog = '';
  private schema = '';
  private tableName = '';

  constructor(
    private route: ActivatedRoute,
    private catalogService: CatalogService,
    private profilingService: ProfilingService,
  ) {}

  ngOnInit() {
    this.route.params.subscribe((params) => {
      const datasetName = params['datasetName'] || '';
      const parts = datasetName.split('.');
      if (parts.length === 3) {
        [this.catalog, this.schema, this.tableName] = parts;
        this.loadTable();
      }
    });
  }

  loadTable() {
    this.loading = true;
    this.catalogService.getTableDetails(this.catalog, this.schema, this.tableName).subscribe({
      next: (data) => { this.table = data; this.loading = false; },
      error: () => { this.loading = false; },
    });
  }

  runProfile() {
    if (!this.table) return;
    this.profiling = true;
    this.profileMessage = '';
    const fullName = `${this.table.catalog_name}.${this.table.schema_name}.${this.table.name}`;
    this.profilingService.runProfile(fullName).subscribe({
      next: (result) => {
        this.profiling = false;
        this.profileError = false;
        this.profileMessage = `Profile completed: ${result.rules_generated} rules generated, ${result.column_count} columns analyzed in ${result.duration_seconds?.toFixed(1)}s`;
      },
      error: (err) => {
        this.profiling = false;
        this.profileError = true;
        this.profileMessage = `Profiling failed: ${err.message}`;
      },
    });
  }
}
