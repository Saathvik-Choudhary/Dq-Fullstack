import { Component, OnInit } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CatalogService } from './services/catalog.service';
import { CatalogInfo } from './models/interfaces';

@Component({
  selector: 'app-catalog',
  standalone: true,
  imports: [MatIconModule, CommonModule, RouterLink, FormsModule],
  template: `
    <div class="p-8 max-w-6xl mx-auto w-full h-full overflow-y-auto">
      <div class="flex items-start justify-between mb-8">
        <div>
          <h1 class="text-3xl font-bold text-slate-900 tracking-tight">Catalog Explorer</h1>
          <p class="text-slate-500 mt-2 text-base">
            Browsing {{ filteredCatalogs.length }} catalog(s) from Unity Catalog
          </p>
        </div>
        <div class="relative">
          <mat-icon class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[18px] w-[18px] h-[18px]">search</mat-icon>
          <input type="text" [(ngModel)]="searchQuery" (ngModelChange)="applyFilter()"
                 placeholder="Search catalogs..."
                 class="pl-10 pr-4 py-2 bg-slate-100 border-transparent rounded-full text-sm focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none w-64 transition-all placeholder:text-slate-400">
        </div>
      </div>

      <div *ngIf="loading" class="flex items-center justify-center py-20">
        <div class="text-center">
          <mat-icon class="text-blue-400 text-[48px] w-[48px] h-[48px] animate-spin">sync</mat-icon>
          <p class="text-slate-500 mt-4">Connecting to Unity Catalog...</p>
        </div>
      </div>

      <div *ngIf="error" class="bg-red-50 border border-red-200 rounded-2xl p-6 mb-8">
        <div class="flex items-center gap-3">
          <mat-icon class="text-red-500">error</mat-icon>
          <div>
            <p class="font-bold text-red-800">Connection Error</p>
            <p class="text-sm text-red-600 mt-1">{{ error }}</p>
          </div>
        </div>
      </div>

      <div *ngIf="!loading && !error" class="bg-white rounded-3xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100 overflow-hidden mb-8">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-slate-50 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              <th class="p-5 pl-6 font-semibold">Catalog Name</th>
              <th class="p-5 font-semibold">Owner</th>
              <th class="p-5 font-semibold">Description</th>
              <th class="p-5 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-sm">
            <tr *ngFor="let catalog of filteredCatalogs"
                class="hover:bg-slate-50 transition-colors cursor-pointer group"
                [routerLink]="['/schemas']" [queryParams]="{catalog: catalog.name}">
              <td class="p-5 pl-6">
                <div class="flex items-center gap-4">
                  <div class="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <mat-icon>dns</mat-icon>
                  </div>
                  <p class="font-bold text-slate-900 text-base group-hover:text-blue-600 transition-colors">{{ catalog.name }}</p>
                </div>
              </td>
              <td class="p-5 text-slate-500 font-medium">{{ catalog.owner || '—' }}</td>
              <td class="p-5 text-slate-500">{{ catalog.comment || 'No description' }}</td>
              <td class="p-5">
                <button class="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-full text-xs font-bold hover:bg-blue-100 transition-colors">
                  Browse Schemas
                </button>
              </td>
            </tr>
            <tr *ngIf="filteredCatalogs.length === 0 && !loading">
              <td colspan="4" class="p-12 text-center text-slate-400">
                <mat-icon class="text-[48px] w-[48px] h-[48px] mb-4">search_off</mat-icon>
                <p class="font-medium">No catalogs found</p>
                <p class="text-sm mt-1">Try adjusting your search or check Unity Catalog permissions</p>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="mt-8 pt-6 border-t border-slate-200 flex justify-between items-center text-xs text-slate-500 pb-8">
        <p>&copy; 2026 UnityTrust Data Observability</p>
      </div>
    </div>
  `
})
export class CatalogComponent implements OnInit {
  catalogs: CatalogInfo[] = [];
  filteredCatalogs: CatalogInfo[] = [];
  searchQuery = '';
  loading = false;
  error = '';

  constructor(private catalogService: CatalogService) {}

  ngOnInit() {
    this.loading = true;
    this.catalogService.getCatalogs().subscribe({
      next: (data) => {
        this.catalogs = data;
        this.filteredCatalogs = data;
        this.loading = false;
      },
      error: (err) => {
        this.error = err.message;
        this.loading = false;
      },
    });
  }

  applyFilter() {
    const q = this.searchQuery.toLowerCase();
    this.filteredCatalogs = this.catalogs.filter(
      (c) => c.name.toLowerCase().includes(q) || (c.comment || '').toLowerCase().includes(q)
    );
  }
}
