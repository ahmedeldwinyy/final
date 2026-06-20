import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataTableComponent, TableColumn } from '../../../Components/ui/data-table/data-table.component';
import { QualityService } from '../../../Services/quality.service';
import { AdminService } from '../../../Services/admin.service';
import { AlertService } from '../../../Services/alert.service';
import { MissingFileItem, AcademicYear, Program, Level, Semester } from '../../../Models/api-models';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

@Component({
  selector: 'app-missing-files',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent],
  template: `
    <div class="mb-10">
      <h1 class="font-manrope text-3xl font-bold text-text-dark">Missing Files</h1>
      <p class="text-text-gray mt-1">Identify courses with missing checklist items.</p>
    </div>

    <!-- Loading (Skeleton Layout) -->
    <div *ngIf="isLoading()" class="space-y-4 animate-pulse">
      <div class="h-12 bg-slate-200/60 rounded-xl"></div>
      <div class="h-64 bg-slate-200/60 rounded-xl border border-ui-border"></div>
    </div>

    <!-- Filters Row -->
    <div *ngIf="!isLoading()" class="mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 bg-white p-4 rounded-xl border border-ui-border shadow-[0px_4px_20px_rgba(0,0,0,0.02)]">
      <div class="flex flex-col gap-1">
        <label class="text-[10px] font-bold text-text-gray uppercase tracking-wider">Academic Year</label>
        <select [(ngModel)]="filterYearId"
                class="w-full px-3 py-1.5 rounded-lg border border-ui-border bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20">
          <option value="all">All Years</option>
          <option *ngFor="let item of academicYears" [value]="item.id">{{ item.name }}</option>
        </select>
      </div>

      <div class="flex flex-col gap-1">
        <label class="text-[10px] font-bold text-text-gray uppercase tracking-wider">Program</label>
        <select [(ngModel)]="filterProgramId"
                class="w-full px-3 py-1.5 rounded-lg border border-ui-border bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20">
          <option value="all">All Programs</option>
          <option *ngFor="let item of programsList" [value]="item.id">{{ item.name }}</option>
        </select>
      </div>

      <div class="flex flex-col gap-1">
        <label class="text-[10px] font-bold text-text-gray uppercase tracking-wider">Level</label>
        <select [(ngModel)]="filterLevelId"
                class="w-full px-3 py-1.5 rounded-lg border border-ui-border bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20">
          <option value="all">All Levels</option>
          <option *ngFor="let item of levelsList" [value]="item.id">{{ item.name }}</option>
        </select>
      </div>

      <div class="flex flex-col gap-1">
        <label class="text-[10px] font-bold text-text-gray uppercase tracking-wider">Semester</label>
        <select [(ngModel)]="filterSemesterId"
                class="w-full px-3 py-1.5 rounded-lg border border-ui-border bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20">
          <option value="all">All Semesters</option>
          <option *ngFor="let item of semestersList" [value]="item.id">{{ item.name }}</option>
        </select>
      </div>
    </div>

    <!-- Data Table -->
    <app-data-table *ngIf="!isLoading()"
      [columns]="columns" 
      [data]="data()"
      [showSearch]="true">
    </app-data-table>
  `
})
export class QaMissingFilesComponent implements OnInit {
  private qualityService = inject(QualityService);
  private adminService = inject(AdminService);
  private alertService = inject(AlertService);

  columns: TableColumn[] = [
    { key: 'course', label: 'Course' },
    { key: 'code', label: 'Course Code' },
    { key: 'doctor', label: 'Responsible Doctor' },
    { key: 'missing_file', label: 'Missing File Type' }
  ];

  allMissingFiles = signal<MissingFileItem[]>([]);
  isLoading = signal<boolean>(true);

  // Filters State
  filterYearId = 'all';
  filterProgramId = 'all';
  filterLevelId = 'all';
  filterSemesterId = 'all';

  // Layout lookup options
  academicYears: AcademicYear[] = [];
  programsList: Program[] = [];
  levelsList: Level[] = [];
  semestersList: Semester[] = [];

  ngOnInit(): void {
    this.isLoading.set(true);
    forkJoin({
      years: this.adminService.listAcademicYears(true),
      programs: this.adminService.listPrograms(),
      levels: this.adminService.listLevels(),
      semesters: this.adminService.listSemesters(),
      missing: this.qualityService.listMissingFiles().pipe(
        catchError((err) => {
          console.warn('Failed to load missing files or empty list:', err);
          return of({ items: [], total: 0 });
        })
      )
    }).subscribe({
      next: (res) => {
        this.academicYears = res.years;
        this.programsList = res.programs;
        this.levelsList = res.levels;
        this.semestersList = res.semesters;
        const items = Array.isArray(res.missing) ? res.missing : (res.missing?.items || []);
        this.allMissingFiles.set(items);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert('Failed to load missing files information.', 'danger');
      }
    });
  }

  data() {
    return this.allMissingFiles()
      .filter((item: MissingFileItem) => {
        if (this.filterYearId !== 'all' && item.course?.academic_year_id !== +this.filterYearId) return false;
        if (this.filterProgramId !== 'all' && item.course?.program_id !== +this.filterProgramId) return false;
        if (this.filterLevelId !== 'all' && item.course?.level_id !== +this.filterLevelId) return false;
        if (this.filterSemesterId !== 'all' && item.course?.semester_id !== +this.filterSemesterId) return false;
        return true;
      })
      .map((item: MissingFileItem) => ({
        course: item.course?.name || 'Unknown Course',
        code: item.course?.code || '-',
        doctor: item.doctor?.full_name || 'Unassigned',
        missing_file: item.file_type.replace(/_/g, ' ').toUpperCase()
      }));
  }
}
