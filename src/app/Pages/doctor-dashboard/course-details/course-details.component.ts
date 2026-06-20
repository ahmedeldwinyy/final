import { Component, OnInit, inject, signal, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { DoctorService } from '../../../Services/doctor.service';
import { StatsService } from '../../../Services/stats.service';
import { AlertService } from '../../../Services/alert.service';
import { CourseChecklist, ChecklistItem, CourseAssignment, AcademicFile } from '../../../Models/api-models';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-course-details',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="mb-10 flex items-center gap-4">
      <button routerLink="/doctor-dashboard/my-courses" class="p-2 rounded-full hover:bg-slate-100 text-text-gray transition-colors">
        <span class="material-symbols-outlined">arrow_back</span>
      </button>
      <div>
        <h1 class="font-manrope text-3xl font-bold text-text-dark">{{ assignment()?.course?.name || 'Course Checklist' }}</h1>
        <p class="text-text-gray mt-1">Upload required checklist files for {{ assignment()?.course?.code || '-' }}.</p>
      </div>
    </div>

    <!-- Loading -->
    <div *ngIf="isLoading()" class="py-12 flex justify-center">
      <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
    </div>

    <!-- Mini Stats Row -->
    <div *ngIf="!isLoading() && courseStats()" class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 animate-fade-in">
      <div class="bg-emerald-50 border border-emerald-200/60 p-4 rounded-xl flex items-center justify-between shadow-sm">
        <div>
          <p class="text-[10px] font-bold text-emerald-600 uppercase tracking-wider mb-0.5">Approved</p>
          <h4 class="text-xl font-bold text-emerald-800">{{ courseStats()?.approved ?? 0 }}</h4>
        </div>
        <span class="material-symbols-outlined text-emerald-600 text-2xl">check_circle</span>
      </div>

      <div class="bg-amber-50 border border-amber-200/60 p-4 rounded-xl flex items-center justify-between shadow-sm">
        <div>
          <p class="text-[10px] font-bold text-amber-600 uppercase tracking-wider mb-0.5">Pending Review</p>
          <h4 class="text-xl font-bold text-amber-800">{{ courseStats()?.pending ?? 0 }}</h4>
        </div>
        <span class="material-symbols-outlined text-amber-600 text-2xl">hourglass_empty</span>
      </div>

      <div class="bg-red-50 border border-red-200/60 p-4 rounded-xl flex items-center justify-between shadow-sm">
        <div>
          <p class="text-[10px] font-bold text-red-600 uppercase tracking-wider mb-0.5">Rejected</p>
          <h4 class="text-xl font-bold text-red-800">{{ courseStats()?.rejected ?? 0 }}</h4>
        </div>
        <span class="material-symbols-outlined text-red-600 text-2xl">cancel</span>
      </div>

      <div class="bg-slate-50 border border-slate-200 p-4 rounded-xl flex items-center justify-between shadow-sm">
        <div>
          <p class="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-0.5">Missing Required</p>
          <h4 class="text-xl font-bold text-slate-700">{{ courseStats()?.missing ?? 0 }}</h4>
        </div>
        <span class="material-symbols-outlined text-slate-500 text-2xl">rule</span>
      </div>
    </div>

    <!-- Checklist -->
    <div *ngIf="!isLoading()" class="bg-white rounded-xl border border-ui-border shadow-[0px_4px_20px_rgba(0,0,0,0.04)] overflow-hidden mb-10">
      <div class="p-6 border-b border-ui-border flex justify-between items-center bg-slate-50">
        <h3 class="font-bold text-lg text-text-dark">Required Files Checklist</h3>
        <div class="text-sm font-bold text-success bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100">
          {{ completionRate() }}% Completed
        </div>
      </div>

      <!-- Upload Error -->
      <div *ngIf="errorMessage" class="p-4 m-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm text-center">
        {{ errorMessage }}
      </div>

      <ul class="divide-y divide-slate-100">
        <li *ngFor="let item of checklist()?.items">

          <!-- Main row -->
          <div class="p-4 flex items-center justify-between hover:bg-slate-50/50 transition-colors">
            <div class="flex items-center gap-4">
              <div class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                   [ngClass]="getBgClass(item.status)">
                <span class="material-symbols-outlined">{{ getIcon(item.status) }}</span>
              </div>
              <div>
                <p class="font-bold text-sm text-text-dark">{{ formatFileType(item.file_type) }}</p>
                <p class="text-xs text-text-gray">
                  {{ item.uploaded_at ? 'Version ' + item.version + ' • ' + formatDateTime(item.uploaded_at) : 'No file uploaded yet' }}
                </p>
                <p *ngIf="item.review_feedback" class="text-xs text-red-500 font-medium mt-1">
                  Feedback: "{{ item.review_feedback }}"
                </p>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <span class="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider"
                    [ngClass]="getStatusBadgeClass(item.status)">
                {{ item.status }}
              </span>

              <!-- History button — only show if file was uploaded -->
              <button *ngIf="item.uploaded_at"
                      (click)="toggleHistory(item)"
                      [disabled]="loadingVersionsFor() === item.file_type"
                      class="flex items-center gap-1.5 px-3 py-1.5 border border-ui-border rounded-lg text-xs font-semibold hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 transition-colors disabled:opacity-50">
                <span *ngIf="loadingVersionsFor() !== item.file_type" class="material-symbols-outlined text-[16px]">history</span>
                <span *ngIf="loadingVersionsFor() === item.file_type" class="animate-spin material-symbols-outlined text-[16px]">progress_activity</span>
                History
              </button>

              <button (click)="triggerUpload(item.file_type, item.file_id)"
                      [disabled]="isUploadingFile()"
                      class="flex items-center gap-2 px-3 py-1.5 border border-ui-border rounded-lg text-xs font-semibold hover:bg-blue-50 hover:text-primary hover:border-blue-200 transition-colors disabled:opacity-50">
                <span class="material-symbols-outlined text-[16px]">upload</span>
                {{ item.uploaded_at ? 'Replace' : 'Upload' }}
              </button>
            </div>
          </div>

          <!-- Version history panel -->
          <div *ngIf="expandedFileType() === item.file_type" class="border-t border-slate-100 bg-slate-50/60 px-6 py-4">
            <p class="text-[11px] font-bold text-text-gray uppercase tracking-wider mb-3">
              Version History — {{ formatFileType(item.file_type) }}
            </p>

            <!-- Loading versions -->
            <div *ngIf="loadingVersionsFor() === item.file_type" class="py-4 flex justify-center">
              <div class="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
            </div>

            <!-- Empty state -->
            <div *ngIf="loadingVersionsFor() !== item.file_type && getVersions(item.file_type).length === 0"
                 class="text-xs text-text-gray text-center py-3">
              No version history available.
            </div>

            <!-- Versions list -->
            <div *ngIf="loadingVersionsFor() !== item.file_type && getVersions(item.file_type).length > 0"
                 class="flex flex-col gap-2">
              <div *ngFor="let v of getVersions(item.file_type)"
                   class="flex items-center justify-between bg-white rounded-lg border border-slate-200 px-4 py-2.5">
                <div class="flex items-center gap-3">
                  <div class="w-8 h-8 rounded-lg bg-blue-50 text-primary flex items-center justify-center shrink-0">
                    <span class="text-xs font-bold">v{{ v.version }}</span>
                  </div>
                  <div>
                    <p class="text-xs font-semibold text-text-dark truncate max-w-xs" [title]="v.original_filename">
                      {{ v.original_filename }}
                    </p>
                    <p class="text-[10px] text-text-gray">
                      {{ formatDateTime(v.uploaded_at) }} · {{ formatBytes(v.file_size) }}
                    </p>
                  </div>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase"
                        [ngClass]="getStatusBadgeClass(v.status)">{{ v.status }}</span>
                  <button (click)="downloadVersion(v)"
                          [disabled]="downloadingVersionId() === v.id"
                          class="flex items-center gap-1 px-2.5 py-1 border border-slate-200 rounded-lg text-[11px] font-semibold hover:bg-blue-50 hover:text-primary hover:border-blue-200 transition-colors disabled:opacity-50">
                    <span *ngIf="downloadingVersionId() !== v.id" class="material-symbols-outlined text-[14px]">download</span>
                    <span *ngIf="downloadingVersionId() === v.id" class="animate-spin material-symbols-outlined text-[14px]">progress_activity</span>
                    {{ downloadingVersionId() === v.id ? '...' : 'Download' }}
                  </button>
                </div>
              </div>
            </div>
          </div>

        </li>
      </ul>
    </div>

    <!-- Hidden File Input -->
    <input type="file" #fileInput class="hidden" (change)="onFileSelected($event)" accept=".pdf,.txt"/>
  `
})
export class DoctorCourseDetailsComponent implements OnInit {
  private doctorService = inject(DoctorService);
  private statsService = inject(StatsService);
  private alertService = inject(AlertService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  assignmentId: number | null = null;
  assignment = signal<CourseAssignment | null>(null);
  checklist = signal<CourseChecklist | null>(null);
  courseStats = signal<any | null>(null);
  isLoading = signal<boolean>(true);
  isUploadingFile = signal<boolean>(false);
  errorMessage = '';

  activeFileType: string | null = null;
  activeFileId: number | null = null;  // tracks existing file_id for replace vs upload

  // Version history state
  expandedFileType = signal<string | null>(null);
  loadingVersionsFor = signal<string | null>(null);
  downloadingVersionId = signal<number | null>(null);
  private versionsCache = new Map<string, AcademicFile[]>();

  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      const id = params['id'];
      if (id) {
        this.assignmentId = +id;
        this.loadChecklist();
      } else {
        this.router.navigate(['/doctor-dashboard/my-courses']);
      }
    });
  }

  loadChecklist(): void {
    if (!this.assignmentId) return;
    this.isLoading.set(true);

    this.doctorService.getMyCourse(this.assignmentId).subscribe({
      next: (assignmentObj) => {
        forkJoin({
          checklist: this.doctorService.getMyCourseChecklist(this.assignmentId!),
          stats: this.statsService.getDoctorCourseDrilldown(assignmentObj.course_id)
        }).subscribe({
          next: (res) => {
            this.assignment.set(assignmentObj);
            this.checklist.set(res.checklist);
            this.courseStats.set(res.stats);
            this.isLoading.set(false);
          },
          error: (err) => {
            this.isLoading.set(false);
            this.alertService.showAlert(err?.error?.detail || 'Failed to load course details and statistics.', 'danger');
          }
        });
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to load course metadata.', 'danger');
      }
    });
  }

  // ── Version History ──────────────────────────────────────────────────────

  toggleHistory(item: ChecklistItem): void {
    if (this.expandedFileType() === item.file_type) {
      this.expandedFileType.set(null);
      return;
    }

    this.expandedFileType.set(item.file_type);

    if (this.versionsCache.has(item.file_type)) return;

    if (!this.assignmentId) return;
    this.loadingVersionsFor.set(item.file_type);

    this.doctorService.getMyCourseFileVersions(this.assignmentId, item.file_type).subscribe({
      next: (versions) => {
        const sorted = [...versions].sort((a, b) => b.version - a.version);
        this.versionsCache.set(item.file_type, sorted);
        this.loadingVersionsFor.set(null);
      },
      error: (err) => {
        this.loadingVersionsFor.set(null);
        this.alertService.showAlert(err?.error?.detail || 'Failed to load version history.', 'danger');
      }
    });
  }

  getVersions(fileType: string): AcademicFile[] {
    return this.versionsCache.get(fileType) ?? [];
  }

  downloadVersion(file: AcademicFile): void {
    if (!this.assignmentId) return;
    this.downloadingVersionId.set(file.id);
    const url = this.doctorService.getMyCourseFileDownloadUrl(this.assignmentId, file.id);
    this.doctorService.downloadFileAsBlob(url).subscribe({
      next: (blob) => {
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = file.original_filename || `file-v${file.version}`;
        link.click();
        URL.revokeObjectURL(objectUrl);
        this.downloadingVersionId.set(null);
      },
      error: (err) => {
        this.downloadingVersionId.set(null);
        this.alertService.showAlert(err?.error?.detail || 'Failed to download file.', 'danger');
      }
    });
  }

  // ── Upload ───────────────────────────────────────────────────────────────

  triggerUpload(fileType: string, fileId: number | null): void {
    this.activeFileType = fileType;
    this.activeFileId = fileId;
    this.fileInput.nativeElement.value = '';
    this.fileInput.nativeElement.click();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0 || !this.assignmentId || !this.activeFileType) return;

    const file = input.files[0];
    this.isUploadingFile.set(true);
    this.errorMessage = '';

    const afterSuccess = () => {
      this.isUploadingFile.set(false);
      this.versionsCache.delete(this.activeFileType!);
      this.activeFileType = null;
      this.activeFileId = null;
      this.expandedFileType.set(null);
      this.loadChecklist();
    };

    const afterError = (err: any) => {
      this.isUploadingFile.set(false);
      this.errorMessage = err?.error?.detail || 'Failed to upload file. Make sure size <= 10MB and type is .pdf or .txt';
    };

    if (this.activeFileId) {
      this.doctorService.replaceAcademicFile(this.activeFileId, file).subscribe({
        next: afterSuccess, error: afterError
      });
    } else {
      this.doctorService.uploadAcademicFile(this.assignmentId, this.activeFileType, file).subscribe({
        next: afterSuccess, error: afterError
      });
    }
  }

  // ── Helpers ──────────────────────────────────────────────────────────────

  completionRate(): number {
    const list = this.checklist();
    if (!list || list.items.length === 0) return 0;
    const approved = list.items.filter(x => x.status === 'approved').length;
    return Math.round((approved / list.items.length) * 100);
  }

  getBgClass(status: string): string {
    if (status === 'approved') return 'bg-emerald-50 text-emerald-600';
    if (status === 'pending') return 'bg-amber-50 text-amber-600';
    if (status === 'rejected') return 'bg-red-50 text-red-600';
    return 'bg-slate-100 text-slate-400';
  }

  getIcon(status: string): string {
    if (status === 'approved') return 'check_circle';
    if (status === 'pending') return 'schedule';
    if (status === 'rejected') return 'cancel';
    return 'upload_file';
  }

  getStatusBadgeClass(status: string): string {
    if (status === 'approved') return 'bg-emerald-50 text-emerald-700';
    if (status === 'pending') return 'bg-amber-50 text-amber-700';
    if (status === 'rejected') return 'bg-red-50 text-red-700';
    return 'bg-slate-100 text-slate-600';
  }

  formatFileType(type: string): string {
    return type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  }

  formatDateTime(dtStr: string): string {
    return new Date(dtStr).toLocaleString();
  }

  formatBytes(bytes: number): string {
    if (!bytes || bytes === 0) return '0 B';
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return parseFloat((bytes / Math.pow(1024, i)).toFixed(1)) + ' ' + sizes[i];
  }
}
