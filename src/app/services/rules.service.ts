import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import {
  RuleCollection,
  RuleCandidate,
  QualityCheckResult,
} from '../models/interfaces';

@Injectable({ providedIn: 'root' })
export class RulesService {
  constructor(private api: ApiService) {}

  getCollections(): Observable<RuleCollection[]> {
    return this.api.get<RuleCollection[]>('/rules/collections');
  }

  getCollection(
    collectionId: string
  ): Observable<{ collection_id: string; rules: RuleCandidate[]; table_full_name: string }> {
    return this.api.get(`/rules/collections/${collectionId}`);
  }

  acceptRule(ruleId: string): Observable<{ status: string; rule_id: string }> {
    return this.api.put(`/rules/${ruleId}/accept`);
  }

  rejectRule(ruleId: string): Observable<{ status: string; rule_id: string }> {
    return this.api.put(`/rules/${ruleId}/reject`);
  }

  acceptAll(
    collectionId: string
  ): Observable<{ accepted_count: number; collection_id: string }> {
    return this.api.post(`/rules/collections/${collectionId}/accept-all`);
  }

  applyRules(
    collectionId: string,
    tableFullName: string
  ): Observable<QualityCheckResult> {
    return this.api.post('/rules/apply', {
      collection_id: collectionId,
      table_full_name: tableFullName,
    });
  }
}
