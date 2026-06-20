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
  selector: 'app-admin-academic-files',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent, ModalComponent],
  template: `
    <div class="mb-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
      <div>
        <h1 class="font-manrope text-3xl font-bold text-text-dark">Doctor Uploads</h1>
        <p class="text-text-gray mt-1">Monitor, review, delete, and restore doctor-uploaded files across the faculty.</p>
      </div>

      <!-- Filters Row -->
      <div class="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-ui-border shadow-sm shrink-0">
        <label class="text-xs font-bold text-text-gray uppercase tracking-wider">Status Filter:</label>
        <select [(ngModel)]="filterStatus" (change)="loadFiles()" 
                class="px-3 py-1 bg-slate-50 rounded-lg border border-ui-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20">
          <option value="all">All Files</option>
          <option value="pending">Pending Reviews</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>
    </div>

    <!-- Loading (Skeleton Layout) -->
    <div *ngIf="isLoading()" class="space-y-4 animate-pulse">
      <div class="h-12 bg-slate-200/60 rounded-xl"></div>
      <div class="h-64 bg-slate-200/60 rounded-xl border border-ui-border"></div>
    </div>

    <!-- Data Table -->
    <app-data-table *ngIf="!isLoading()"
      [columns]="columns" 
      [data]="data()"
      [showSearch]="true"
      (actionClicked)="onActionClicked($event)">
    </app-data-table>

    <!-- Manage File Modal -->
    <app-modal [isOpen]="isModalOpen()" [title]="'Manage Academic File'" (close)="isModalOpen.set(false)">
      <div class="space-y-4" *ngIf="selectedFile()">
        <div class="p-4 bg-slate-50 rounded-lg border border-ui-border grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
          <p class="font-bold text-text-dark">Filename: <span class="font-normal text-text-gray truncate block max-w-xs" [title]="selectedFile()?.original_filename">{{ selectedFile()?.original_filename }}</span></p>
          <p class="font-bold text-text-dark">File Size: <span class="font-normal text-text-gray">{{ formatBytes(selectedFile()?.file_size || 0) }}</span></p>
          <p class="font-bold text-text-dark">Uploader (Doctor): <span class="font-normal text-text-gray">{{ selectedFile()?.uploader?.full_name || 'N/A' }}</span></p>
          <p class="font-bold text-text-dark">Assigned Course: <span class="font-normal text-text-gray">{{ selectedFile()?.assignment?.course?.name || 'N/A' }} ({{ selectedFile()?.assignment?.course?.code || '-' }})</span></p>
          <p class="font-bold text-text-dark">Academic Year: <span class="font-normal text-text-gray">{{ getYearName(selectedFile()?.assignment?.course?.academic_year_id) }}</span></p>
          <p class="font-bold text-text-dark">Semester: <span class="font-normal text-text-gray">{{ getSemesterName(selectedFile()?.assignment?.course?.semester_id) }}</span></p>
          <p class="font-bold text-text-dark">Program: <span class="font-normal text-text-gray">{{ getProgramName(selectedFile()?.assignment?.course?.program_id) }}</span></p>
          <p class="font-bold text-text-dark">Level: <span class="font-normal text-text-gray">{{ getLevelName(selectedFile()?.assignment?.course?.level_id) }}</span></p>
          <p class="font-bold text-text-dark">File Type: <span class="font-normal text-text-gray uppercase">{{ selectedFile()?.file_type?.replace('_', ' ') }}</span></p>
          <p class="font-bold text-text-dark">Version: <span class="font-normal text-text-gray">V{{ selectedFile()?.version }}</span></p>
          <p class="font-bold text-text-dark">Uploaded At: <span class="font-normal text-text-gray">{{ selectedFile()?.uploaded_at | date:'medium' }}</span></p>
          <p class="font-bold text-text-dark">Reviewer: <span class="font-normal text-text-gray">{{ selectedFile()?.reviewer?.full_name || 'Not Reviewed' }}</span></p>
          <p *ngIf="selectedFile()?.reviewed_at" class="font-bold text-text-dark">Reviewed At: <span class="font-normal text-text-gray">{{ selectedFile()?.reviewed_at | date:'medium' }}</span></p>
          
          <div class="col-span-1 md:col-span-2">
            <p class="font-bold text-text-dark">Current Status: 
              <span class="ml-2 px-2.5 py-0.5 rounded text-xs font-semibold uppercase tracking-wider"
                    [ngClass]="getStatusBadgeClass(selectedFile()?.status)">
                {{ selectedFile()?.status }}
              </span>
            </p>
          </div>

          <div *ngIf="selectedFile()?.review_feedback" class="col-span-1 md:col-span-2 p-3 bg-red-50 border border-red-200 text-red-800 rounded-lg">
            <p class="font-bold text-xs uppercase mb-1">Rejection Reason:</p>
            <p class="text-sm font-normal">{{ selectedFile()?.review_feedback }}</p>
          </div>
        </div>

        <div class="border-t border-ui-border pt-4 flex flex-col gap-3">
          <h4 class="font-bold text-sm text-text-dark">Administrative Actions</h4>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button (click)="downloadFile(selectedFile()!)" [disabled]="isActionRunning()"
                    class="py-2 bg-slate-100 hover:bg-slate-200 text-text-dark font-semibold rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 shadow-sm border border-slate-200">
              <span class="material-symbols-outlined text-[16px]">download</span> Download File
            </button>
            <button (click)="resetStatus(selectedFile()!)" [disabled]="isActionRunning()"
                    class="py-2 bg-amber-500 hover:bg-amber-600 text-white font-semibold rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 shadow-sm">
              <span class="material-symbols-outlined text-[16px]">restore</span> Reset to Pending
            </button>
            <button (click)="deleteFile(selectedFile()!)" [disabled]="isActionRunning()"
                    class="py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 shadow-sm">
              <span class="material-symbols-outlined text-[16px]">delete</span> Delete File
            </button>
          </div>
        </div>
      </div>
      <div modal-footer class="flex gap-2 w-full justify-end">
        <button (click)="isModalOpen.set(false)" class="px-4 py-2 text-text-gray font-medium hover:bg-slate-200 rounded-lg transition-colors">Close</button>
      </div>
    </app-modal>
  `
})
export class AdminAcademicFilesComponent implements OnInit {
  private qualityService = inject(QualityService);
  private adminService = inject(AdminService);
  private alertService = inject(AlertService);

