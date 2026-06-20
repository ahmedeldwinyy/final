import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CardComponent } from '../../Components/ui/card/card.component';
import { DataTableComponent, TableColumn } from '../../Components/ui/data-table/data-table.component';
import { StatsService } from '../../Services/stats.service';
import { DoctorService } from '../../Services/doctor.service';
import { AlertService } from '../../Services/alert.service';
import { DoctorOverview, AcademicFile } from '../../Models/api-models';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-doctor-dashboard',
  standalone: true,
  imports: [CommonModule, CardComponent, DataTableComponent],
  template: `
    <div class="mb-10">
      <h1 class="font-manrope text-3xl font-bold text-text-dark">Doctor Dashboard</h1>
      <p class="text-text-gray mt-1">Overview of your courses and required file uploads.</p>
    </div>

    <!-- Loading (Skeleton Row) -->
    <div *ngIf="isLoading()" class="space-y-6 animate-pulse">
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div *ngFor="let i of [1,2,3,4]" class="h-32 bg-slate-200/60 rounded-2xl border border-ui-border"></div>
      </div>
      <div class="h-64 bg-slate-200/60 rounded-2xl border border-ui-border"></div>
    </div>

    <!-- Stats Row -->
    <div *ngIf="!isLoading()" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
      <app-card title="Assigned Courses" [value]="overview()?.assigned_courses?.toString() || '0'" icon="school" iconColor="primary"></app-card>
      <app-card title="Uploaded Files" [value]="overview()?.uploaded_files?.toString() || '0'" icon="upload_file" iconColor="success"></app-card>
      <app-card title="Pending Reviews" [value]="overview()?.pending_files?.toString() || '0'" icon="pending_actions" iconColor="warning" 
                [badge]="overview()?.pending_files ? 'ACTION NEEDED' : 'UP-TO-DATE'" [badgeColor]="overview()?.pending_files ? 'warning' : 'gray'"></app-card>
      <app-card title="Approved Progress" [value]="(overview()?.approved_progress_pct || 0) + '%'" icon="check_circle" iconColor="success" badge="Completion" badgeColor="gray"></app-card>
    </div>

    <!-- Courses Progress Overview -->
    <div *ngIf="!isLoading()" class="mb-10">
      <app-data-table 
        title="My Courses Progress Overview" 
        [columns]="coursesProgressColumns" 
        [data]="coursesProgress()"
        [showSearch]="false">
      </app-data-table>
    </div>

    <!-- Recent Uploads Table -->
    <div *ngIf="!isLoading()" class="mb-10">
      <app-data-table 
        title="Recent Uploads" 
        [columns]="uploadColumns" 
        [data]="uploadData()"
        [showSearch]="false">
      </app-data-table>
    </div>
  `
})
export class DoctorDashboard implements OnInit {
  private statsService = inject(StatsService);
  private doctorService = inject(DoctorService);
  private alertService = inject(AlertService);

  overview = signal<DoctorOverview | null>(null);
  isLoading = signal<boolean>(true);
  uploadData = signal<any[]>([]);
  coursesProgress = signal<any[]>([]);

  uploadColumns: TableColumn[] = [
    { key: 'file', label: 'File Name' },
    { key: 'course', label: 'Course' },
    { key: 'type_fmt', label: 'File Type' },
    { key: 'status', label: 'Status', type: 'badge' },
    { key: 'date', label: 'Upload Date' }
  ];

  coursesProgressColumns: TableColumn[] = [
    { key: 'course_name', label: 'Course Name' },
    { key: 'approved_pct', label: 'Approved Progress' },
    { key: 'pending', label: 'Pending Reviews' },
    { key: 'rejected', label: 'Rejected Files' },
    { key: 'missing', label: 'Missing Files' }
  ];

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.isLoading.set(true);
    forkJoin({
      overview: this.statsService.getDoctorOverview(),
      progress: this.statsService.getDoctorCoursesProgress()
    }).subscribe({
      next: (res) => {
        this.overview.set(res.overview);
        const mappedProgress = (res.progress || []).map((item: any) => ({
          course_name: item.course_name,
          approved_pct: `${item.approved_progress_pct || 0}%`,
          pending: (item.pending ?? 0).toString(),
          rejected: (item.rejected ?? 0).toString(),
          missing: (item.missing ?? 0).toString()
        }));
        this.coursesProgress.set(mappedProgress);
        this.loadUploads();
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to load doctor stats overview.', 'danger');
      }
    });
  }

  loadUploads(): void {
    this.doctorService.listMyUploadedFiles().subscribe({
      next: (res) => {
        const rawFiles = Array.isArray(res) ? res : (res.items || []);
        const mapped = rawFiles.slice(0, 5).map((f: AcademicFile) => ({
          file: f.original_filename,
          course: f.assignment?.course?.name || 'Unknown Course',
          type_fmt: f.file_type.replace('_', ' ').toUpperCase(),
          status: f.status,
          date: new Date(f.uploaded_at).toLocaleDateString()
        }));
        this.uploadData.set(mapped);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to load recent uploads.', 'danger');
      }
    });
  }
}
