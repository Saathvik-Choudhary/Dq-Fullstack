import { Component, OnInit } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { RulesService } from './services/rules.service';
import { RuleCandidate } from './models/interfaces';

@Component({
  selector: 'app-rule-collection-details',
  standalone: true,
  imports: [MatIconModule, CommonModule, RouterLink],
  template: `
    <div class="p-8 max-w-6xl mx-auto w-full h-full overflow-y-auto">
      <a routerLink="/rules" class="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors mb-6">
        <mat-icon class="text-[18px] w-[18px] h-[18px]">arrow_back</mat-icon> Back to Rule Library
      </a>

      <div *ngIf="loading" class="flex items-center justify-center py-20">
        <div class="text-center">
          <mat-icon class="text-blue-400 text-[48px] w-[48px] h-[48px] animate-spin">sync</mat-icon>
          <p class="text-slate-500 mt-4">Loading rules...</p>
        </div>
      </div>

      <div *ngIf="!loading">
        <div class="flex items-start justify-between mb-8">
          <div>
            <h1 class="text-3xl font-bold text-slate-900 tracking-tight">{{ collectionId }}</h1>
            <p class="text-slate-500 mt-2">{{ tableFullName }}</p>
            <div class="flex gap-4 mt-3 text-sm">
              <span class="text-emerald-600 font-bold">{{ acceptedCount }} accepted</span>
              <span class="text-red-600 font-bold">{{ rejectedCount }} rejected</span>
              <span class="text-amber-600 font-bold">{{ pendingCount }} pending</span>
            </div>
          </div>
          <div class="flex gap-3">
            <button (click)="acceptAllRules()" [disabled]="pendingCount === 0 || processing"
                    class="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-full text-sm transition-colors flex items-center gap-2 shadow-sm disabled:opacity-50">
              <mat-icon class="text-[18px] w-[18px] h-[18px]">done_all</mat-icon> Accept All
            </button>
            <button (click)="applyRules()" [disabled]="acceptedCount === 0 || applying"
                    class="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-full text-sm transition-colors flex items-center gap-2 shadow-sm disabled:opacity-50">
              <mat-icon class="text-[18px] w-[18px] h-[18px]">{{ applying ? 'sync' : 'play_arrow' }}</mat-icon>
              {{ applying ? 'Applying...' : 'Apply Rules' }}
            </button>
          </div>
        </div>

        <div *ngIf="message" class="mb-6 p-4 rounded-xl text-sm font-medium"
             [class]="messageError ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'">
          {{ message }}
        </div>

        <div class="space-y-3">
          <div *ngFor="let rule of rules"
               class="bg-white rounded-2xl p-5 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100 flex items-center justify-between">
            <div class="flex items-start gap-4 flex-1">
              <div class="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                   [class]="rule.status === 'accepted' ? 'bg-emerald-50 text-emerald-600' : rule.status === 'rejected' ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-600'">
                <mat-icon>{{ rule.status === 'accepted' ? 'check_circle' : rule.status === 'rejected' ? 'cancel' : 'help_outline' }}</mat-icon>
              </div>
              <div class="flex-1">
                <p class="font-bold text-slate-900">{{ rule.rule_name }}</p>
                <p class="text-sm text-slate-500 mt-1">
                  <span *ngIf="rule.column_name" class="font-mono text-xs bg-slate-100 px-2 py-0.5 rounded mr-2">{{ rule.column_name }}</span>
                  {{ rule.expression }}
                </p>
                <div class="flex items-center gap-3 mt-2">
                  <span class="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider"
                        [class]="rule.level === 'error' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'">
                    {{ rule.level }}
                  </span>
                  <span *ngIf="rule.confidence" class="text-xs text-slate-400">
                    Confidence: {{ (rule.confidence * 100 | number:'1.0-0') }}%
                  </span>
                </div>
              </div>
            </div>
            <div class="flex gap-2 ml-4" *ngIf="rule.status === 'pending'">
              <button (click)="acceptRule(rule)" [disabled]="processing"
                      class="w-9 h-9 rounded-full bg-emerald-50 text-emerald-600 hover:bg-emerald-100 flex items-center justify-center transition-colors disabled:opacity-50">
                <mat-icon class="text-[20px] w-[20px] h-[20px]">check</mat-icon>
              </button>
              <button (click)="rejectRule(rule)" [disabled]="processing"
                      class="w-9 h-9 rounded-full bg-red-50 text-red-600 hover:bg-red-100 flex items-center justify-center transition-colors disabled:opacity-50">
                <mat-icon class="text-[20px] w-[20px] h-[20px]">close</mat-icon>
              </button>
            </div>
            <div *ngIf="rule.status !== 'pending'" class="ml-4">
              <span class="px-3 py-1 rounded-full text-xs font-bold"
                    [class]="rule.status === 'accepted' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'">
                {{ rule.status }}
              </span>
            </div>
          </div>
        </div>

        <div *ngIf="rules.length === 0 && !loading" class="text-center py-20 text-slate-400">
          <mat-icon class="text-[48px] w-[48px] h-[48px] mb-4">rule</mat-icon>
          <p class="font-medium">No rules in this collection</p>
        </div>
      </div>
    </div>
  `
})
export class RuleCollectionDetailsComponent implements OnInit {
  collectionId = '';
  tableFullName = '';
  rules: RuleCandidate[] = [];
  loading = false;
  processing = false;
  applying = false;
  message = '';
  messageError = false;