  columns: TableColumn[] = [
    { key: 'filename', label: 'File Name' },
    { key: 'doctor', label: 'Doctor' },
    { key: 'course', label: 'Course' },
    { key: 'type', label: 'File Type' },
    { key: 'date', label: 'Upload Date' },
    { key: 'status', label: 'Status', type: 'badge' },
    { key: 'actions', label: 'Manage', type: 'action', actionIcon: 'settings' }
  ];

  files = signal<AcademicFile[]>([]);
  isLoading = signal<boolean>(true);
  isActionRunning = signal<boolean>(false);

  // Filter
  filterStatus = 'all';

  // Modal
  isModalOpen = signal(false);
  selectedFile = signal<AcademicFile | null>(null);

  // Layout cache
  academicYears: AcademicYear[] = [];
  programs: Program[] = [];
  levels: Level[] = [];
  semesters: Semester[] = [];

  ngOnInit(): void {
    this.loadLayoutData();
  }

  loadLayoutData(): void {
    this.isLoading.set(true);
    forkJoin({
      years: this.adminService.listAcademicYears(true),
      programs: this.adminService.listPrograms(),
      levels: this.adminService.listLevels(),
      semesters: this.adminService.listSemesters()
    }).subscribe({
      next: (res) => {
        this.academicYears = res.years;
        this.programs = res.programs;
        this.levels = res.levels;
        this.semesters = res.semesters;
        this.loadFiles();
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert('Failed to load academic layouts cache.', 'danger');
      }
    });
  }

