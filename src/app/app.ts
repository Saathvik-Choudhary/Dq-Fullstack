import { Component } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatIconModule, CommonModule],
  template: `
    <div class="min-h-screen bg-[#f8fafc] flex flex-col font-sans text-slate-900">
      <!-- Navbar (hidden on setup page) -->
      <header *ngIf="!isSetupRoute()" class="bg-white border-b border-slate-200 h-16 flex items-center justify-between px-6 shrink-0 sticky top-0 z-50">
        <div class="flex items-center gap-8 h-full">
          <div class="text-xl font-bold text-blue-700 flex items-center gap-1 tracking-tight">
            UnityTrust
          </div>
          <nav class="flex items-center gap-6 h-full">
            <a routerLink="/dashboard" routerLinkActive="text-blue-700 border-b-2 border-blue-700" class="h-16 flex items-center text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors">Dashboard</a>
            <a routerLink="/catalog" routerLinkActive="text-blue-700 border-b-2 border-blue-700" class="h-16 flex items-center text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors">Catalog</a>
            <a routerLink="/health" routerLinkActive="text-blue-700 border-b-2 border-blue-700" class="h-16 flex items-center text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors">Health</a>
            <a routerLink="/rules" routerLinkActive="text-blue-700 border-b-2 border-blue-700" class="h-16 flex items-center text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors">Rules</a>
            <a routerLink="/alerts" routerLinkActive="text-blue-700 border-b-2 border-blue-700" class="h-16 flex items-center text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors">Alerts</a>
          </nav>
        </div>
        <div class="flex items-center gap-4">
          <button routerLink="/setup" class="text-slate-400 hover:text-slate-700 transition-colors flex items-center justify-center w-8 h-8" title="App Settings"><mat-icon class="text-[20px] w-[20px] h-[20px]">settings</mat-icon></button>
          <div class="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center ml-2 text-xs font-bold">
            U
          </div>
        </div>
      </header>

      <!-- Main Content -->
      <main class="flex-1 flex flex-col overflow-hidden">
        <router-outlet></router-outlet>
      </main>
    </div>
  `,
})
export class App {
  constructor(private router: Router) {}

  isSetupRoute(): boolean {
    return this.router.url === '/setup';
  }
}
