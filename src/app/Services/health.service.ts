import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../Environments/environment.development';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class HealthService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  getHealth(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}api/v1/health/`);
  }

  getLive(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}api/v1/health/live`);
  }

  getReady(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}api/v1/health/ready`);
  }

  getStartup(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}api/v1/health/startup`);
  }

  getFeatures(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}api/v1/health/features`);
  }

  getQdrant(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}api/v1/health/qdrant`);
  }

  getConsistency(docId?: number): Observable<any> {
    let params = new HttpParams();
    if (docId !== undefined && docId !== null) {
      params = params.set('doc_id', docId.toString());
    }
    return this.http.get<any>(`${this.apiUrl}api/v1/health/consistency`, { params });
  }

  getChatReadiness(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}api/v1/chat/readiness`);
  }
}
