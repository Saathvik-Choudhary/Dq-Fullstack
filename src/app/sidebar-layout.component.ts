import { Component, OnInit } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { CommonModule } from '@angular/common';
import { CatalogService } from './services/catalog.service';
import { CatalogInfo } from './models/interfaces';

@Component({
  selector: 'app-sidebar-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatIconModule, CommonModule],
  template: `
    <div class="flex flex-1 overflow-hidden h-full">
      <aside class="w-64 bg-[#f8fafc] border-r border-slate-200 flex flex-col shrink-0">
        <div class="p-6">
          <h2 class="text-sm font-semibold text-slate-900">Catalog Explorer</h2>
          <p class="text-[10px] font-medium text-slate-500 uppercase tracking-wider mt-1">Unity Catalog Metadata</p>
        </div>

        <nav class="flex-1 px-4 space-y-1 overflow-y-auto">
          <a routerLink="/catalog" routerLinkActive="bg-white text-blue-700 shadow-sm"
             class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors">
            <mat-icon class="text-[20px] w-[20px] h-[20px]">dns</mat-icon> Catalogs
          </a>
          <a routerLink="/schemas" routerLinkActive="bg-white text-blue-700 shadow-sm"
             class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors">
            <mat-icon class="text-[20px] w-[20px] h-[20px]">account_tree</mat-icon> Schemas
          </a>
          <a routerLink="/tables" routerLinkActive="bg-white text-blue-700 shadow-sm"
             class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors">
            <mat-icon class="text-[20px] w-[20px] h-[20px]">table_chart</mat-icon> Tables
          </a>

          <div *ngIf="catalogs.length" class="mt-4 pt-4 border-t border-slate-200">
            <p class="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Available Catalogs</p>
            <a *ngFor="let catalog of catalogs"
               [routerLink]="['/schemas']" [queryParams]="{catalog: catalog.name}"
               class="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors">
              <mat-icon class="text-[16px] w-[16px] h-[16px]">folder</mat-icon>
              {{ catalog.name }}
            </a>
          </div>
        </nav>

        <div *ngIf="loading" class="px-4 pb-4">
          <p class="text-xs text-slate-400 text-center">Loading catalogs...</p>
        </div>
      </aside>

      <div class="flex-1 overflow-y-auto bg-white">
        <router-outlet></router-outlet>
      </div>
    </div>
  `
})
export class SidebarLayoutComponent implements OnInit {
  catalogs: CatalogInfo[] = [];
  loading = false;

  constructor(private catalogService: CatalogService) {}

  ngOnInit() {
    this.loading = true;
    this.catalogService.getCatalogs().subscribe({
      next: (data) => { this.catalogs = data; this.loading = false; },
      error: () => { this.loading = false; },
    });
  }
}