  constructor(
    private route: ActivatedRoute,
    private rulesService: RulesService,
  ) {}

  ngOnInit() {
    this.route.params.subscribe((params) => {
      if (params['collectionId']) {
        this.collectionId = params['collectionId'];
        this.loadCollection();
      }
    });
  }

  loadCollection() {
    this.loading = true;
    this.rulesService.getCollection(this.collectionId).subscribe({
      next: (data) => {
        this.rules = data.rules;
        this.tableFullName = data.table_full_name;
        this.loading = false;
      },
      error: () => { this.loading = false; },
    });
  }

  acceptRule(rule: RuleCandidate) {
    this.processing = true;
    this.rulesService.acceptRule(rule.rule_id).subscribe({
      next: () => { rule.status = 'accepted'; this.processing = false; },
      error: () => { this.processing = false; },
    });
  }

  rejectRule(rule: RuleCandidate) {
    this.processing = true;
    this.rulesService.rejectRule(rule.rule_id).subscribe({
      next: () => { rule.status = 'rejected'; this.processing = false; },
      error: () => { this.processing = false; },
    });
  }

  acceptAllRules() {
    this.processing = true;
    this.rulesService.acceptAll(this.collectionId).subscribe({
      next: (result) => {
        this.rules.forEach((r) => { if (r.status === 'pending') r.status = 'accepted'; });
        this.message = `${result.accepted_count} rules accepted`;
        this.messageError = false;
        this.processing = false;
      },
      error: (err) => {
        this.message = `Failed to accept rules: ${err.message}`;
        this.messageError = true;
        this.processing = false;
      },
    });
  }

  applyRules() {
    this.applying = true;
    this.message = '';
    this.rulesService.applyRules(this.collectionId, this.tableFullName).subscribe({
      next: (result) => {
        this.applying = false;
        this.messageError = false;
        this.message = `Quality check complete: ${result.valid_rows} valid, ${result.error_rows} errors. Trust score: ${result.trust_score}/10`;
      },
      error: (err) => {
        this.applying = false;
        this.messageError = true;
        this.message = `Failed to apply rules: ${err.message}`;
      },
    });
  }

  get acceptedCount(): number { return this.rules.filter((r) => r.status === 'accepted').length; }
  get rejectedCount(): number { return this.rules.filter((r) => r.status === 'rejected').length; }
  get pendingCount(): number { return this.rules.filter((r) => r.status === 'pending').length; }
}