  loadFiles(): void {
    this.isLoading.set(true);
    const statusParam = this.filterStatus === 'all' ? undefined : this.filterStatus;

    this.qualityService.listAcademicFiles({ status: statusParam, limit: 100 }).subscribe({
      next: (res) => {
        const list = Array.isArray(res) ? res : (res.items || []);
        this.files.set(list);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to load uploaded files.', 'danger');
      }
    });
  }

  data() {
    return this.files().map((f: AcademicFile) => ({
      ...f,
      filename: f.original_filename,
      doctor: f.uploader?.full_name || 'System',
      course: f.assignment?.course?.name || 'Unknown',
      type: f.file_type.replace(/_/g, ' ').toUpperCase(),
      date: new Date(f.uploaded_at).toLocaleDateString()
    }));
  }

  onActionClicked(event: { action: string; row: any }): void {
    this.isActionRunning.set(true);
    this.qualityService.getAcademicFile(event.row.id).subscribe({
      next: (res) => {
        this.selectedFile.set(res);
        this.isActionRunning.set(false);
        this.isModalOpen.set(true);
      },
      error: (err) => {
        this.isActionRunning.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to load file details.', 'danger');
      }
    });
  }

  downloadFile(file: AcademicFile): void {
    this.isActionRunning.set(true);
    const url = this.qualityService.getFileDownloadUrl(file.id);
    this.qualityService.downloadFileAsBlob(url).subscribe({
      next: (blob) => {
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = file.original_filename || `file-${file.id}`;
        link.click();
        URL.revokeObjectURL(objectUrl);
        this.isActionRunning.set(false);
      },
      error: (err) => {
        this.isActionRunning.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to download file.', 'danger');
      }
    });
  }

  resetStatus(file: AcademicFile): void {
    if (!confirm(`Are you sure you want to reset the review status of "${file.original_filename}" back to pending?`)) return;

    this.isActionRunning.set(true);
    this.qualityService.restoreAcademicFile(file.id).subscribe({
      next: (updated) => {
        this.isActionRunning.set(false);
        this.selectedFile.set(updated);
        this.alertService.showAlert('File review status has been reset to pending successfully.', 'success');
        this.loadFiles();
      },
      error: (err) => {
        this.isActionRunning.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to reset file status.', 'danger');
      }
    });
  }

  deleteFile(file: AcademicFile): void {
    if (!confirm(`Are you sure you want to permanently delete "${file.original_filename}"? This action cannot be undone.`)) return;

    this.isActionRunning.set(true);
    this.qualityService.deleteAcademicFile(file.id).subscribe({
      next: () => {
        this.isActionRunning.set(false);
        this.isModalOpen.set(false);
        this.alertService.showAlert('Academic file deleted successfully.', 'success');
        this.loadFiles();
      },
      error: (err) => {
        this.isActionRunning.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to delete file.', 'danger');
      }
    });
  }

  // Helper Lookups
  getYearName(id?: number | null): string {
    if (!id) return 'N/A';
    return this.academicYears.find(y => y.id === id)?.name || `Year #${id}`;
  }

  getSemesterName(id?: number | null): string {
    if (!id) return 'N/A';
    return this.semesters.find(s => s.id === id)?.name || `Semester #${id}`;
  }

  getProgramName(id?: number | null): string {
    if (!id) return 'N/A';
    return this.programs.find(p => p.id === id)?.name || `Program #${id}`;
  }

  getLevelName(id?: number | null): string {
    if (!id) return 'N/A';
    return this.levels.find(l => l.id === id)?.name || `Level #${id}`;
  }

  getStatusBadgeClass(status?: string): string {
    if (status === 'approved') return 'bg-emerald-50 text-emerald-700';
    if (status === 'pending') return 'bg-amber-50 text-amber-700';
    if (status === 'rejected') return 'bg-red-50 text-red-700';
    return 'bg-slate-100 text-slate-600';
  }

  formatBytes(bytes: number, decimals = 2) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  }
}
