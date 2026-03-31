import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { AlertInfo } from '../models/interfaces';

@Injectable({ providedIn: 'root' })
export class AlertsService {
  constructor(private api: ApiService) {}

  getAlerts(acknowledged?: boolean): Observable<AlertInfo[]> {
    const params: Record<string, string> = {};
    if (acknowledged !== undefined) {
      params['acknowledged'] = acknowledged.toString();
    }
    return this.api.get<AlertInfo[]>('/alerts', params);
  }

  acknowledgeAlert(
    alertId: string
  ): Observable<{ status: string; alert_id: string }> {
    return this.api.put(`/alerts/${alertId}/acknowledge`);
  }

  assignAlert(
    alertId: string,
    assignedTo: string
  ): Observable<{ status: string; alert_id: string; assigned_to: string }> {
    return this.api.put(`/alerts/${alertId}/assign`, {
      assigned_to: assignedTo,
    });
  }
}
