import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { DoctorService } from '../../../Services/doctor.service';
import { AdminService } from '../../../Services/admin.service';
import { AlertService } from '../../../Services/alert.service';
import { CourseAssignment, AcademicYear, Program, Level, Semester } from '../../../Models/api-models';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-my-courses',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="mb-10">
      <h1 class="font-manrope text-3xl font-bold text-text-dark">My Courses</h1>
      <p class="text-text-gray mt-1">Select a course to view details and upload required files.</p>
    </div>

    <!-- Loading -->
    <div *ngIf="isLoading()" class="py-12 flex justify-center">
      <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
    </div>

    <!-- No Courses -->
    <div *ngIf="!isLoading() && assignments().length === 0" class="py-12 text-center text-text-gray">
      No courses currently assigned.
    </div>

    <!-- Courses Grid -->
    <div *ngIf="!isLoading() && assignments().length > 0">
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        <div *ngFor="let ass of assignments()"
             (click)="navigateToCourse(ass.id)"
             class="relative bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-250 cursor-pointer group flex flex-col overflow-hidden">

          <!-- Colored top accent -->
          <div class="h-1 w-full bg-gradient-to-r from-blue-500 to-indigo-500 group-hover:from-primary group-hover:to-indigo-600 transition-all duration-300"></div>

          <!-- Header -->
          <div class="px-5 pt-5 pb-4">
            <div class="flex items-start justify-between gap-2 mb-4">
              <div class="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 group-hover:bg-primary group-hover:text-white transition-all duration-200 shrink-0">
                <span class="material-symbols-outlined text-[22px]">menu_book</span>
              </div>
              <span class="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2.5 py-1 rounded-full border border-emerald-200">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block"></span>
                Active
              </span>
            </div>
            <h2 class="font-bold text-base text-slate-800 leading-tight mb-1 line-clamp-2">{{ ass.course?.name || 'Unknown Course' }}</h2>
            <span class="inline-block bg-slate-100 text-slate-500 text-[11px] font-mono font-bold px-2 py-0.5 rounded">
              {{ ass.course?.code || 'NO CODE' }}
            </span>
          </div>

          <!-- Meta grid -->
          <div class="px-5 pb-4 grid grid-cols-2 gap-3 flex-1">
            <!-- Academic Year -->
            <div class="bg-blue-50/60 rounded-xl p-3 border border-blue-100/80">
              <p class="text-[9px] font-bold text-blue-400 uppercase tracking-widest mb-1">Acad. Year</p>
              <p class="text-xs font-bold text-slate-700 truncate leading-tight" [title]="resolveYear(ass)">{{ resolveYear(ass) }}</p>
            </div>
            <!-- Program -->
            <div class="bg-indigo-50/60 rounded-xl p-3 border border-indigo-100/80">
              <p class="text-[9px] font-bold text-indigo-400 uppercase tracking-widest mb-1">Program</p>
              <p class="text-xs font-bold text-slate-700 truncate leading-tight" [title]="resolveProgram(ass)">{{ resolveProgram(ass) }}</p>
            </div>
            <!-- Level -->
            <div class="bg-amber-50/60 rounded-xl p-3 border border-amber-100/80">
              <p class="text-[9px] font-bold text-amber-500 uppercase tracking-widest mb-1">Level</p>
              <p class="text-xs font-bold text-slate-700 truncate leading-tight" [title]="resolveLevel(ass)">{{ resolveLevel(ass) }}</p>
            </div>
            <!-- Semester -->
            <div class="bg-emerald-50/60 rounded-xl p-3 border border-emerald-100/80">
              <p class="text-[9px] font-bold text-emerald-500 uppercase tracking-widest mb-1">Semester</p>
              <p class="text-xs font-bold text-slate-700 truncate leading-tight" [title]="resolveSemester(ass)">{{ resolveSemester(ass) }}</p>
            </div>
          </div>

          <!-- Footer -->
          <div class="px-5 pb-4">
            <div class="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-50 border border-slate-200 group-hover:bg-primary group-hover:border-primary group-hover:text-white text-slate-500 font-semibold text-xs transition-all duration-200">
              <span>Open Checklist</span>
              <span class="material-symbols-outlined text-[15px] group-hover:translate-x-0.5 transition-transform">arrow_forward</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class DoctorMyCoursesComponent implements OnInit {
  private doctorService = inject(DoctorService);
  private adminService = inject(AdminService);
  private alertService = inject(AlertService);
  private router = inject(Router);

  assignments = signal<CourseAssignment[]>([]);
  isLoading = signal<boolean>(true);

  // Lookup maps: id → name
  private yearMap = new Map<number, string>();
  private programMap = new Map<number, string>();
  private levelMap = new Map<number, string>();
  private semesterMap = new Map<number, string>();

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.isLoading.set(true);
    forkJoin({
      courses: this.doctorService.listMyCourses(),
      years: this.adminService.listAcademicYears(true),
      programs: this.adminService.listPrograms(),
      levels: this.adminService.listLevels(),
      semesters: this.adminService.listSemesters()
    }).subscribe({
      next: ({ courses, years, programs, levels, semesters }) => {
        (years as AcademicYear[]).forEach(y => this.yearMap.set(y.id, y.name));
        (programs as Program[]).forEach(p => this.programMap.set(p.id, p.name));
        (levels as Level[]).forEach(l => this.levelMap.set(l.id, l.name));
        (semesters as Semester[]).forEach(s => this.semesterMap.set(s.id, s.name));
        this.assignments.set(courses);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to load assigned courses.', 'danger');
      }
    });
  }

  resolveYear(ass: CourseAssignment): string {
    const id = ass.course?.academic_year_id;
    return id ? (this.yearMap.get(id) ?? 'N/A') : 'N/A';
  }

  resolveProgram(ass: CourseAssignment): string {
    const id = ass.course?.program_id;
    return id ? (this.programMap.get(id) ?? 'N/A') : 'N/A';
  }

  resolveLevel(ass: CourseAssignment): string {
    const id = ass.course?.level_id;
    return id ? (this.levelMap.get(id) ?? 'N/A') : 'N/A';
  }

  resolveSemester(ass: CourseAssignment): string {
    const id = ass.course?.semester_id;
    return id ? (this.semesterMap.get(id) ?? 'N/A') : 'N/A';
  }

  navigateToCourse(assignmentId: number): void {
    this.router.navigate(['/doctor-dashboard/course-details'], { queryParams: { id: assignmentId } });
  }
}
