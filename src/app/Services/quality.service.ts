import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../Environments/environment.development';
import { AcademicFile, MissingFileItem } from '../Models/api-models';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class QualityService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  listReviews(params?: {
    status?: string;
    page?: number;
    limit?: number;
  }): Observable<{ items: AcademicFile[]; total: number }> {
    let httpParams = new HttpParams();
    if (params) {
      if (params.status !== undefined) httpParams = httpParams.set('status', params.status);
      if (params.page !== undefined) httpParams = httpParams.set('page', params.page);
      if (params.limit !== undefined) httpParams = httpParams.set('limit', params.limit);
    }
    return this.http.get<{ items: AcademicFile[]; total: number }>(`${this.apiUrl}api/v1/reviews`, { params: httpParams });
  }

  countPendingReviews(): Observable<{ count: number } | number | any> {
    return this.http.get<any>(`${this.apiUrl}api/v1/reviews/pending/count`);
  }

  listMissingFiles(params?: {
    page?: number;
    limit?: number;
  }): Observable<{ items: MissingFileItem[]; total: number }> {
    let httpParams = new HttpParams();
    if (params) {
      if (params.page !== undefined) httpParams = httpParams.set('page', params.page);
      if (params.limit !== undefined) httpParams = httpParams.set('limit', params.limit);
    }
    return this.http.get<{ items: MissingFileItem[]; total: number }>(`${this.apiUrl}api/v1/reviews/missing-files`, { params: httpParams });
  }

  approveFile(reviewId: number): Observable<AcademicFile> {
    return this.http.post<AcademicFile>(`${this.apiUrl}api/v1/reviews/${reviewId}/approve`, {});
  }

  rejectFile(reviewId: number, feedback: string): Observable<AcademicFile> {
    return this.http.post<AcademicFile>(`${this.apiUrl}api/v1/reviews/${reviewId}/reject`, { feedback });
  }

  checkConsistency(docId?: number): Observable<any> {
    let httpParams = new HttpParams();
    if (docId !== undefined) {
      httpParams = httpParams.set('doc_id', docId);
    }
    return this.http.get<any>(`${this.apiUrl}api/v1/health/consistency`, { params: httpParams });
  }

  getCompletionReportUrl(): string {
    return `${this.apiUrl}api/v1/reports/completion`;
  }

  getMissingFilesReportUrl(): string {
    return `${this.apiUrl}api/v1/reports/missing-files`;
  }

  getApprovalStatsReportUrl(): string {
    return `${this.apiUrl}api/v1/reports/approval-stats`;
  }

  // --- Academic Files Management (Admin/QS) ---
  listAcademicFiles(params?: { status?: string; page?: number; limit?: number }): Observable<{ items: AcademicFile[]; total: number } | any> {
    let httpParams = new HttpParams();
    if (params) {
      if (params.status !== undefined) httpParams = httpParams.set('status', params.status);
      if (params.page !== undefined) httpParams = httpParams.set('page', params.page.toString());
      if (params.limit !== undefined) httpParams = httpParams.set('limit', params.limit.toString());
    }
    return this.http.get<any>(`${this.apiUrl}api/v1/academic-files/academic-files`, { params: httpParams });
  }

  getAcademicFile(id: number): Observable<AcademicFile> {
    return this.http.get<AcademicFile>(`${this.apiUrl}api/v1/academic-files/academic-files/${id}`);
  }

  getAcademicFileVersions(id: number): Observable<AcademicFile[]> {
    return this.http.get<AcademicFile[]>(`${this.apiUrl}api/v1/academic-files/academic-files/${id}/versions`);
  }

  restoreAcademicFile(id: number): Observable<AcademicFile> {
    return this.http.post<AcademicFile>(`${this.apiUrl}api/v1/academic-files/academic-files/${id}/restore`, {});
  }

  getFileDownloadUrl(fileId: number): string {
    return `${this.apiUrl}api/v1/academic-files/academic-files/${fileId}/download`;
  }

  deleteAcademicFile(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}api/v1/academic-files/academic-files/${id}`);
  }

  /** Fetches any protected download URL through the auth interceptor and returns a Blob. */
  downloadFileAsBlob(url: string): Observable<Blob> {
    return this.http.get(url, { responseType: 'blob' });
  }
}
