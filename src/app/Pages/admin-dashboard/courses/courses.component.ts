import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataTableComponent, TableColumn } from '../../../Components/ui/data-table/data-table.component';
import { ModalComponent } from '../../../Components/ui/modal/modal.component';
import { AdminService } from '../../../Services/admin.service';
import { AlertService } from '../../../Services/alert.service';
import { Course, AcademicYear, Program, Level, Semester } from '../../../Models/api-models';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-courses',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent, ModalComponent],
  template: `
    <div class="mb-10 flex justify-between items-center">
      <div>
        <h1 class="font-manrope text-3xl font-bold text-text-dark">Courses</h1>
        <p class="text-text-gray mt-1">Manage curriculum and courses.</p>
      </div>
      <div class="flex items-center gap-3">
        <!-- Toggle active/disabled -->
        <button (click)="showDisabled.set(!showDisabled())" 
                [ngClass]="showDisabled() ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100' : 'bg-slate-50 border-ui-border text-text-dark hover:bg-slate-100'"
                class="flex items-center gap-2 px-4 py-2 border rounded-lg text-sm font-semibold transition-colors">
          <span class="material-symbols-outlined text-lg">{{ showDisabled() ? 'check_circle' : 'archive' }}</span>
          {{ showDisabled() ? 'View Active' : 'View Disabled' }}
        </button>

        <button (click)="openCreateModal()" class="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors shadow-sm">
          <span class="material-symbols-outlined text-lg">add</span>
          Add Course
        </button>
      </div>
    </div>

    <!-- Loading -->
    <div *ngIf="isLoading()" class="py-12 flex justify-center">
      <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
    </div>

    <!-- Data Table -->
    <app-data-table *ngIf="!isLoading()"
      [columns]="columns" 
      [data]="data()"
      (actionClicked)="onActionClicked($event)">
    </app-data-table>

    <!-- Create Course Modal -->
    <app-modal [isOpen]="isCreateModalOpen()" title="Add New Course" (close)="isCreateModalOpen.set(false)">
      <div class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-text-dark mb-1">Course Name</label>
          <input type="text" [(ngModel)]="courseName" placeholder="e.g. Data Structures"
            class="w-full px-4 py-2 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20"/>
        </div>
        <div>
          <label class="block text-sm font-medium text-text-dark mb-1">Course Code</label>
          <input type="text" [(ngModel)]="courseCode" placeholder="e.g. CS201"
            class="w-full px-4 py-2 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20"/>
        </div>
        <div>
          <label class="block text-sm font-medium text-text-dark mb-1">Academic Year</label>
          <select [(ngModel)]="selectedYearId" class="w-full px-4 py-2 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20">
            <option [ngValue]="null">Select Academic Year...</option>
            <option *ngFor="let year of years()" [ngValue]="year.id">{{ year.name }}</option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-text-dark mb-1">Program</label>
          <select [(ngModel)]="selectedDeptId" class="w-full px-4 py-2 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20">
            <option [ngValue]="null">Select Program...</option>
            <option *ngFor="let dept of departments()" [ngValue]="dept.id">{{ dept.name }}</option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-text-dark mb-1">Academic Level</label>
          <select [(ngModel)]="selectedLevelId" class="w-full px-4 py-2 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20">
            <option [ngValue]="null">Select Level...</option>
            <option *ngFor="let lvl of levels()" [ngValue]="lvl.id">{{ lvl.name }}</option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-text-dark mb-1">Semester</label>
          <select [(ngModel)]="selectedSemesterId" class="w-full px-4 py-2 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20">
            <option [ngValue]="null">Select Semester...</option>
            <option *ngFor="let sem of semesters()" [ngValue]="sem.id">{{ sem.name }}</option>
          </select>
        </div>
      </div>
      <div modal-footer class="flex gap-2 w-full justify-end">
        <button (click)="isCreateModalOpen.set(false)" class="px-4 py-2 text-text-gray font-medium hover:bg-slate-200 rounded-lg transition-colors">Cancel</button>
        <button (click)="createCourse()" [disabled]="!courseName || !selectedYearId || !selectedDeptId || !selectedLevelId || !selectedSemesterId"
                class="px-4 py-2 bg-primary text-white font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50">Add</button>
      </div>
    </app-modal>

    <!-- Manage Course Modal -->
    <app-modal [isOpen]="isManageModalOpen()" title="Manage Course" (close)="isManageModalOpen.set(false)">
      <div class="space-y-4" *ngIf="selectedCourse()">
        <div class="p-4 bg-slate-50 rounded-lg border border-ui-border space-y-1">
          <p class="text-sm font-bold text-text-dark">Course: <span class="font-normal text-text-gray">{{ selectedCourse()?.name }} ({{ selectedCourse()?.code || 'No Code' }})</span></p>
          <p class="text-sm font-bold text-text-dark">Academic Year: <span class="font-normal text-text-gray">{{ selectedCourse()?.academic_year }}</span></p>
          <p class="text-sm font-bold text-text-dark">Program: <span class="font-normal text-text-gray">{{ selectedCourse()?.department }}</span></p>
          <p class="text-sm font-bold text-text-dark">Level: <span class="font-normal text-text-gray">{{ selectedCourse()?.level }}</span></p>
          <p class="text-sm font-bold text-text-dark">Semester: <span class="font-normal text-text-gray">{{ selectedCourse()?.semester }}</span></p>
          <p class="text-sm font-bold text-text-dark">Created At: <span class="font-normal text-text-gray">{{ selectedCourse()?.created_at_fmt }}</span></p>
          <p class="text-sm font-bold text-text-dark">Last Updated: <span class="font-normal text-text-gray">{{ selectedCourse()?.updated_at_fmt }}</span></p>
          <p class="text-sm font-bold text-text-dark mt-2">Status: 
            <span class="px-2 py-0.5 rounded text-xs font-semibold"
                  [ngClass]="selectedCourse()?.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'">
              {{ selectedCourse()?.status }}
            </span>
          </p>
        </div>

        <!-- Edit Form Section -->
        <div class="border-t border-ui-border pt-4 space-y-3">
          <h4 class="font-bold text-sm text-text-dark">Update Course Details</h4>
          <div>
            <label class="block text-xs font-medium text-text-gray mb-1">Course Name</label>
            <input type="text" [(ngModel)]="editCourseName" placeholder="e.g. Data Structures"
              class="w-full px-3 py-1.5 rounded-lg border border-ui-border text-sm bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20"/>
          </div>
          <div>
            <label class="block text-xs font-medium text-text-gray mb-1">Course Code</label>
            <input type="text" [(ngModel)]="editCourseCode" placeholder="e.g. CS201"
              class="w-full px-3 py-1.5 rounded-lg border border-ui-border text-sm bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20"/>
          </div>
          <div>
            <label class="block text-xs font-medium text-text-gray mb-1">Academic Year</label>
            <select [(ngModel)]="editCourseYearId" class="w-full px-3 py-1.5 rounded-lg border border-ui-border text-sm bg-slate-50">
              <option *ngFor="let year of years()" [ngValue]="year.id">{{ year.name }}</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-text-gray mb-1">Program</label>
            <select [(ngModel)]="editCourseDeptId" class="w-full px-3 py-1.5 rounded-lg border border-ui-border text-sm bg-slate-50">
              <option *ngFor="let dept of departments()" [ngValue]="dept.id">{{ dept.name }}</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-text-gray mb-1">Academic Level</label>
            <select [(ngModel)]="editCourseLevelId" class="w-full px-3 py-1.5 rounded-lg border border-ui-border text-sm bg-slate-50">
              <option *ngFor="let lvl of levels()" [ngValue]="lvl.id">{{ lvl.name }}</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-text-gray mb-1">Semester</label>
            <select [(ngModel)]="editCourseSemesterId" class="w-full px-3 py-1.5 rounded-lg border border-ui-border text-sm bg-slate-50">
              <option *ngFor="let sem of semesters()" [ngValue]="sem.id">{{ sem.name }}</option>
            </select>
          </div>
          <button (click)="updateCourse()" [disabled]="!editCourseName || !editCourseYearId || !editCourseDeptId || !editCourseLevelId || !editCourseSemesterId"
                  class="px-4 py-1.5 bg-primary text-white text-xs font-bold rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50">
            Save Course
          </button>
        </div>

        <div class="flex flex-col gap-2 pt-2 border-t border-ui-border">
          <button *ngIf="selectedCourse()?.is_active" (click)="toggleCourseStatus(false)"
                  class="w-full py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2">
            <span class="material-symbols-outlined text-lg">block</span> Disable Course
          </button>
          <button *ngIf="!selectedCourse()?.is_active" (click)="toggleCourseStatus(true)"
                  class="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2">
            <span class="material-symbols-outlined text-lg">restore</span> Restore Course
          </button>
        </div>
      </div>
      <div modal-footer class="flex gap-2 w-full justify-end">
        <button (click)="isManageModalOpen.set(false)" class="px-4 py-2 text-text-gray font-medium hover:bg-slate-200 rounded-lg transition-colors">Close</button>
      </div>
    </app-modal>
  `
})
export class AdminCoursesComponent implements OnInit {
  private adminService = inject(AdminService);
  private alertService = inject(AlertService);

