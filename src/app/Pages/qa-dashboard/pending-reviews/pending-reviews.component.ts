import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataTableComponent, TableColumn } from '../../../Components/ui/data-table/data-table.component';
import { ModalComponent } from '../../../Components/ui/modal/modal.component';
import { QualityService } from '../../../Services/quality.service';
import { AdminService } from '../../../Services/admin.service';
import { AlertService } from '../../../Services/alert.service';
import { AcademicFile, AcademicYear, Program, Level, Semester } from '../../../Models/api-models';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-pending-reviews',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent, ModalComponent],
  template: `
    <div class="mb-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
      <div>
        <h1 class="font-manrope text-3xl font-bold text-text-dark">Academic Reviews</h1>
        <p class="text-text-gray mt-1">Review, approve, reject, or reset academic file uploads.</p>
      </div>
      
      <!-- Filters Row -->
      <div class="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-ui-border shadow-sm">
        <label class="text-xs font-bold text-text-gray uppercase tracking-wider">Status:</label>
        <select [ngModel]="filterStatus()" (ngModelChange)="onStatusChange($event)" 
                class="px-3 py-1 bg-slate-50 rounded-lg border border-ui-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20">
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>
    </div>

    <!-- Loading (Skeleton Layout) -->
    <div *ngIf="isLoading()" class="space-y-4 animate-pulse">
      <div class="h-10 bg-slate-200/60 rounded-lg w-1/4"></div>
      <div class="h-64 bg-slate-200/60 rounded-xl border border-ui-border"></div>
    </div>

    <!-- Data Table -->
    <app-data-table *ngIf="!isLoading()"
      [columns]="columns" 
      [data]="data()"
      [showSearch]="true"
      (actionClicked)="openReviewModal($event.row)">
    </app-data-table>

    <!-- Review Modal -->
    <app-modal [isOpen]="isModalOpen()" title="File Review Details" (close)="isModalOpen.set(false)">
      <div class="space-y-4" *ngIf="selectedRow()">
        <div class="p-4 bg-slate-50 rounded-lg border border-ui-border grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-sm">
          <p class="font-bold text-text-dark">Doctor: <span class="font-normal text-text-gray">{{ selectedRow()?.doctor }}</span></p>
          <p class="font-bold text-text-dark">Course: <span class="font-normal text-text-gray">{{ selectedRow()?.course }}</span></p>
          <p class="font-bold text-text-dark">File Type: <span class="font-normal text-text-gray">{{ selectedRow()?.type }}</span></p>
          <p class="font-bold text-text-dark">Version: <span class="font-normal text-text-gray">V{{ selectedRow()?.version }}</span></p>
          <p class="font-bold text-text-dark">Academic Year: <span class="font-normal text-text-gray">{{ selectedRow()?.academic_year }}</span></p>
          <p class="font-bold text-text-dark">Semester: <span class="font-normal text-text-gray">{{ selectedRow()?.semester }}</span></p>
          <p class="font-bold text-text-dark">Program: <span class="font-normal text-text-gray">{{ selectedRow()?.program }}</span></p>
          <p class="font-bold text-text-dark">Level: <span class="font-normal text-text-gray">{{ selectedRow()?.level }}</span></p>
          <p class="font-bold text-text-dark md:col-span-2">Upload Date: <span class="font-normal text-text-gray">{{ selectedRow()?.date }}</span></p>
        </div>
        
        <div class="h-40 bg-slate-100 rounded-lg border border-ui-border flex flex-col items-center justify-center">
          <span class="material-symbols-outlined text-4xl text-text-gray mb-2">picture_as_pdf</span>
          <p class="text-xs font-semibold text-text-dark mb-2 truncate max-w-xs">{{ selectedRow()?.file }}</p>
          <button (click)="downloadFile()"
                  [disabled]="isDownloading()"
                  class="px-4 py-2 bg-white border border-ui-border rounded text-sm hover:bg-slate-50 font-semibold text-text-dark transition-colors flex items-center gap-1 disabled:opacity-60">
            <span *ngIf="!isDownloading()" class="material-symbols-outlined text-sm">download</span>
            <span *ngIf="isDownloading()" class="animate-spin material-symbols-outlined text-sm">progress_activity</span>
            {{ isDownloading() ? 'Downloading...' : 'Download File' }}
          </button>
        </div>

        <div *ngIf="selectedRow()?.status === 'pending'">
          <label class="block text-xs font-bold text-text-gray uppercase mb-1">Rejection Feedback (Required only if rejecting)</label>
          <textarea [(ngModel)]="feedback" rows="3" placeholder="Explain what needs correction..."
                    class="w-full px-3 py-2 text-sm rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20"></textarea>
        </div>
      </div>
      
      <div modal-footer class="flex gap-2 w-full justify-between">
        <!-- If pending status -->
        <ng-container *ngIf="selectedRow()?.status === 'pending'">
          <button (click)="rejectFile()" 
                  class="px-4 py-2 text-danger border border-red-200 font-medium hover:bg-red-50 rounded-lg transition-colors">
            Reject
          </button>
          <button (click)="approveFile()" 
                  class="px-4 py-2 bg-success text-white font-medium rounded-lg hover:bg-emerald-600 transition-colors">
            Approve
          </button>
        </ng-container>

        <!-- If approved or rejected status (allow reset) -->
        <ng-container *ngIf="selectedRow()?.status !== 'pending'">
          <button (click)="resetFileStatus()" 
                  class="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-medium rounded-lg transition-colors flex items-center gap-1.5 shadow-sm">
            <span class="material-symbols-outlined text-[16px]">restore</span>
            Reset to Pending
          </button>
          <button (click)="isModalOpen.set(false)" 
                  class="px-4 py-2 text-text-gray hover:bg-slate-100 rounded-lg font-medium transition-colors">
            Close
          </button>
        </ng-container>
      </div>
    </app-modal>
  `
})
export class QaPendingReviewsComponent implements OnInit {
  private qualityService = inject(QualityService);
  private adminService = inject(AdminService);
  private alertService = inject(AlertService);

