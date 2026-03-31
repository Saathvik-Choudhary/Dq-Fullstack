import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ProfileRunSummary, ProfileRunDetail } from '../models/interfaces';

@Injectable({ providedIn: 'root' })
export class ProfilingService {
  constructor(private api: ApiService) {}

  runProfile(
    tableFullName: string,
    sampleFraction = 0.3,
    limit = 1000
  ): Observable<ProfileRunDetail> {
    return this.api.post<ProfileRunDetail>('/profiling/run', {
      table_full_name: tableFullName,
      sample_fraction: sampleFraction,
      limit,
    });
  }

  getProfileRuns(timeFilter = '30d'): Observable<ProfileRunSummary[]> {
    return this.api.get<ProfileRunSummary[]>('/profiling/runs', {
      time_filter: timeFilter,
    });
  }

  getProfileRun(runId: string): Observable<ProfileRunDetail> {
    return this.api.get<ProfileRunDetail>(`/profiling/runs/${runId}`);
  }

  rerunProfile(runId: string): Observable<ProfileRunDetail> {
    return this.api.post<ProfileRunDetail>(`/profiling/runs/${runId}/rerun`);
  }
}