  columns: TableColumn[] = [
    { key: 'name', label: 'Course Name' },
    { key: 'code', label: 'Code' },
    { key: 'academic_year', label: 'Academic Year' },
    { key: 'department', label: 'Program' },
    { key: 'level', label: 'Level' },
    { key: 'semester', label: 'Semester' },
    { key: 'status', label: 'Status', type: 'badge' },
    { key: 'actions', label: 'Actions', type: 'action', actionIcon: 'settings' }
  ];

  allCourses = signal<any[]>([]);
  showDisabled = signal<boolean>(false);
  isLoading = signal<boolean>(true);

  // Lists
  years = signal<AcademicYear[]>([]);
  departments = signal<Program[]>([]);
  levels = signal<Level[]>([]);
  semesters = signal<Semester[]>([]);

  // Modals status
  isCreateModalOpen = signal(false);
  isManageModalOpen = signal(false);

  // Form states
  courseName = '';
  courseCode = '';
  selectedYearId: number | null = null;
  selectedDeptId: number | null = null;
  selectedLevelId: number | null = null;
  selectedSemesterId: number | null = null;
  selectedCourse = signal<any | null>(null);

  // Edit states
  editCourseName = '';
  editCourseCode = '';
  editCourseYearId: number | null = null;
  editCourseDeptId: number | null = null;
  editCourseLevelId: number | null = null;
  editCourseSemesterId: number | null = null;

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.isLoading.set(true);
    forkJoin({
      coursesActive: this.adminService.listCourses({ is_active: true }),
      coursesInactive: this.adminService.listCourses({ is_active: false }),
      years: this.adminService.listAcademicYears(true),
      activeDepts: this.adminService.listPrograms(true),
      inactiveDepts: this.adminService.listPrograms(false),
      activeLevels: this.adminService.listLevels(true),
      inactiveLevels: this.adminService.listLevels(false),
      activeSemesters: this.adminService.listSemesters(true),
      inactiveSemesters: this.adminService.listSemesters(false)
    }).subscribe({
      next: (res) => {
        const allDepts = [...res.activeDepts, ...res.inactiveDepts];
        const allLevels = [...res.activeLevels, ...res.inactiveLevels];
        const allSemesters = [...res.activeSemesters, ...res.inactiveSemesters];

        this.years.set(res.years);
        this.departments.set(res.activeDepts); // Dropdown options should only show active programs
        this.levels.set(res.activeLevels); // Dropdown options should only show active levels
        this.semesters.set(res.activeSemesters); // Dropdown options should only show active semesters

        // Resolve IDs to names
        const activeCourses = Array.isArray(res.coursesActive) ? res.coursesActive : (res.coursesActive.items || []);
        const inactiveCourses = Array.isArray(res.coursesInactive) ? res.coursesInactive : (res.coursesInactive.items || []);
        const rawCourses = [...activeCourses, ...inactiveCourses];

        const mapped = rawCourses.map((c: Course) => {
          const y = res.years.find(x => x.id === c.academic_year_id);
          const d = allDepts.find(x => x.id === c.program_id);
          const l = allLevels.find(x => x.id === c.level_id);
          const s = allSemesters.find(x => x.id === c.semester_id);

          return {
            id: c.id,
            name: c.name,
            code: c.code || '-',
            academic_year: y ? y.name : 'Unknown',
            department: d ? d.name : 'Unknown',
            level: l ? l.name : 'Unknown',
            semester: s ? s.name : 'Unknown',
            academic_year_id: c.academic_year_id,
            program_id: c.program_id,
            level_id: c.level_id,
            semester_id: c.semester_id,
            created_at_fmt: new Date(c.created_at).toLocaleString(),
            updated_at_fmt: c.updated_at ? new Date(c.updated_at).toLocaleString() : 'N/A',
            status: c.is_active ? 'Active' : 'Disabled',
            is_active: c.is_active
          };
        });

        this.allCourses.set(mapped);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to load courses data.', 'danger');
      }
    });
  }

  data() {
    return this.allCourses().filter(c => c.is_active === !this.showDisabled());
  }

  openCreateModal(): void {
    this.courseName = '';
    this.courseCode = '';
    // Auto-select active academic year if possible
    const activeYear = this.years().find(y => y.is_active);
    this.selectedYearId = activeYear ? activeYear.id : null;
    this.selectedDeptId = null;
    this.selectedLevelId = null;
    this.selectedSemesterId = null;
    this.isCreateModalOpen.set(true);
  }

  createCourse(): void {
    if (!this.courseName || !this.selectedYearId || !this.selectedDeptId || !this.selectedLevelId || !this.selectedSemesterId) return;

    this.adminService.createCourse({
      name: this.courseName,
      code: this.courseCode ? this.courseCode : null,
      academic_year_id: this.selectedYearId,
      program_id: this.selectedDeptId,
      level_id: this.selectedLevelId,
      semester_id: this.selectedSemesterId
    }).subscribe({
      next: () => {
        this.isCreateModalOpen.set(false);
        this.loadData();
        this.alertService.showAlert('Course created successfully!', 'success');
      },
      error: (err) => {
        const errMsg = err?.error?.detail || 'Failed to create course.';
        this.alertService.showAlert(errMsg, 'danger');
      }
    });
  }

  onActionClicked(event: { action: string, row: any }): void {
    this.selectedCourse.set(event.row);
    this.editCourseName = event.row.name;
    this.editCourseCode = event.row.code === '-' ? '' : event.row.code;
    this.editCourseYearId = event.row.academic_year_id;
    this.editCourseDeptId = event.row.program_id;
    this.editCourseLevelId = event.row.level_id;
    this.editCourseSemesterId = event.row.semester_id;
    this.isManageModalOpen.set(true);
  }

  updateCourse(): void {
    const course = this.selectedCourse();
    if (!course || !this.editCourseName || !this.editCourseYearId || !this.editCourseDeptId || !this.editCourseLevelId || !this.editCourseSemesterId) return;

    this.adminService.updateCourse(course.id, {
      name: this.editCourseName,
      code: this.editCourseCode ? this.editCourseCode : null,
      academic_year_id: this.editCourseYearId,
      program_id: this.editCourseDeptId,
      level_id: this.editCourseLevelId,
      semester_id: this.editCourseSemesterId
    }).subscribe({
      next: () => {
        this.isManageModalOpen.set(false);
        this.loadData();
        this.alertService.showAlert('Course updated successfully!', 'success');
      },
      error: (err) => {
        const errMsg = err?.error?.detail || 'Failed to update course.';
        this.alertService.showAlert(errMsg, 'danger');
      }
    });
  }

  toggleCourseStatus(activate: boolean): void {
    const course = this.selectedCourse();
    if (!course) return;

    if (!activate && !confirm(`Are you sure you want to disable course "${course.name}"?`)) return;

    const req = activate
      ? this.adminService.restoreCourse(course.id)
      : this.adminService.disableCourse(course.id);

    req.subscribe({
      next: () => {
        this.isManageModalOpen.set(false);
        this.loadData();
        this.alertService.showAlert(activate ? 'Course restored successfully!' : 'Course disabled successfully!', 'success');
      },
      error: (err) => {
        const errMsg = err?.error?.detail || `Failed to ${activate ? 'restore' : 'disable'} course.`;
        this.alertService.showAlert(errMsg, 'danger');
      }
    });
  }
}
