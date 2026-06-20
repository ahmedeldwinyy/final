export enum UserRole {
  ADMIN = 'admin',
  DOCTOR = 'doctor',
  QUALITY_SUPERVISOR = 'quality_supervisor'
}

export enum AcademicFileType {
  QUIZ = 'quiz',
  SOLVED_QUIZ = 'solved_quiz',
  MIDTERM = 'midterm',
  SOLVED_MIDTERM = 'solved_midterm',
  FINAL = 'final',
  SOLVED_FINAL = 'solved_final',
  ASSIGNMENT = 'assignment',
  SOLVED_ASSIGNMENT = 'solved_assignment',
  COURSE_SPEC = 'course_spec',
  COURSE_REPORT = 'course_report',
  SURVEY = 'survey',
  GRADE_DISTRIBUTION = 'grade_distribution',
  ILO_MATRIX = 'ilo_matrix'
}

export enum ReviewStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected'
}

export interface AcademicYear {
  id: number;
  name: string;
  is_active: boolean;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface Program {
  id: number;
  name: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Level {
  id: number;
  name: string;
  order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Semester {
  id: number;
  name: string;
  order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Course {
  id: number;
  name: string;
  code: string | null;
  academic_year_id: number;
  program_id: number;
  level_id: number;
  semester_id: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  must_change_password: boolean;
  created_at: string;
  updated_at: string;
}

export interface CourseAssignment {
  id: number;
  doctor_id: number;
  course_id: number;
  is_active: boolean;
  assigned_at: string;
  doctor: User | null;
  course: Course | null;
  /** Nested objects returned by /api/v1/my/courses/ */
  academic_year?: AcademicYear | null;
  program?: Program | null;
  level?: Level | null;
  semester?: Semester | null;
}

export interface AcademicFile {
  id: number;
  course_assignment_id: number;
  file_type: AcademicFileType;
  original_filename: string;
  file_size: number;
  mime_type: string;
  status: ReviewStatus;
  version: number;
  is_active: boolean;
  uploaded_at: string;
  reviewed_at: string | null;
  review_feedback: string | null;
  uploader: User | null;
  reviewer: User | null;
  assignment: CourseAssignment | null;
}

export interface TemplateResponse {
  id: number;
  name: string;
  description: string | null;
  academic_year_id: number | null;
  original_filename: string;
  file_size: number;
  mime_type: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  uploader: User | null;
  academic_year: AcademicYear | null;
}

export interface AdminOverview {
  active_year: AcademicYear | null;
  total_users: number;
  total_doctors: number;
  total_courses: number;
  pending_reviews: number;
}

export interface AdminStructureSummary {
  programs_count: number;
  levels_count: number;
  semesters_count: number;
  courses_count: number;
  rejected_count?: number;
  missing_count?: number;
}

export interface DoctorOverview {
  assigned_courses: number;
  approved_progress_pct: number;
  uploaded_files: number;
  approved_files: number;
  pending_files: number;
  rejected_files: number;
  missing_files: number;
}

export interface QualityOverview {
  pending_reviews: number;
  approved_today: number;
  rejected_today: number;
  active_year_approved_progress_pct: number;
  total_courses: number;
  total_doctors: number;
}

export interface CourseProgressItem {
  course_id: number;
  course_name: string;
  doctor_name: string;
  approved: number;
  missing: number;
  pending: number;
  rejected: number;
  approved_progress_pct: number;
}

export interface DoctorProgressItem {
  doctor_id: number;
  doctor_name: string;
  total_courses: number;
  approved: number;
  missing: number;
  pending: number;
  rejected: number;
  approved_progress_pct: number;
}

export interface ProgramProgressItem {
  program_id: number;
  program_name: string;
  total_courses: number;
  approved: number;
  missing: number;
  pending: number;
  rejected: number;
  approved_progress_pct: number;
}

export interface MissingFileItem {
  course_assignment_id: number;
  file_type: AcademicFileType;
  doctor: User | null;
  course: Course | null;
}

export interface ChecklistItem {
  file_type: AcademicFileType;
  status: 'approved' | 'pending' | 'rejected' | 'missing';
  file_id: number | null;
  version: number | null;
  uploaded_at: string | null;
  reviewed_at: string | null;
  review_feedback: string | null;
}

export interface CourseChecklist {
  course_assignment_id: number;
  total: number;
  items: ChecklistItem[];
}

export interface KBDocument {
  id: number;
  original_filename: string;
  file_type: string;
  file_size: number;
  status: string; // 'pending' | 'processing' | 'approved' | 'failed'
  embedding_status: string | null; // 'pending' | 'processing' | 'completed' | 'failed'
  embedding_error: string | null;
  content_markdown?: string;
  chunks_count?: number;
  created_at: string;
  updated_at: string;
}

export interface KBDocumentStats {
  total: number;
  pending: number;
  approved: number;
  completed: number;
  embedding_failed: number;
}
