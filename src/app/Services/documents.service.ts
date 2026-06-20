import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../Environments/environment.development';
import { KBDocument, KBDocumentStats } from '../Models/api-models';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class DocumentsService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  // Upload a new document (.pdf, .txt) for processing
  uploadDocument(file: File): Observable<KBDocument> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<KBDocument>(`${this.apiUrl}api/v1/documents/upload`, formData);
  }

  // Get all PENDING documents ready for manual review
  listPendingDocuments(): Observable<KBDocument[]> {
    return this.http.get<KBDocument[]>(`${this.apiUrl}api/v1/documents/pending`);
  }

  // Get detailed info about a specific document
  getDocument(docId: number): Observable<KBDocument> {
    return this.http.get<KBDocument>(`${this.apiUrl}api/v1/documents/${docId}`);
  }

  // Edit the markdown content of a document after OCR extraction
  editDocument(docId: number, contentMarkdown: string): Observable<KBDocument> {
    return this.http.put<KBDocument>(`${this.apiUrl}api/v1/documents/${docId}/edit`, {
      content_markdown: contentMarkdown
    });
  }

  // Approve a document for publication (triggers chunking & vector embedding)
  approveDocument(docId: number): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}api/v1/documents/${docId}/approve`, {});
  }

  // Retry the embedding process for a failed document
  retryEmbedding(docId: number): Observable<KBDocument> {
    return this.http.post<KBDocument>(`${this.apiUrl}api/v1/documents/${docId}/retry-embedding`, {});
  }

  // Soft delete a document
  deleteDocument(docId: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}api/v1/documents/${docId}`);
  }

  // Get overall document statistics for dashboard
  getDocumentStats(): Observable<KBDocumentStats> {
    return this.http.get<KBDocumentStats>(`${this.apiUrl}api/v1/documents/stats`);
  }

  // List all documents with optional filtering
  listDocuments(params?: {
    skip?: number;
    limit?: number;
    status_filter?: string;
  }): Observable<{ items: KBDocument[]; total: number } | KBDocument[]> {
    let httpParams = new HttpParams();
    if (params) {
      if (params.skip !== undefined) httpParams = httpParams.set('skip', params.skip.toString());
      if (params.limit !== undefined) httpParams = httpParams.set('limit', params.limit.toString());
      if (params.status_filter !== undefined) httpParams = httpParams.set('status_filter', params.status_filter);
    }
    return this.http.get<any>(`${this.apiUrl}api/v1/documents/`, { params: httpParams });
  }
}
