import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { CatalogInfo, SchemaInfo, TableInfo } from '../models/interfaces';

@Injectable({ providedIn: 'root' })
export class CatalogService {
  constructor(private api: ApiService) {}

  getCatalogs(): Observable<CatalogInfo[]> {
    return this.api.get<CatalogInfo[]>('/catalogs');
  }

  getSchemas(catalog: string): Observable<SchemaInfo[]> {
    return this.api.get<SchemaInfo[]>(`/catalogs/${catalog}/schemas`);
  }

  getTables(catalog: string, schema: string): Observable<TableInfo[]> {
    return this.api.get<TableInfo[]>(
      `/catalogs/${catalog}/schemas/${schema}/tables`
    );
  }

  getTableDetails(
    catalog: string,
    schema: string,
    table: string
  ): Observable<TableInfo> {
    return this.api.get<TableInfo>(`/tables/${catalog}/${schema}/${table}`);
  }

  getTableSample(
    catalog: string,
    schema: string,
    table: string,
    limit = 100
  ): Observable<Record<string, unknown>[]> {
    return this.api.get<Record<string, unknown>[]>(
      `/tables/${catalog}/${schema}/${table}/sample`,
      { limit: limit.toString() }
    );
  }
}
