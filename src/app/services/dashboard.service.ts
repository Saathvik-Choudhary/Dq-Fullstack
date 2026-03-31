import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { DashboardSummary, TrendPoint } from '../models/interfaces';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  constructor(private api: ApiService) {}

  getSummary(): Observable<DashboardSummary> {
    return this.api.get<DashboardSummary>('/dashboard/summary');
  }

  getAtRiskTables(): Observable<Record<string, unknown>[]> {
    return this.api.get('/dashboard/at-risk');
  }

  getTrends(days = 30): Observable<TrendPoint[]> {
    return this.api.get<TrendPoint[]>('/dashboard/trends', {
      days: days.toString(),
    });
  }
}
