import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataTableComponent, TableColumn } from '../../../Components/ui/data-table/data-table.component';
import { ModalComponent } from '../../../Components/ui/modal/modal.component';
import { AdminService } from '../../../Services/admin.service';
import { AlertService } from '../../../Services/alert.service';
import { CourseAssignment, User, Course, AcademicYear, Program, Level, Semester } from '../../../Models/api-models';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-assignments',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent, ModalComponent],
  template: `
    <div class="mb-10 flex justify-between items-center">
      <div>
        <h1 class="font-manrope text-3xl font-bold text-text-dark">Course Assignments</h1>
        <p class="text-text-gray mt-1">Assign doctors to their respective courses.</p>
      </div>
      <div class="flex items-center gap-3">
        <!-- Toggle active/disabled -->
        <button (click)="showDisabled.set(!showDisabled())" 
                [ngClass]="showDisabled() ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100' : 'bg-slate-50 border-ui-border text-text-dark hover:bg-slate-100'"
                class="flex items-center gap-2 px-4 py-2 border rounded-lg text-sm font-semibold transition-colors">
          <span class="material-symbols-outlined text-lg">{{ showDisabled() ? 'check_circle' : 'archive' }}</span>
          {{ showDisabled() ? 'View Active' : 'View Disabled' }}
        </button>

        <button (click)="openBulkModal()" class="flex items-center gap-2 px-4 py-2 border border-ui-border rounded-lg text-sm font-semibold text-text-dark hover:bg-slate-50 transition-colors">
          <span class="material-symbols-outlined text-lg">grid_on</span>
          Bulk Assign
        </button>

        <button (click)="openCreateModal()" class="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors shadow-sm">
          <span class="material-symbols-outlined text-lg">assignment_ind</span>
          Assign Doctor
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

    <!-- Create Assignment Modal -->
    <app-modal [isOpen]="isCreateModalOpen()" title="Assign Doctor to Course" (close)="isCreateModalOpen.set(false)">
      <div class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-text-dark mb-1">Academic Year</label>
          <select [(ngModel)]="selectedYearId" class="w-full px-4 py-2 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20">
            <option [ngValue]="null">Select Year...</option>
            <option *ngFor="let year of years" [ngValue]="year.id">{{ year.name }}</option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-text-dark mb-1">Doctor</label>
          <select [(ngModel)]="selectedDoctorId" class="w-full px-4 py-2 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20">
            <option [ngValue]="null">Select Doctor...</option>
            <option *ngFor="let doc of doctors" [ngValue]="doc.id">{{ doc.full_name }}</option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-text-dark mb-1">Course</label>
          <select [(ngModel)]="selectedCourseId" class="w-full px-4 py-2 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20">
            <option [ngValue]="null">Select Course...</option>
            <option *ngFor="let course of courses" [ngValue]="course.id">{{ course.name }} ({{ course.code || '-' }})</option>
          </select>
        </div>
      </div>
      <div modal-footer class="flex gap-2 w-full justify-end">
        <button (click)="isCreateModalOpen.set(false)" class="px-4 py-2 text-text-gray font-medium hover:bg-slate-200 rounded-lg transition-colors">Cancel</button>
        <button (click)="assignDoctor()" [disabled]="!selectedDoctorId || !selectedCourseId || !selectedYearId"
                class="px-4 py-2 bg-primary text-white font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50">Assign</button>
      </div>
    </app-modal>

    <!-- Bulk Assign Modal -->
    <app-modal [isOpen]="isBulkModalOpen()" title="Bulk Assign Doctors" (close)="isBulkModalOpen.set(false)">
      <div class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-text-dark mb-1">Select Doctor</label>
          <select [(ngModel)]="bulkDoctorId" class="w-full px-4 py-2 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20">
            <option [ngValue]="null">Choose Doctor...</option>
            <option *ngFor="let doc of doctors" [ngValue]="doc.id">{{ doc.full_name }}</option>
          </select>
        </div>

        <div class="border-t border-ui-border pt-4">
          <p class="font-semibold text-sm text-text-dark mb-2">Filter Courses</p>
          <div class="grid grid-cols-2 gap-2 mb-3">
            <div>
              <label class="block text-xs font-medium text-text-gray mb-1">Academic Year</label>
              <select [(ngModel)]="bulkFilterYearId" class="w-full px-3 py-1.5 rounded-lg border border-ui-border bg-slate-50 text-xs">
                <option [ngValue]="null">All Years</option>
                <option *ngFor="let year of years" [ngValue]="year.id">{{ year.name }}</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-medium text-text-gray mb-1">Program</label>
              <select [(ngModel)]="bulkFilterProgramId" class="w-full px-3 py-1.5 rounded-lg border border-ui-border bg-slate-50 text-xs">
                <option [ngValue]="null">All Programs</option>
                <option *ngFor="let prog of programsList" [ngValue]="prog.id">{{ prog.name }}</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-medium text-text-gray mb-1">Level</label>
              <select [(ngModel)]="bulkFilterLevelId" class="w-full px-3 py-1.5 rounded-lg border border-ui-border bg-slate-50 text-xs">
                <option [ngValue]="null">All Levels</option>
                <option *ngFor="let lvl of levelsList" [ngValue]="lvl.id">{{ lvl.name }}</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-medium text-text-gray mb-1">Semester</label>
              <select [(ngModel)]="bulkFilterSemesterId" class="w-full px-3 py-1.5 rounded-lg border border-ui-border bg-slate-50 text-xs">
                <option [ngValue]="null">All Semesters</option>
                <option *ngFor="let sem of semestersList" [ngValue]="sem.id">{{ sem.name }}</option>
              </select>
            </div>
          </div>
        </div>

        <div>
          <label class="block text-sm font-medium text-text-dark mb-1">Select Courses</label>
          <div class="max-h-60 overflow-y-auto border border-ui-border rounded-lg p-2 bg-slate-50 space-y-2">
            <div *ngFor="let c of getFilteredBulkCourses()" class="flex items-center gap-2 p-1.5 hover:bg-slate-100 rounded">
              <input type="checkbox" [value]="c.id" [checked]="isCourseChecked(c.id)" (change)="toggleCourseCheck(c.id)" class="rounded text-primary focus:ring-primary"/>
              <span class="text-sm text-text-dark">{{ c.name }} ({{ c.code || '-' }})</span>
            </div>
            <p *ngIf="getFilteredBulkCourses().length === 0" class="text-center text-xs text-text-gray py-4">No matching active courses found.</p>
          </div>
        </div>
      </div>
      <div modal-footer class="flex gap-2 w-full justify-end">
        <button (click)="isBulkModalOpen.set(false)" class="px-4 py-2 text-text-gray font-medium hover:bg-slate-200 rounded-lg transition-colors">Cancel</button>
        <button (click)="bulkAssign()" [disabled]="!bulkDoctorId || checkedCourseIds.size === 0"
                class="px-4 py-2 bg-primary text-white font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50">Assign Bulk</button>
      </div>
    </app-modal>

    <!-- Manage Assignment Modal -->
    <app-modal [isOpen]="isManageModalOpen()" title="Manage Course Assignment" (close)="isManageModalOpen.set(false)">
      <div class="space-y-4" *ngIf="selectedAssignment()">
        <div class="p-4 bg-slate-50 rounded-lg border border-ui-border space-y-1">
          <p class="text-sm font-bold text-text-dark">Doctor: <span class="font-normal text-text-gray">{{ selectedAssignment()?.doctor }}</span></p>
          <p class="text-sm font-bold text-text-dark">Course: <span class="font-normal text-text-gray">{{ selectedAssignment()?.course }} ({{ selectedAssignment()?.code }})</span></p>
          <p class="text-sm font-bold text-text-dark">Academic Year: <span class="font-normal text-text-gray">{{ selectedAssignment()?.academic_year }}</span></p>
          <p class="text-sm font-bold text-text-dark">Program: <span class="font-normal text-text-gray">{{ selectedAssignment()?.program }}</span></p>
          <p class="text-sm font-bold text-text-dark">Level: <span class="font-normal text-text-gray">{{ selectedAssignment()?.level }}</span></p>
          <p class="text-sm font-bold text-text-dark">Semester: <span class="font-normal text-text-gray">{{ selectedAssignment()?.semester }}</span></p>
          <p class="text-sm font-bold text-text-dark">Assigned At: <span class="font-normal text-text-gray">{{ selectedAssignment()?.assigned_at_fmt }}</span></p>
          <p class="text-sm font-bold text-text-dark mt-2">Status: 
            <span class="px-2 py-0.5 rounded text-xs font-semibold"
                  [ngClass]="selectedAssignment()?.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'">
              {{ selectedAssignment()?.status }}
            </span>
          </p>
        </div>

        <!-- Reassign Section (only if active) -->
        <div class="border-t border-ui-border pt-4 space-y-3" *ngIf="selectedAssignment()?.is_active">
          <h4 class="font-bold text-sm text-text-dark">Reassign Doctor</h4>
          <div class="flex gap-2">
            <select [(ngModel)]="reassignDoctorId" class="flex-1 px-3 py-1.5 rounded-lg border border-ui-border text-sm bg-slate-50">
              <option [ngValue]="null">Select New Doctor...</option>
              <option *ngFor="let doc of doctors" [ngValue]="doc.id">{{ doc.full_name }}</option>
            </select>
            <button (click)="reassignDoctor()" [disabled]="!reassignDoctorId || reassignDoctorId === selectedAssignment()?.doctor_id"
                    class="px-4 py-1.5 bg-primary text-white font-medium rounded-lg hover:bg-blue-700 transition-colors text-sm disabled:opacity-50">
              Reassign
            </button>
          </div>
        </div>

        <div class="flex flex-col gap-2 pt-2 border-t border-ui-border">
          <button *ngIf="selectedAssignment()?.is_active" (click)="deactivateAssignment()"
                  class="w-full py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2">
            <span class="material-symbols-outlined text-lg">block</span> Deactivate Assignment
          </button>
          <button *ngIf="!selectedAssignment()?.is_active" (click)="reactivateAssignment()"
                  class="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2">
            <span class="material-symbols-outlined text-lg">restore</span> Reactivate Assignment
          </button>
        </div>
      </div>
      <div modal-footer class="flex gap-2 w-full justify-end">
        <button (click)="isManageModalOpen.set(false)" class="px-4 py-2 text-text-gray font-medium hover:bg-slate-200 rounded-lg transition-colors">Close</button>
      </div>
    </app-modal>
  `
})
export class AdminAssignmentsComponent implements OnInit {
  private adminService = inject(AdminService);
  private alertService = inject(AlertService);

