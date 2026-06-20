import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DoctorService } from '../../../Services/doctor.service';
import { AlertService } from '../../../Services/alert.service';
import { TemplateResponse, CourseAssignment } from '../../../Models/api-models';

@Component({
  selector: 'app-templates',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="mb-10 flex flex-col md:flex-row md:justify-between md:items-center gap-4">
      <div>
        <h1 class="font-manrope text-3xl font-bold text-text-dark">Templates</h1>
        <p class="text-text-gray mt-1">Download official university templates for your courses.</p>
      </div>
      
      <!-- Course Selector -->
      <div class="flex items-center gap-2 shrink-0" *ngIf="courses().length > 0">
        <label class="text-sm font-bold text-text-gray shrink-0">For Course:</label>
        <select [value]="selectedAssignmentId() || ''" (change)="onCourseChange($event)"
                class="px-4 py-2 rounded-xl border border-ui-border bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 font-semibold text-text-dark shadow-sm min-w-[220px]">
          <option *ngFor="let c of courses()" [value]="c.id">{{ c.course?.name }} ({{ c.course?.code }})</option>
        </select>
      </div>
    </div>

    <!-- Loading -->
    <div *ngIf="isLoading()" class="py-12 flex justify-center">
      <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
    </div>

    <!-- No Assigned Courses -->
    <div *ngIf="!isLoading() && courses().length === 0" class="py-12 text-center text-text-gray bg-white rounded-xl border border-ui-border shadow-sm">
      <span class="material-symbols-outlined text-4xl text-text-gray/50 mb-2">assignment_late</span>
      <p class="font-semibold">No assigned courses found.</p>
      <p class="text-xs text-text-gray/80 mt-1">Contact administration to assign courses to your account.</p>
    </div>

    <!-- No Templates -->
    <div *ngIf="!isLoading() && courses().length > 0 && templates().length === 0" class="py-12 text-center text-text-gray bg-white rounded-xl border border-ui-border shadow-sm">
      <span class="material-symbols-outlined text-4xl text-text-gray/50 mb-2">description</span>
      <p class="font-semibold">No templates found for this course's academic year.</p>
      <p class="text-xs text-text-gray/80 mt-1">Please ask quality administration to upload templates.</p>
    </div>

    <!-- Grid -->
    <div *ngIf="!isLoading() && templates().length > 0" class="grid grid-cols-1 md:grid-cols-3 gap-6 animate-[fadeIn_0.3s_ease-out]">
      <div *ngFor="let template of templates()" class="bg-white p-6 rounded-xl border border-ui-border shadow-[0px_4px_20px_rgba(0,0,0,0.04)] flex flex-col items-center text-center hover:shadow-[0px_6px_24px_rgba(0,0,0,0.06)] hover:border-slate-300 transition-all duration-200">
        <div class="w-16 h-16 bg-blue-50 text-primary rounded-2xl flex items-center justify-center mb-4">
          <span class="material-symbols-outlined text-3xl">description</span>
        </div>
        <h3 class="font-bold text-base text-text-dark mb-1 truncate max-w-full" [title]="template.name">{{ template.name }}</h3>
        <p class="text-xs text-text-gray mb-1 min-h-[32px] line-clamp-2">{{ template.description || 'Standard official template' }}</p>
        <p class="text-[10px] text-text-gray/70 mb-6">Size: {{ formatBytes(template.file_size) }}</p>
        
        <button (click)="downloadTemplate(template)"
                [disabled]="downloadingId() === template.id"
                class="w-full flex items-center justify-center gap-2 py-2 border border-ui-border rounded-lg text-sm font-semibold hover:bg-slate-50 transition-colors mt-auto disabled:opacity-60 disabled:cursor-not-allowed">
          <span *ngIf="downloadingId() !== template.id" class="material-symbols-outlined text-[18px]">download</span>
          <span *ngIf="downloadingId() === template.id" class="animate-spin material-symbols-outlined text-[18px]">progress_activity</span>
          {{ downloadingId() === template.id ? 'Downloading...' : 'Download File' }}
        </button>
      </div>
    </div>
  `
})
export class DoctorTemplatesComponent implements OnInit {
  private doctorService = inject(DoctorService);
  private alertService = inject(AlertService);

  courses = signal<CourseAssignment[]>([]);
  selectedAssignmentId = signal<number | null>(null);
  templates = signal<TemplateResponse[]>([]);
  isLoading = signal<boolean>(true);
  downloadingId = signal<number | null>(null);

  ngOnInit(): void {
    this.loadCourses();
  }

  loadCourses(): void {
    this.isLoading.set(true);
    this.doctorService.listMyCourses().subscribe({
      next: (res) => {
        this.courses.set(res);
        if (res.length > 0) {
          this.selectedAssignmentId.set(res[0].id);
          this.loadTemplates(res[0].id);
        } else {
          this.isLoading.set(false);
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to load assigned courses.', 'danger');
      }
    });
  }

  loadTemplates(assignmentId: number): void {
    this.isLoading.set(true);
    this.doctorService.getMyCourseTemplates(assignmentId).subscribe({
      next: (res) => {
        this.templates.set(res);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to load course templates.', 'danger');
      }
    });
  }

  onCourseChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    if (val) {
      const id = +val;
      this.selectedAssignmentId.set(id);
      this.loadTemplates(id);
    } else {
      this.selectedAssignmentId.set(null);
      this.templates.set([]);
    }
  }

  downloadTemplate(template: TemplateResponse): void {
    const assignmentId = this.selectedAssignmentId();
    if (!assignmentId) return;

    this.downloadingId.set(template.id);
    const url = this.doctorService.getMyCourseTemplateDownloadUrl(assignmentId, template.id);

    this.doctorService.downloadFileAsBlob(url).subscribe({
      next: (blob) => {
        const ext = this.guessExtension(blob.type, template.name);
        const fileName = template.name.includes('.') ? template.name : `${template.name}${ext}`;
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = fileName;
        link.click();
        URL.revokeObjectURL(objectUrl);
        this.downloadingId.set(null);
      },
      error: (err) => {
        this.downloadingId.set(null);
        this.alertService.showAlert(err?.error?.detail || 'Failed to download template. Please try again.', 'danger');
      }
    });
  }

  private guessExtension(mimeType: string, name: string): string {
    if (mimeType.includes('pdf')) return '.pdf';
    if (mimeType.includes('word') || mimeType.includes('docx')) return '.docx';
    if (mimeType.includes('text')) return '.txt';
    return '';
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
