import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../Environments/environment.development';
import { AdminOverview, AdminStructureSummary, DoctorOverview, QualityOverview, CourseProgressItem, DoctorProgressItem, ProgramProgressItem, MissingFileItem } from '../Models/api-models';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class StatsService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  // --- Admin ---
  getAdminOverview(yearId?: number): Observable<AdminOverview> {
    let params = new HttpParams();
    if (yearId !== undefined && yearId !== null) params = params.set('year_id', yearId.toString());
    return this.http.get<AdminOverview>(`${this.apiUrl}api/v1/stats/admin/overview`, { params });
  }

  getAdminStructureSummary(yearId?: number): Observable<AdminStructureSummary> {
    let params = new HttpParams();
    if (yearId !== undefined && yearId !== null) params = params.set('year_id', yearId.toString());
    return this.http.get<AdminStructureSummary>(`${this.apiUrl}api/v1/stats/admin/structure-summary`, { params });
  }

  // --- Doctor ---
  getDoctorOverview(): Observable<DoctorOverview> {
    return this.http.get<DoctorOverview>(`${this.apiUrl}api/v1/stats/doctor/overview`);
  }

  getDoctorCoursesProgress(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}api/v1/stats/doctor/courses-progress`);
  }

  getDoctorCourseDrilldown(courseId: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}api/v1/stats/doctor/course/${courseId}`);
  }

  // --- Quality / QA ---
  getQualityOverview(yearId?: number): Observable<QualityOverview> {
    let params = new HttpParams();
    if (yearId !== undefined && yearId !== null) params = params.set('year_id', yearId.toString());
    return this.http.get<QualityOverview>(`${this.apiUrl}api/v1/stats/quality/overview`, { params });
  }

  getQualityCourseProgress(params?: {
    year_id?: number;
    program_id?: number;
    level_id?: number;
    semester_id?: number;
    doctor_id?: number;
    page?: number;
    limit?: number;
  }): Observable<{ items: CourseProgressItem[]; total: number }> {
    let httpParams = new HttpParams();
    if (params) {
      if (params.year_id !== undefined && params.year_id !== null) httpParams = httpParams.set('year_id', params.year_id.toString());
      if (params.program_id !== undefined && params.program_id !== null) httpParams = httpParams.set('program_id', params.program_id.toString());
      if (params.level_id !== undefined && params.level_id !== null) httpParams = httpParams.set('level_id', params.level_id.toString());
      if (params.semester_id !== undefined && params.semester_id !== null) httpParams = httpParams.set('semester_id', params.semester_id.toString());
      if (params.doctor_id !== undefined && params.doctor_id !== null) httpParams = httpParams.set('doctor_id', params.doctor_id.toString());
      if (params.page !== undefined && params.page !== null) httpParams = httpParams.set('page', params.page.toString());
      if (params.limit !== undefined && params.limit !== null) httpParams = httpParams.set('limit', params.limit.toString());
    }
    return this.http.get<{ items: CourseProgressItem[]; total: number }>(`${this.apiUrl}api/v1/stats/quality/course-progress`, { params: httpParams });
  }

  getQualityDoctorProgress(params?: {
    year_id?: number;
    program_id?: number;
    level_id?: number;
    semester_id?: number;
    doctor_id?: number;
    page?: number;
    limit?: number;
  }): Observable<{ items: DoctorProgressItem[]; total: number }> {
    let httpParams = new HttpParams();
    if (params) {
      if (params.year_id !== undefined && params.year_id !== null) httpParams = httpParams.set('year_id', params.year_id.toString());
      if (params.program_id !== undefined && params.program_id !== null) httpParams = httpParams.set('program_id', params.program_id.toString());
      if (params.level_id !== undefined && params.level_id !== null) httpParams = httpParams.set('level_id', params.level_id.toString());
      if (params.semester_id !== undefined && params.semester_id !== null) httpParams = httpParams.set('semester_id', params.semester_id.toString());
      if (params.doctor_id !== undefined && params.doctor_id !== null) httpParams = httpParams.set('doctor_id', params.doctor_id.toString());
      if (params.page !== undefined && params.page !== null) httpParams = httpParams.set('page', params.page.toString());
      if (params.limit !== undefined && params.limit !== null) httpParams = httpParams.set('limit', params.limit.toString());
    }
    return this.http.get<{ items: DoctorProgressItem[]; total: number }>(`${this.apiUrl}api/v1/stats/quality/doctor-progress`, { params: httpParams });
  }

  getQualityProgramProgress(params?: {
    year_id?: number;
    program_id?: number;
    level_id?: number;
    semester_id?: number;
    doctor_id?: number;
    page?: number;
    limit?: number;
  }): Observable<{ items: ProgramProgressItem[]; total: number }> {
    let httpParams = new HttpParams();
    if (params) {
      if (params.year_id !== undefined && params.year_id !== null) httpParams = httpParams.set('year_id', params.year_id.toString());
      if (params.program_id !== undefined && params.program_id !== null) httpParams = httpParams.set('program_id', params.program_id.toString());
      if (params.level_id !== undefined && params.level_id !== null) httpParams = httpParams.set('level_id', params.level_id.toString());
      if (params.semester_id !== undefined && params.semester_id !== null) httpParams = httpParams.set('semester_id', params.semester_id.toString());
      if (params.doctor_id !== undefined && params.doctor_id !== null) httpParams = httpParams.set('doctor_id', params.doctor_id.toString());
      if (params.page !== undefined && params.page !== null) httpParams = httpParams.set('page', params.page.toString());
      if (params.limit !== undefined && params.limit !== null) httpParams = httpParams.set('limit', params.limit.toString());
    }
    return this.http.get<{ items: ProgramProgressItem[]; total: number }>(`${this.apiUrl}api/v1/stats/quality/program-progress`, { params: httpParams });
  }

  getQualityMissingFiles(params?: {
    year_id?: number;
    program_id?: number;
    level_id?: number;
    semester_id?: number;
    doctor_id?: number;
    page?: number;
    limit?: number;
  }): Observable<{ items: MissingFileItem[]; total: number }> {
    let httpParams = new HttpParams();
    if (params) {
      if (params.year_id !== undefined && params.year_id !== null) httpParams = httpParams.set('year_id', params.year_id.toString());
      if (params.program_id !== undefined && params.program_id !== null) httpParams = httpParams.set('program_id', params.program_id.toString());
      if (params.level_id !== undefined && params.level_id !== null) httpParams = httpParams.set('level_id', params.level_id.toString());
      if (params.semester_id !== undefined && params.semester_id !== null) httpParams = httpParams.set('semester_id', params.semester_id.toString());
      if (params.doctor_id !== undefined && params.doctor_id !== null) httpParams = httpParams.set('doctor_id', params.doctor_id.toString());
      if (params.page !== undefined && params.page !== null) httpParams = httpParams.set('page', params.page.toString());
      if (params.limit !== undefined && params.limit !== null) httpParams = httpParams.set('limit', params.limit.toString());
    }
    return this.http.get<{ items: MissingFileItem[]; total: number }>(`${this.apiUrl}api/v1/stats/quality/missing-files`, { params: httpParams });
  }
}
