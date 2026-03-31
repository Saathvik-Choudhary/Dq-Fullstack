import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CatalogService } from './services/catalog.service';
import { TableInfo } from './models/interfaces';

@Component({
  selector: 'app-tables',
  standalone: true,
  imports: [MatIconModule, CommonModule, RouterLink, FormsModule],
  template: `
    <div class="p-8 max-w-6xl mx-auto w-full h-full overflow-y-auto">
      <a *ngIf="selectedSchema" [routerLink]="['/schemas']" [queryParams]="{catalog: selectedCatalog}"
         class="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors mb-6">
        <mat-icon class="text-[18px] w-[18px] h-[18px]">arrow_back</mat-icon> Back to Schemas
      </a>

      <div class="flex items-start justify-between mb-8">
        <div>
          <h1 class="text-3xl font-bold text-slate-900 tracking-tight">Table Explorer</h1>
          <p class="text-slate-500 mt-2 text-base" *ngIf="selectedSchema">
            Tables in <span class="font-semibold text-blue-700">{{ selectedCatalog }}.{{ selectedSchema }}</span>
          </p>
          <p class="text-slate-500 mt-2 text-base" *ngIf="!selectedSchema">
            Select a catalog and schema to browse tables
          </p>
        </div>
        <div class="relative" *ngIf="tables.length">
          <mat-icon class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[18px] w-[18px] h-[18px]">search</mat-icon>
          <input type="text" [(ngModel)]="searchQuery" (ngModelChange)="applyFilter()"
                 placeholder="Search tables..."
                 class="pl-10 pr-4 py-2 bg-slate-100 border-transparent rounded-full text-sm focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none w-64 transition-all placeholder:text-slate-400">
        </div>
      </div>

      <div *ngIf="loading" class="flex items-center justify-center py-20">
        <div class="text-center">
          <mat-icon class="text-blue-400 text-[48px] w-[48px] h-[48px] animate-spin">sync</mat-icon>
          <p class="text-slate-500 mt-4">Loading tables...</p>
        </div>
      </div>

      <div *ngIf="!loading && !selectedSchema" class="text-center py-20 text-slate-400">
        <mat-icon class="text-[48px] w-[48px] h-[48px] mb-4">table_chart</mat-icon>
        <p class="font-medium">Navigate via Catalogs &rarr; Schemas &rarr; Tables</p>
        <a routerLink="/catalog" class="text-blue-600 text-sm font-medium mt-2 inline-block hover:underline">Start from Catalogs</a>
      </div>

      <div *ngIf="!loading && selectedSchema && filteredTables.length > 0"
           class="bg-white rounded-3xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100 overflow-hidden mb-8">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-slate-50 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              <th class="p-5 pl-6 font-semibold">Table Name</th>
              <th class="p-5 font-semibold">Type</th>
              <th class="p-5 font-semibold">Format</th>
              <th class="p-5 font-semibold">Owner</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-sm">
            <tr *ngFor="let table of filteredTables"
                class="hover:bg-slate-50 transition-colors cursor-pointer group"
                [routerLink]="['/catalog/dataset', selectedCatalog + '.' + selectedSchema + '.' + table.name]">
              <td class="p-5 pl-6">
                <div class="flex items-center gap-4">
                  <div class="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <mat-icon>table_chart</mat-icon>
                  </div>
                  <div>
                    <p class="font-bold text-slate-900 text-base group-hover:text-blue-600 transition-colors">{{ table.name }}</p>
                    <p class="text-xs text-slate-400 mt-0.5">{{ table.comment || '' }}</p>
                  </div>
                </div>
              </td>
              <td class="p-5">
                <span class="px-2.5 py-1 bg-slate-100 text-slate-600 rounded text-[10px] font-bold uppercase tracking-wider">
                  {{ table.table_type || 'TABLE' }}
                </span>
              </td>
              <td class="p-5">
                <span class="px-2.5 py-1 bg-blue-50 text-blue-700 rounded text-[10px] font-bold uppercase tracking-wider">
                  {{ table.data_source_format || 'DELTA' }}
                </span>
              </td>
              <td class="p-5 text-slate-500 font-medium">{{ table.owner || '—' }}</td>
            </tr>
          </tbody>
        </table>
        <div class="p-4 border-t border-slate-100 text-sm text-slate-500">
          Showing {{ filteredTables.length }} table(s)
        </div>
      </div>

      <div *ngIf="!loading && selectedSchema && filteredTables.length === 0" class="text-center py-20 text-slate-400">
        <mat-icon class="text-[48px] w-[48px] h-[48px] mb-4">search_off</mat-icon>
        <p class="font-medium">No tables found in {{ selectedCatalog }}.{{ selectedSchema }}</p>
      </div>
    </div>
  `
})
export class TablesComponent implements OnInit {
  tables: TableInfo[] = [];
  filteredTables: TableInfo[] = [];
  selectedCatalog = '';
  selectedSchema = '';
  searchQuery = '';
  loading = false;

  constructor(
    private route: ActivatedRoute,
    private catalogService: CatalogService,
  ) {}

  ngOnInit() {
    this.route.queryParams.subscribe((params) => {
      if (params['catalog'] && params['schema']) {
        this.selectedCatalog = params['catalog'];
        this.selectedSchema = params['schema'];
        this.loadTables();
      }
    });
  }

  loadTables() {
    this.loading = true;
    this.catalogService.getTables(this.selectedCatalog, this.selectedSchema).subscribe({
      next: (data) => {
        this.tables = data;
        this.filteredTables = data;
        this.loading = false;
      },
      error: () => { this.loading = false; },
    });
  }

  applyFilter() {
    const q = this.searchQuery.toLowerCase();
    this.filteredTables = this.tables.filter(
      (t) => t.name.toLowerCase().includes(q)
    );
  }
}
