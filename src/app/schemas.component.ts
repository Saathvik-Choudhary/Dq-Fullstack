import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CatalogService } from './services/catalog.service';
import { SchemaInfo, CatalogInfo } from './models/interfaces';

@Component({
  selector: 'app-schemas',
  standalone: true,
  imports: [MatIconModule, CommonModule, RouterLink, FormsModule],
  template: `
    <div class="p-8 max-w-6xl mx-auto w-full h-full overflow-y-auto">
      <a *ngIf="selectedCatalog" routerLink="/catalog"
         class="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors mb-6">
        <mat-icon class="text-[18px] w-[18px] h-[18px]">arrow_back</mat-icon> Back to Catalogs
      </a>

      <div class="flex items-start justify-between mb-8">
        <div>
          <h1 class="text-3xl font-bold text-slate-900 tracking-tight">Schema Explorer</h1>
          <p class="text-slate-500 mt-2 text-base" *ngIf="selectedCatalog">
            Schemas in <span class="font-semibold text-blue-700">{{ selectedCatalog }}</span>
          </p>
          <p class="text-slate-500 mt-2 text-base" *ngIf="!selectedCatalog">
            Select a catalog to browse schemas
          </p>
        </div>
        <div class="relative" *ngIf="schemas.length">
          <mat-icon class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[18px] w-[18px] h-[18px]">search</mat-icon>
          <input type="text" [(ngModel)]="searchQuery" (ngModelChange)="applyFilter()"
                 placeholder="Search schemas..."
                 class="pl-10 pr-4 py-2 bg-slate-100 border-transparent rounded-full text-sm focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none w-64 transition-all placeholder:text-slate-400">
        </div>
      </div>

      <div *ngIf="!selectedCatalog && !loading" class="mb-8">
        <p class="text-sm text-slate-500 mb-4">Choose a catalog:</p>
        <div *ngIf="loadingCatalogs" class="text-slate-400 text-sm">Loading catalogs...</div>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <button *ngFor="let cat of availableCatalogs"
                  (click)="selectCatalog(cat.name)"
                  class="p-4 bg-white rounded-2xl border border-slate-200 hover:border-blue-300 hover:shadow-md transition-all text-left">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                <mat-icon>dns</mat-icon>
              </div>
              <div>
                <p class="font-bold text-slate-900">{{ cat.name }}</p>
                <p class="text-xs text-slate-500">{{ cat.comment || 'No description' }}</p>
              </div>
            </div>
          </button>
        </div>
      </div>

      <div *ngIf="loading" class="flex items-center justify-center py-20">
        <div class="text-center">
          <mat-icon class="text-blue-400 text-[48px] w-[48px] h-[48px] animate-spin">sync</mat-icon>
          <p class="text-slate-500 mt-4">Loading schemas...</p>
        </div>
      </div>

      <div *ngIf="selectedCatalog && !loading && filteredSchemas.length > 0"
           class="bg-white rounded-3xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100 overflow-hidden mb-8">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-slate-50 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              <th class="p-5 pl-6 font-semibold">Schema Name</th>
              <th class="p-5 font-semibold">Catalog</th>
              <th class="p-5 font-semibold">Owner</th>
              <th class="p-5 font-semibold">Description</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-sm">
            <tr *ngFor="let schema of filteredSchemas"
                class="hover:bg-slate-50 transition-colors cursor-pointer group"
                [routerLink]="['/tables']" [queryParams]="{catalog: selectedCatalog, schema: schema.name}">
              <td class="p-5 pl-6">
                <div class="flex items-center gap-4">
                  <div class="w-10 h-10 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                    <mat-icon>account_tree</mat-icon>
                  </div>
                  <p class="font-bold text-slate-900 text-base group-hover:text-blue-600 transition-colors">{{ schema.name }}</p>
                </div>
              </td>
              <td class="p-5 text-slate-500 font-medium">{{ schema.catalog_name }}</td>
              <td class="p-5 text-slate-500 font-medium">{{ schema.owner || '—' }}</td>
              <td class="p-5 text-slate-500">{{ schema.comment || 'No description' }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div *ngIf="selectedCatalog && !loading && filteredSchemas.length === 0" class="text-center py-20 text-slate-400">
        <mat-icon class="text-[48px] w-[48px] h-[48px] mb-4">search_off</mat-icon>
        <p class="font-medium">No schemas found in {{ selectedCatalog }}</p>
      </div>
    </div>
  `
})
export class SchemasComponent implements OnInit {
  schemas: SchemaInfo[] = [];
  filteredSchemas: SchemaInfo[] = [];
  availableCatalogs: CatalogInfo[] = [];
  selectedCatalog = '';
  searchQuery = '';
  loading = false;
  loadingCatalogs = false;

  constructor(
    private route: ActivatedRoute,
    private catalogService: CatalogService,
  ) {}

  ngOnInit() {
    this.route.queryParams.subscribe((params) => {
      if (params['catalog']) {
        this.selectCatalog(params['catalog']);
      } else {
        this.loadCatalogs();
      }
    });
  }

  loadCatalogs() {
    this.loadingCatalogs = true;
    this.catalogService.getCatalogs().subscribe({
      next: (data) => { this.availableCatalogs = data; this.loadingCatalogs = false; },
      error: () => { this.loadingCatalogs = false; },
    });
  }

  selectCatalog(catalog: string) {
    this.selectedCatalog = catalog;
    this.loading = true;
    this.catalogService.getSchemas(catalog).subscribe({
      next: (data) => {
        this.schemas = data;
        this.filteredSchemas = data;
        this.loading = false;
      },
      error: () => { this.loading = false; },
    });
  }

  applyFilter() {
    const q = this.searchQuery.toLowerCase();
    this.filteredSchemas = this.schemas.filter(
      (s) => s.name.toLowerCase().includes(q)
    );
  }
}