  isModalOpen = signal(false);
  isLoading = signal(true);
  isDownloading = signal(false);
  selectedRow = signal<any | null>(null);
  filterStatus = signal<string>('pending');

  data = signal<any[]>([]);
  feedback = '';

  academicYears: AcademicYear[] = [];
  programsList: Program[] = [];
  levelsList: Level[] = [];
  semestersList: Semester[] = [];

  columns: TableColumn[] = [
    { key: 'doctor', label: 'Doctor' },
    { key: 'course', label: 'Course' },
    { key: 'type', label: 'File Type' },
    { key: 'date', label: 'Upload Date' },
    { key: 'status', label: 'Status', type: 'badge' },
    { key: 'actions', label: 'Actions', type: 'action', actionIcon: 'preview' }
  ];

  ngOnInit(): void {
    this.isLoading.set(true);
    forkJoin({
      years: this.adminService.listAcademicYears(true),
      programs: this.adminService.listPrograms(),
      levels: this.adminService.listLevels(),
      semesters: this.adminService.listSemesters()
    }).subscribe({
      next: (res) => {
        this.academicYears = res.years;
        this.programsList = res.programs;
        this.levelsList = res.levels;
        this.semestersList = res.semesters;
        this.loadPendingReviews();
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert('Failed to load academic layout configurations.', 'danger');
      }
    });
  }

  onStatusChange(status: string): void {
    this.filterStatus.set(status);
    this.loadPendingReviews();
  }

  loadPendingReviews(): void {
    this.isLoading.set(true);
    this.qualityService.listReviews({ status: this.filterStatus(), limit: 100 }).subscribe({
      next: (res) => {
        const mapped = res.items.map((f: AcademicFile) => {
          const yearId = f.assignment?.course?.academic_year_id;
          const semId = f.assignment?.course?.semester_id;
          const progId = f.assignment?.course?.program_id;
          const lvlId = f.assignment?.course?.level_id;

          const yearName = this.academicYears.find(y => y.id === yearId)?.name || 'Unknown';
          const semesterName = this.semestersList.find(s => s.id === semId)?.name || 'Unknown';
          const programName = this.programsList.find(p => p.id === progId)?.name || 'Unknown';
          const levelName = this.levelsList.find(l => l.id === lvlId)?.name || 'Unknown';

          return {
            id: f.id,
            doctor: f.uploader?.full_name || 'System',
            course: f.assignment?.course?.name || 'Unknown',
            type: f.file_type.replace(/_/g, ' ').toUpperCase(),
            file: f.original_filename,
            status: f.status,
            date: new Date(f.uploaded_at).toLocaleDateString(),
            academic_year: yearName,
            semester: semesterName,
            program: programName,
            level: levelName,
            version: f.version || 1
          };
        });
        this.data.set(mapped);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to load reviews.', 'danger');
      }
    });
  }

  openReviewModal(row: any) {
    this.selectedRow.set(row);
    this.feedback = '';
    this.isModalOpen.set(true);
  }

  downloadFile(): void {
    const row = this.selectedRow();
    if (!row) return;
    this.isDownloading.set(true);
    const url = this.qualityService.getFileDownloadUrl(row.id);
    this.qualityService.downloadFileAsBlob(url).subscribe({
      next: (blob) => {
        const fileName = row.file || `file-${row.id}`;
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = fileName;
        link.click();
        URL.revokeObjectURL(objectUrl);
        this.isDownloading.set(false);
      },
      error: (err) => {
        this.isDownloading.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to download file.', 'danger');
      }
    });
  }

  approveFile(): void {
    const row = this.selectedRow();
    if (!row) return;

    this.qualityService.approveFile(row.id).subscribe({
      next: () => {
        this.isModalOpen.set(false);
        this.loadPendingReviews();
        this.alertService.showAlert('File approved successfully!', 'success');
      },
      error: (err) => {
        this.alertService.showAlert(err?.error?.detail || 'Failed to approve file.', 'danger');
      }
    });
  }

  rejectFile(): void {
    const row = this.selectedRow();
    if (!row) return;
    if (!this.feedback || !this.feedback.trim()) {
      this.alertService.showAlert('You must write a reason to reject the file.', 'danger');
      return;
    }

    this.qualityService.rejectFile(row.id, this.feedback).subscribe({
      next: () => {
        this.isModalOpen.set(false);
        this.loadPendingReviews();
        this.alertService.showAlert('File rejected and feedback sent.', 'success');
      },
      error: (err) => {
        this.alertService.showAlert(err?.error?.detail || 'Failed to reject file.', 'danger');
      }
    });
  }

  resetFileStatus(): void {
    const row = this.selectedRow();
    if (!row) return;

    this.qualityService.restoreAcademicFile(row.id).subscribe({
      next: () => {
        this.isModalOpen.set(false);
        this.loadPendingReviews();
        this.alertService.showAlert('File review status has been reset to pending.', 'success');
      },
      error: (err) => {
        this.alertService.showAlert(err?.error?.detail || 'Failed to reset file status.', 'danger');
      }
    });
  }
}
