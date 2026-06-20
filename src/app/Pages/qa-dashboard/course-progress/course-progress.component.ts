import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataTableComponent, TableColumn } from '../../../Components/ui/data-table/data-table.component';
import { StatsService } from '../../../Services/stats.service';
import { AlertService } from '../../../Services/alert.service';
import { CourseProgressItem, ProgramProgressItem, DoctorProgressItem } from '../../../Models/api-models';

@Component({
  selector: 'app-course-progress',
  standalone: true,
  imports: [CommonModule, DataTableComponent],
  template: `
    <div class="mb-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
      <div>
        <h1 class="font-manrope text-3xl font-bold text-text-dark">Faculty Progress Tracking</h1>
        <p class="text-text-gray mt-1">Track checklist completion and progress statistics across courses, programs, and doctors.</p>
      </div>
      <!-- Tab Toggles -->
      <div class="flex bg-slate-100 p-1 rounded-xl border border-ui-border shrink-0">
        <button (click)="setActiveTab('courses')" 
                [ngClass]="activeTab() === 'courses' ? 'bg-white text-primary shadow-[0_2px_8px_rgba(0,0,0,0.06)]' : 'text-text-gray hover:text-text-dark'"
                class="px-4 py-2 rounded-lg text-sm font-semibold transition-all">
          Courses
        </button>
        <button (click)="setActiveTab('programs')" 
                [ngClass]="activeTab() === 'programs' ? 'bg-white text-primary shadow-[0_2px_8px_rgba(0,0,0,0.06)]' : 'text-text-gray hover:text-text-dark'"
                class="px-4 py-2 rounded-lg text-sm font-semibold transition-all">
          Programs
        </button>
        <button (click)="setActiveTab('doctors')" 
                [ngClass]="activeTab() === 'doctors' ? 'bg-white text-primary shadow-[0_2px_8px_rgba(0,0,0,0.06)]' : 'text-text-gray hover:text-text-dark'"
                class="px-4 py-2 rounded-lg text-sm font-semibold transition-all">
          Doctors
        </button>
      </div>
    </div>

    <!-- Loading (Skeleton Table) -->
    <div *ngIf="isLoading()" class="h-64 bg-slate-200/60 rounded-xl border border-ui-border animate-pulse"></div>

    <!-- Tables -->
    <div *ngIf="!isLoading()">
      <!-- Courses Progress Table -->
      <app-data-table *ngIf="activeTab() === 'courses'"
        [columns]="courseColumns" 
        [data]="courseData()"
        [showSearch]="true">
      </app-data-table>

      <!-- Programs Progress Table -->
      <app-data-table *ngIf="activeTab() === 'programs'"
        [columns]="programColumns" 
        [data]="programData()"
        [showSearch]="true">
      </app-data-table>

      <!-- Doctors Progress Table -->
      <app-data-table *ngIf="activeTab() === 'doctors'"
        [columns]="doctorColumns" 
        [data]="doctorData()"
        [showSearch]="true">
      </app-data-table>
    </div>
  `
})
export class QaCourseProgressComponent implements OnInit {
  private statsService = inject(StatsService);
  private alertService = inject(AlertService);

  activeTab = signal<'courses' | 'programs' | 'doctors'>('courses');
  isLoading = signal<boolean>(true);

  courseColumns: TableColumn[] = [
    { key: 'course', label: 'Assigned Course' },
    { key: 'doctor', label: 'Doctor' },
    { key: 'uploaded', label: 'Approved Progress' },
    { key: 'pending', label: 'Pending Files' },
    { key: 'rejected', label: 'Rejected Files' },
    { key: 'missing', label: 'Missing Files' }
  ];

  programColumns: TableColumn[] = [
    { key: 'program', label: 'Program Name' },
    { key: 'total_courses', label: 'Total Courses' },
    { key: 'uploaded', label: 'Approved Progress' },
    { key: 'pending', label: 'Pending Files' },
    { key: 'rejected', label: 'Rejected Files' },
    { key: 'missing', label: 'Missing Files' }
  ];

  doctorColumns: TableColumn[] = [
    { key: 'doctor', label: 'Doctor Name' },
    { key: 'total_courses', label: 'Total Courses' },
    { key: 'uploaded', label: 'Approved Progress' },
    { key: 'pending', label: 'Pending Files' },
    { key: 'rejected', label: 'Rejected Files' },
    { key: 'missing', label: 'Missing Files' }
  ];

  courseData = signal<any[]>([]);
  programData = signal<any[]>([]);
  doctorData = signal<any[]>([]);

  ngOnInit(): void {
    this.loadCourseProgress();
  }

  setActiveTab(tab: 'courses' | 'programs' | 'doctors'): void {
    this.activeTab.set(tab);
    if (tab === 'courses' && this.courseData().length === 0) {
      this.loadCourseProgress();
    } else if (tab === 'programs' && this.programData().length === 0) {
      this.loadProgramProgress();
    } else if (tab === 'doctors' && this.doctorData().length === 0) {
      this.loadDoctorProgress();
    }
  }

  loadCourseProgress(): void {
    this.isLoading.set(true);
    this.statsService.getQualityCourseProgress().subscribe({
      next: (res) => {
        const list = Array.isArray(res) ? res : (res?.items || []);
        const mapped = list.map((item: CourseProgressItem) => ({
          course: item.course_name,
          doctor: item.doctor_name,
          uploaded: `${item.approved_progress_pct || 0}%`,
          pending: (item.pending ?? 0).toString(),
          rejected: (item.rejected ?? 0).toString(),
          missing: (item.missing ?? 0).toString()
        }));
        this.courseData.set(mapped);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to load course progress.', 'danger');
      }
    });
  }

  loadProgramProgress(): void {
    this.isLoading.set(true);
    this.statsService.getQualityProgramProgress().subscribe({
      next: (res) => {
        const list = Array.isArray(res) ? res : (res?.items || []);
        const mapped = list.map((item: ProgramProgressItem) => ({
          program: item.program_name,
          total_courses: item.total_courses.toString(),
          uploaded: `${item.approved_progress_pct || 0}%`,
          pending: (item.pending ?? 0).toString(),
          rejected: (item.rejected ?? 0).toString(),
          missing: (item.missing ?? 0).toString()
        }));
        this.programData.set(mapped);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to load program progress.', 'danger');
      }
    });
  }

  loadDoctorProgress(): void {
    this.isLoading.set(true);
    this.statsService.getQualityDoctorProgress().subscribe({
      next: (res) => {
        const list = Array.isArray(res) ? res : (res?.items || []);
        const mapped = list.map((item: DoctorProgressItem) => ({
          doctor: item.doctor_name,
          total_courses: item.total_courses.toString(),
          uploaded: `${item.approved_progress_pct || 0}%`,
          pending: (item.pending ?? 0).toString(),
          rejected: (item.rejected ?? 0).toString(),
          missing: (item.missing ?? 0).toString()
        }));
        this.doctorData.set(mapped);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to load doctor progress.', 'danger');
      }
    });
  }
}
