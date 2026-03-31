import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import {
  SetupStatus,
  TestConnectionResult,
  InitializeResult,
} from '../models/interfaces';

@Injectable({ providedIn: 'root' })
export class SetupService {
  constructor(private api: ApiService) {}

  getStatus(): Observable<SetupStatus> {
    return this.api.get<SetupStatus>('/setup/status');
  }

  testConnection(warehouseId: string): Observable<TestConnectionResult> {
    return this.api.post<TestConnectionResult>('/setup/test-connection', {
      warehouse_id: warehouseId,
    });
  }

  initialize(
    warehouseId: string,
    dqCatalog: string,
    dqSchema: string
  ): Observable<InitializeResult> {
    return this.api.post<InitializeResult>('/setup/initialize', {
      warehouse_id: warehouseId,
      dq_catalog: dqCatalog,
      dq_schema: dqSchema,
    });
  }
}
