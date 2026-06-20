import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../Environments/environment.development';
import { CourseAssignment, CourseChecklist, AcademicFile, TemplateResponse } from '../Models/api-models';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class DoctorService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  listMyCourses(): Observable<CourseAssignment[]> {
    return this.http.get<CourseAssignment[]>(`${this.apiUrl}api/v1/my/courses/`);
  }

  getMyCourse(assignmentId: number): Observable<CourseAssignment> {
    return this.http.get<CourseAssignment>(`${this.apiUrl}api/v1/my/courses/${assignmentId}`);
  }

  getMyCourseChecklist(assignmentId: number): Observable<CourseChecklist> {
    return this.http.get<CourseChecklist>(`${this.apiUrl}api/v1/my/courses/${assignmentId}/checklist`);
  }

  getMyCourseFiles(assignmentId: number): Observable<AcademicFile[]> {
    return this.http.get<AcademicFile[]>(`${this.apiUrl}api/v1/my/courses/${assignmentId}/files`);
  }

  getMyCourseTemplates(assignmentId: number): Observable<TemplateResponse[]> {
    return this.http.get<TemplateResponse[]>(`${this.apiUrl}api/v1/my/courses/${assignmentId}/templates`);
  }

  listMyUploadedFiles(params?: { is_active?: boolean; status?: string }): Observable<{ items: AcademicFile[]; total: number } | AcademicFile[]> {
    let httpParams = new HttpParams();
    if (params) {
      if (params.is_active !== undefined) httpParams = httpParams.set('is_active', params.is_active.toString());
      if (params.status !== undefined) httpParams = httpParams.set('status', params.status);
    }
    return this.http.get<any>(`${this.apiUrl}api/v1/academic-files/academic-files/my-files`, { params: httpParams });
  }

  listTemplates(): Observable<{ items: TemplateResponse[]; total: number } | TemplateResponse[]> {
    return this.http.get<any>(`${this.apiUrl}api/v1/templates/`);
  }

  uploadAcademicFile(assignmentId: number, fileType: string, file: File): Observable<AcademicFile> {
    const formData = new FormData();
    formData.append('course_assignment_id', assignmentId.toString());
    formData.append('assignment_id', assignmentId.toString());
    formData.append('file_type', fileType);
    formData.append('file', file);

    return this.http.post<AcademicFile>(`${this.apiUrl}api/v1/academic-files/academic-files/upload`, formData);
  }

  replaceAcademicFile(fileId: number, file: File): Observable<AcademicFile> {
    const formData = new FormData();
    formData.append('file', file);

    return this.http.put<AcademicFile>(`${this.apiUrl}api/v1/academic-files/academic-files/${fileId}/replace`, formData);
  }

  deleteAcademicFile(fileId: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}api/v1/academic-files/academic-files/${fileId}`);
  }

  getDownloadUrl(fileId: number): string {
    return `${this.apiUrl}api/v1/academic-files/academic-files/${fileId}/download`;
  }

  getTemplateDownloadUrl(templateId: number): string {
    return `${this.apiUrl}api/v1/templates/${templateId}/download`;
  }

  getMyCourseTemplateDownloadUrl(assignmentId: number, templateId: number): string {
    return `${this.apiUrl}api/v1/my/courses/${assignmentId}/templates/${templateId}/download`;
  }

  getMyCourseFileDownloadUrl(assignmentId: number, fileId: number): string {
    return `${this.apiUrl}api/v1/my/courses/${assignmentId}/files/${fileId}/download`;
  }

  getMyCourseFileVersions(assignmentId: number, fileType: string): Observable<AcademicFile[]> {
    return this.http.get<AcademicFile[]>(`${this.apiUrl}api/v1/my/courses/${assignmentId}/files/${fileType}/versions`);
  }

  /** Fetches any protected download URL through the auth interceptor and returns a Blob. */
  downloadFileAsBlob(url: string): Observable<Blob> {
    return this.http.get(url, { responseType: 'blob' });
  }
}