  columns: TableColumn[] = [
    { key: 'doctor', label: 'Doctor' },
    { key: 'course', label: 'Course' },
    { key: 'code', label: 'Course Code' },
    { key: 'academic_year', label: 'Academic Year' },
    { key: 'program', label: 'Program' },
    { key: 'level', label: 'Level' },
    { key: 'semester', label: 'Semester' },
    { key: 'status', label: 'Status', type: 'badge' },
    { key: 'actions', label: 'Actions', type: 'action', actionIcon: 'settings' }
  ];

  allAssignments = signal<any[]>([]);
  showDisabled = signal<boolean>(false);
  isLoading = signal<boolean>(true);

  // Modals status
  isCreateModalOpen = signal(false);
  isManageModalOpen = signal(false);
  isBulkModalOpen = signal(false);

  // Select source lists
  doctors: User[] = [];
  courses: Course[] = [];
  years: AcademicYear[] = [];
  programsList: Program[] = [];
  levelsList: Level[] = [];
  semestersList: Semester[] = [];

  // Form states
  selectedDoctorId: number | null = null;
  selectedCourseId: number | null = null;
  selectedYearId: number | null = null;
  selectedAssignment = signal<any | null>(null);

  // Bulk States
  bulkDoctorId: number | null = null;
  bulkFilterYearId: number | null = null;
  bulkFilterProgramId: number | null = null;
  bulkFilterLevelId: number | null = null;
  bulkFilterSemesterId: number | null = null;
  checkedCourseIds = new Set<number>();

