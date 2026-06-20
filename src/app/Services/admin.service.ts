import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../Environments/environment.development';
import { AcademicYear, Program, Level, Semester, Course, User, CourseAssignment, TemplateResponse } from '../Models/api-models';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  // --- Academic Years ---
  listAcademicYears(includeArchived: boolean = true): Observable<AcademicYear[]> {
    return this.http.get<AcademicYear[]>(`${this.apiUrl}api/v1/academic-years/?include_archived=${includeArchived}`);
  }

  getActiveAcademicYear(): Observable<AcademicYear> {
    return this.http.get<AcademicYear>(`${this.apiUrl}api/v1/academic-years/active`);
  }

  getAcademicYear(id: number): Observable<AcademicYear> {
    return this.http.get<AcademicYear>(`${this.apiUrl}api/v1/academic-years/${id}`);
  }

  createAcademicYear(year: { name: string }): Observable<AcademicYear> {
    return this.http.post<AcademicYear>(`${this.apiUrl}api/v1/academic-years/`, year);
  }

  updateAcademicYear(id: number, year: { name: string }): Observable<AcademicYear> {
    return this.http.put<AcademicYear>(`${this.apiUrl}api/v1/academic-years/${id}`, year);
  }

  activateAcademicYear(id: number): Observable<AcademicYear> {
    return this.http.post<AcademicYear>(`${this.apiUrl}api/v1/academic-years/${id}/activate`, {});
  }

  archiveAcademicYear(id: number): Observable<AcademicYear> {
    return this.http.post<AcademicYear>(`${this.apiUrl}api/v1/academic-years/${id}/archive`, {});
  }

  unarchiveAcademicYear(id: number): Observable<AcademicYear> {
    return this.http.post<AcademicYear>(`${this.apiUrl}api/v1/academic-years/${id}/unarchive`, {});
  }

  cloneAcademicYear(id: number, newYearName: string): Observable<AcademicYear> {
    return this.http.post<AcademicYear>(`${this.apiUrl}api/v1/academic-years/${id}/clone`, { new_name: newYearName });
  }

  // --- Programs / Departments ---
  listPrograms(isActive?: boolean): Observable<Program[]> {
    let url = `${this.apiUrl}api/v1/programs/`;
    if (isActive !== undefined) {
      url += `?is_active=${isActive}`;
    }
    return this.http.get<Program[]>(url);
  }

  getProgram(id: number): Observable<Program> {
    return this.http.get<Program>(`${this.apiUrl}api/v1/programs/${id}`);
  }

  createProgram(program: { name: string }): Observable<Program> {
    return this.http.post<Program>(`${this.apiUrl}api/v1/programs/`, program);
  }

  updateProgram(id: number, program: { name: string }): Observable<Program> {
    return this.http.put<Program>(`${this.apiUrl}api/v1/programs/${id}`, program);
  }

  disableProgram(id: number): Observable<Program> {
    return this.http.delete<Program>(`${this.apiUrl}api/v1/programs/${id}`);
  }

  restoreProgram(id: number): Observable<Program> {
    return this.http.post<Program>(`${this.apiUrl}api/v1/programs/${id}/restore`, {});
  }

  // --- Levels ---
  listLevels(isActive?: boolean): Observable<Level[]> {
    let url = `${this.apiUrl}api/v1/levels/`;
    if (isActive !== undefined) {
      url += `?is_active=${isActive}`;
    }
    return this.http.get<Level[]>(url);
  }

  getLevel(id: number): Observable<Level> {
    return this.http.get<Level>(`${this.apiUrl}api/v1/levels/${id}`);
  }

  createLevel(level: { name: string, order: number }): Observable<Level> {
    return this.http.post<Level>(`${this.apiUrl}api/v1/levels/`, level);
  }

  updateLevel(id: number, level: { name: string, order: number }): Observable<Level> {
    return this.http.put<Level>(`${this.apiUrl}api/v1/levels/${id}`, level);
  }

  disableLevel(id: number): Observable<Level> {
    return this.http.delete<Level>(`${this.apiUrl}api/v1/levels/${id}`);
  }

  restoreLevel(id: number): Observable<Level> {
    return this.http.post<Level>(`${this.apiUrl}api/v1/levels/${id}/restore`, {});
  }

  // --- Semesters ---
  listSemesters(isActive?: boolean): Observable<Semester[]> {
    let url = `${this.apiUrl}api/v1/semesters/`;
    if (isActive !== undefined) {
      url += `?is_active=${isActive}`;
    }
    return this.http.get<Semester[]>(url);
  }

  getSemester(id: number): Observable<Semester> {
    return this.http.get<Semester>(`${this.apiUrl}api/v1/semesters/${id}`);
  }

  createSemester(semester: { name: string, order: number }): Observable<Semester> {
    return this.http.post<Semester>(`${this.apiUrl}api/v1/semesters/`, semester);
  }

  updateSemester(id: number, semester: { name: string, order: number }): Observable<Semester> {
    return this.http.put<Semester>(`${this.apiUrl}api/v1/semesters/${id}`, semester);
  }

  disableSemester(id: number): Observable<Semester> {
    return this.http.delete<Semester>(`${this.apiUrl}api/v1/semesters/${id}`);
  }

  restoreSemester(id: number): Observable<Semester> {
    return this.http.post<Semester>(`${this.apiUrl}api/v1/semesters/${id}/restore`, {});
  }

  // --- Courses ---
  listCourses(params?: {
    year_id?: number;
    program_id?: number;
    level_id?: number;
    semester_id?: number;
    is_active?: boolean;
    page?: number;
    limit?: number;
  }): Observable<{ items: Course[]; total: number } | any> {
    let httpParams = new HttpParams();
    if (params) {
      if (params.year_id !== undefined) httpParams = httpParams.set('year_id', params.year_id);
      if (params.program_id !== undefined) httpParams = httpParams.set('program_id', params.program_id);
      if (params.level_id !== undefined) httpParams = httpParams.set('level_id', params.level_id);
      if (params.semester_id !== undefined) httpParams = httpParams.set('semester_id', params.semester_id);
      if (params.is_active !== undefined) httpParams = httpParams.set('is_active', params.is_active);
      if (params.page !== undefined) httpParams = httpParams.set('page', params.page);
      if (params.limit !== undefined) httpParams = httpParams.set('limit', params.limit);
    }
    return this.http.get<any>(`${this.apiUrl}api/v1/courses/`, { params: httpParams });
  }

  getCourse(id: number): Observable<Course> {
    return this.http.get<Course>(`${this.apiUrl}api/v1/courses/${id}`);
  }

  createCourse(course: {
    name: string;
    code: string | null;
    academic_year_id: number;
    program_id: number;
    level_id: number;
    semester_id: number;
  }): Observable<Course> {
    return this.http.post<Course>(`${this.apiUrl}api/v1/courses/`, course);
  }

  updateCourse(id: number, course: {
    name: string;
    code: string | null;
    academic_year_id: number;
    program_id: number;
    level_id: number;
    semester_id: number;
  }): Observable<Course> {
    return this.http.put<Course>(`${this.apiUrl}api/v1/courses/${id}`, course);
  }

  disableCourse(id: number): Observable<Course> {
    return this.http.delete<Course>(`${this.apiUrl}api/v1/courses/${id}`);
  }

  restoreCourse(id: number): Observable<Course> {
    return this.http.post<Course>(`${this.apiUrl}api/v1/courses/${id}/restore`, {});
  }

  // --- Users ---
  listUsers(params?: {
    is_active?: boolean;
    page?: number;
    limit?: number;
  }): Observable<{ items: User[]; total: number }> {
    let httpParams = new HttpParams();
    if (params) {
      if (params.is_active !== undefined) httpParams = httpParams.set('is_active', params.is_active);
      if (params.page !== undefined) httpParams = httpParams.set('page', params.page);
      if (params.limit !== undefined) httpParams = httpParams.set('limit', params.limit);
    }
    return this.http.get<{ items: User[]; total: number }>(`${this.apiUrl}api/v1/users/`, { params: httpParams });
  }

  getUser(id: number): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}api/v1/users/${id}`);
  }

  createUser(user: {
    email: string;
    full_name: string;
    role: string;
    password?: string;
  }): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}api/v1/users/`, user);
  }

  updateUser(id: number, user: {
    email?: string;
    full_name?: string;
    role?: string;
    is_active?: boolean;
  }): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}api/v1/users/${id}`, user);
  }

  deleteUser(id: number): Observable<User> {
    return this.http.delete<User>(`${this.apiUrl}api/v1/users/${id}`);
  }

  restoreUser(id: number): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}api/v1/users/${id}/restore`, {});
  }

  resetPassword(id: number, data: { new_password?: string }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}api/v1/users/${id}/reset-password`, data);
  }

  // --- Course Assignments ---
  listAssignments(params?: {
    course_id?: number;
    doctor_id?: number;
    academic_year_id?: number;
    is_active?: boolean;
    page?: number;
    limit?: number;
  }): Observable<{ items: CourseAssignment[]; total: number }> {
    let httpParams = new HttpParams();
    if (params) {
      if (params.course_id !== undefined) httpParams = httpParams.set('course_id', params.course_id);
      if (params.doctor_id !== undefined) httpParams = httpParams.set('doctor_id', params.doctor_id);
      if (params.academic_year_id !== undefined) httpParams = httpParams.set('academic_year_id', params.academic_year_id);
      if (params.is_active !== undefined) httpParams = httpParams.set('is_active', params.is_active);
      if (params.page !== undefined) httpParams = httpParams.set('page', params.page);
      if (params.limit !== undefined) httpParams = httpParams.set('limit', params.limit);
    }
    return this.http.get<{ items: CourseAssignment[]; total: number }>(`${this.apiUrl}api/v1/course-assignments/`, { params: httpParams });
  }

  getAssignment(id: number): Observable<CourseAssignment> {
    return this.http.get<CourseAssignment>(`${this.apiUrl}api/v1/course-assignments/${id}`);
  }

  bulkAssignDoctors(assignments: { doctor_id: number; course_id: number }[]): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}api/v1/course-assignments/bulk`, { assignments });
  }

  reassignCourse(courseId: number, newDoctorId: number): Observable<CourseAssignment> {
    return this.http.post<CourseAssignment>(`${this.apiUrl}api/v1/course-assignments/reassign`, {
      course_id: courseId,
      new_doctor_id: newDoctorId
    });
  }

  assignDoctor(assignment: {
    doctor_id: number;
    course_id: number;
    academic_year_id?: number;
  }): Observable<CourseAssignment> {
    return this.http.post<CourseAssignment>(`${this.apiUrl}api/v1/course-assignments/`, assignment);
  }

  deactivateAssignment(id: number): Observable<CourseAssignment> {
    return this.http.delete<CourseAssignment>(`${this.apiUrl}api/v1/course-assignments/${id}`);
  }

  reactivateAssignment(id: number): Observable<CourseAssignment> {
    return this.http.post<CourseAssignment>(`${this.apiUrl}api/v1/course-assignments/${id}/reactivate`, {});
  }

  // --- Templates ---
  uploadTemplate(file: File, name: string, description: string, academicYearId?: number): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('name', name);
    formData.append('description', description);
    if (academicYearId !== undefined && academicYearId !== null) {
      formData.append('academic_year_id', academicYearId.toString());
    }
    return this.http.post<any>(`${this.apiUrl}api/v1/templates/`, formData);
  }

  listTemplates(params?: { academic_year_id?: number; is_active?: boolean }): Observable<{ items: TemplateResponse[]; total: number } | any> {
    let httpParams = new HttpParams();
    if (params) {
      if (params.academic_year_id !== undefined) httpParams = httpParams.set('academic_year_id', params.academic_year_id);
      if (params.is_active !== undefined) httpParams = httpParams.set('is_active', params.is_active);
    }
    return this.http.get<any>(`${this.apiUrl}api/v1/templates/`, { params: httpParams });
  }

  getTemplate(id: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}api/v1/templates/${id}`);
  }

  updateTemplate(id: number, data: { name: string; description: string }): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}api/v1/templates/${id}`, data);
  }

  deleteTemplate(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}api/v1/templates/${id}`);
  }

  restoreTemplate(id: number): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}api/v1/templates/${id}/restore`, {});
  }

  getTemplateDownloadUrl(id: number): string {
    return `${this.apiUrl}api/v1/templates/${id}/download`;
  }

  downloadTemplate(id: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}api/v1/templates/${id}/download`, { responseType: 'blob' });
  }
}