  // Reassign States
  reassignDoctorId: number | null = null;

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.isLoading.set(true);
    forkJoin({
      assignmentsActive: this.adminService.listAssignments({ is_active: true, limit: 100 }),
      assignmentsInactive: this.adminService.listAssignments({ is_active: false, limit: 100 }),
      users: this.adminService.listUsers({ limit: 100 }),
      courses: this.adminService.listCourses({ is_active: true }),
      years: this.adminService.listAcademicYears(true),
      programs: this.adminService.listPrograms(),
      levels: this.adminService.listLevels(),
      semesters: this.adminService.listSemesters()
    }).subscribe({
      next: (res) => {
        this.doctors = res.users.items.filter(u => u.role === 'doctor');
        this.courses = Array.isArray(res.courses) ? res.courses : (res.courses.items || []);
        this.years = res.years;
        this.programsList = res.programs;
        this.levelsList = res.levels;
        this.semestersList = res.semesters;

        const allRaw = [...res.assignmentsActive.items, ...res.assignmentsInactive.items];

        const mapped = allRaw.map(a => {
          const docName = a.doctor ? a.doctor.full_name : `Doctor ID ${a.doctor_id}`;
          const courseName = a.course ? a.course.name : `Course ID ${a.course_id}`;
          const courseCode = a.course?.code || '-';

          // Resolve structure from course object
          const yearObj = res.years.find(y => y.id === a.course?.academic_year_id);
          const progObj = res.programs.find(p => p.id === a.course?.program_id);
          const lvlObj = res.levels.find(l => l.id === a.course?.level_id);
          const semObj = res.semesters.find(s => s.id === a.course?.semester_id);

          return {
            id: a.id,
            doctor: docName,
            doctor_id: a.doctor_id,
            course: courseName,
            course_id: a.course_id,
            code: courseCode,
            academic_year: yearObj ? yearObj.name : 'Unknown',
            program: progObj ? progObj.name : 'Unknown',
            level: lvlObj ? lvlObj.name : 'Unknown',
            semester: semObj ? semObj.name : 'Unknown',
            status: a.is_active ? 'Active' : 'Disabled',
            is_active: a.is_active,
            assigned_at_fmt: a.assigned_at ? new Date(a.assigned_at).toLocaleString() : 'N/A'
          };
        });

        this.allAssignments.set(mapped);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to load assignments list data.', 'danger');
      }
    });
  }

  data() {
    return this.allAssignments().filter(a => a.is_active === !this.showDisabled());
  }

  openCreateModal(): void {
    this.selectedDoctorId = null;
    this.selectedCourseId = null;
    const activeYear = this.years.find(y => y.is_active);
    this.selectedYearId = activeYear ? activeYear.id : null;
    this.isCreateModalOpen.set(true);
  }

  assignDoctor(): void {
    if (!this.selectedDoctorId || !this.selectedCourseId || !this.selectedYearId) return;

    this.adminService.assignDoctor({
      doctor_id: this.selectedDoctorId,
      course_id: this.selectedCourseId,
      academic_year_id: this.selectedYearId
    }).subscribe({
      next: () => {
        this.isCreateModalOpen.set(false);
        this.loadData();
        this.alertService.showAlert('Doctor assigned to course successfully!', 'success');
      },
      error: (err) => {
        const errMsg = err?.error?.detail || 'Failed to assign doctor.';
        this.alertService.showAlert(errMsg, 'danger');
      }
    });
  }

  openBulkModal(): void {
    this.bulkDoctorId = null;
    const activeYear = this.years.find(y => y.is_active);
    this.bulkFilterYearId = activeYear ? activeYear.id : null;
    this.bulkFilterProgramId = null;
    this.bulkFilterLevelId = null;
    this.bulkFilterSemesterId = null;
    this.checkedCourseIds.clear();
    this.isBulkModalOpen.set(true);
  }

  getFilteredBulkCourses() {
    return this.courses.filter(c => {
      if (this.bulkFilterYearId && c.academic_year_id !== this.bulkFilterYearId) return false;
      if (this.bulkFilterProgramId && c.program_id !== this.bulkFilterProgramId) return false;
      if (this.bulkFilterLevelId && c.level_id !== this.bulkFilterLevelId) return false;
      if (this.bulkFilterSemesterId && c.semester_id !== this.bulkFilterSemesterId) return false;
      return true;
    });
  }

  isCourseChecked(id: number): boolean {
    return this.checkedCourseIds.has(id);
  }

  toggleCourseCheck(id: number): void {
    if (this.checkedCourseIds.has(id)) {
      this.checkedCourseIds.delete(id);
    } else {
      this.checkedCourseIds.add(id);
    }
  }

  bulkAssign(): void {
    if (!this.bulkDoctorId || this.checkedCourseIds.size === 0) return;
    const assignmentsList = Array.from(this.checkedCourseIds).map(cId => ({
      doctor_id: this.bulkDoctorId!,
      course_id: cId
    }));

    this.adminService.bulkAssignDoctors(assignmentsList).subscribe({
      next: () => {
        this.isBulkModalOpen.set(false);
        this.loadData();
        this.alertService.showAlert('Bulk assignments created successfully!', 'success');
      },
      error: (err) => {
        const errMsg = err?.error?.detail || 'Failed bulk assignments.';
        this.alertService.showAlert(errMsg, 'danger');
      }
    });
  }

  onActionClicked(event: { action: string, row: any }): void {
    this.selectedAssignment.set(event.row);
    this.reassignDoctorId = null;
    this.isManageModalOpen.set(true);
  }

  deactivateAssignment(): void {
    const assignment = this.selectedAssignment();
    if (!assignment) return;

    this.adminService.deactivateAssignment(assignment.id).subscribe({
      next: () => {
        this.isManageModalOpen.set(false);
        this.loadData();
        this.alertService.showAlert('Course assignment deactivated successfully!', 'success');
      },
      error: (err) => {
        const errMsg = err?.error?.detail || 'Failed to deactivate assignment.';
        this.alertService.showAlert(errMsg, 'danger');
      }
    });
  }

  reactivateAssignment(): void {
    const assignment = this.selectedAssignment();
    if (!assignment) return;

    this.adminService.reactivateAssignment(assignment.id).subscribe({
      next: () => {
        this.isManageModalOpen.set(false);
        this.loadData();
        this.alertService.showAlert('Course assignment reactivated successfully!', 'success');
      },
      error: (err) => {
        const errMsg = err?.error?.detail || 'Failed to reactivate assignment.';
        this.alertService.showAlert(errMsg, 'danger');
      }
    });
  }

  reassignDoctor(): void {
    const assignment = this.selectedAssignment();
    if (!assignment || !this.reassignDoctorId) return;

    this.adminService.reassignCourse(assignment.course_id, this.reassignDoctorId).subscribe({
      next: () => {
        this.isManageModalOpen.set(false);
        this.loadData();
        this.alertService.showAlert('Course reassigned successfully!', 'success');
      },
      error: (err) => {
        const errMsg = err?.error?.detail || 'Failed to reassign doctor.';
        this.alertService.showAlert(errMsg, 'danger');
      }
    });
  }
}
