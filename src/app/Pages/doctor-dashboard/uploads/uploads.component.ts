import { Component, OnInit, inject, signal, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataTableComponent, TableColumn } from '../../../Components/ui/data-table/data-table.component';
import { ModalComponent } from '../../../Components/ui/modal/modal.component';
import { DoctorService } from '../../../Services/doctor.service';
import { AlertService } from '../../../Services/alert.service';
import { AcademicFile } from '../../../Models/api-models';

@Component({
  selector: 'app-uploads',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent, ModalComponent],
  template: `
    <div class="mb-10">
      <h1 class="font-manrope text-3xl font-bold text-text-dark">All Uploads</h1>
      <p class="text-text-gray mt-1">History of your uploaded academic files.</p>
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

    <!-- Manage Upload Modal -->
    <app-modal [isOpen]="isManageModalOpen()" title="Manage Academic File" (close)="isManageModalOpen.set(false)">
      <div class="space-y-4" *ngIf="selectedFile()">
        <div class="p-4 bg-slate-50 rounded-lg border border-ui-border">
          <p class="text-sm font-bold text-text-dark truncate">File: <span class="font-normal text-text-gray">{{ selectedFile()?.file }}</span></p>
          <p class="text-sm font-bold text-text-dark mt-1">Course: <span class="font-normal text-text-gray">{{ selectedFile()?.course }}</span></p>
          <p class="text-sm font-bold text-text-dark mt-1">Type: <span class="font-normal text-text-gray">{{ selectedFile()?.type_fmt }}</span></p>
          <p class="text-sm font-bold text-text-dark mt-1">Version: <span class="font-normal text-text-gray">{{ selectedFile()?.version }}</span></p>
          <p class="text-sm font-bold text-text-dark mt-1">Size: <span class="font-normal text-text-gray">{{ selectedFile()?.size_fmt }}</span></p>
          <p class="text-sm font-bold text-text-dark mt-2">Status: 
            <span class="px-2 py-0.5 rounded text-xs font-semibold"
                  [ngClass]="getStatusBadgeClass(selectedFile()?.status)">
              {{ selectedFile()?.status }}
            </span>
          </p>
          <p *ngIf="selectedFile()?.review_feedback" class="text-xs text-red-500 font-medium mt-2">
            Feedback: "{{ selectedFile()?.review_feedback }}"
          </p>
        </div>

        <div class="flex flex-col gap-2">
          <a [href]="downloadUrl" target="_blank"
             class="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-center transition-colors flex items-center justify-center gap-2">
            <span class="material-symbols-outlined text-lg">download</span> Download File
          </a>
          <button (click)="triggerReplace()"
                  class="w-full py-2 border border-ui-border hover:bg-slate-50 text-text-dark font-semibold rounded-lg transition-colors flex items-center justify-center gap-2">
            <span class="material-symbols-outlined text-lg">sync</span> Replace with New Version
          </button>
          <button (click)="deleteFile()"
                  class="w-full py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2">
            <span class="material-symbols-outlined text-lg">delete</span> Delete File
          </button>
        </div>
      </div>
      <div modal-footer class="flex gap-2 w-full justify-end">
        <button (click)="isManageModalOpen.set(false)" class="px-4 py-2 text-text-gray font-medium hover:bg-slate-200 rounded-lg transition-colors">Close</button>
      </div>
    </app-modal>

    <!-- Hidden Input for Replace -->
    <input type="file" #replaceInput class="hidden" (change)="onFileReplaced($event)" accept=".pdf,.txt"/>
  `
})
export class DoctorUploadsComponent implements OnInit {
  private doctorService = inject(DoctorService);
  private alertService = inject(AlertService);

  columns: TableColumn[] = [
    { key: 'file', label: 'File Name' },
    { key: 'course', label: 'Course' },
    { key: 'type_fmt', label: 'File Type' },
    { key: 'status', label: 'Status', type: 'badge' },
    { key: 'date', label: 'Upload Date' },
    { key: 'actions', label: 'Actions', type: 'action', actionIcon: 'settings' }
  ];

  data = signal<any[]>([]);
  isLoading = signal<boolean>(true);

  // Modals status
  isManageModalOpen = signal(false);
  selectedFile = signal<any | null>(null);

  downloadUrl = '';

  @ViewChild('replaceInput') replaceInput!: ElementRef<HTMLInputElement>;

  ngOnInit(): void {
    this.loadUploads();
  }

  loadUploads(): void {
    this.isLoading.set(true);
    this.doctorService.listMyUploadedFiles().subscribe({
      next: (res) => {
        const rawFiles = Array.isArray(res) ? res : (res.items || []);
        const mapped = rawFiles.map((f: AcademicFile) => ({
          id: f.id,
          file: f.original_filename,
          course: f.assignment?.course?.name || 'Unknown',
          type_fmt: f.file_type.replace(/_/g, ' ').toUpperCase(),
          status: f.status,
          version: f.version,
          size_fmt: this.formatBytes(f.file_size),
          review_feedback: f.review_feedback,
          date: new Date(f.uploaded_at).toLocaleDateString()
        }));
        this.data.set(mapped);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to load uploads list.', 'danger');
      }
    });
  }

  onActionClicked(event: { action: string, row: any }): void {
    this.selectedFile.set(event.row);
    this.downloadUrl = this.doctorService.getDownloadUrl(event.row.id);
    this.isManageModalOpen.set(true);
  }

  getStatusBadgeClass(status: string): string {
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

  triggerReplace(): void {
    this.replaceInput.nativeElement.value = '';
    this.replaceInput.nativeElement.click();
  }

  onFileReplaced(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = this.selectedFile();
    if (!input.files || input.files.length === 0 || !file) return;

    this.isLoading.set(true);
    this.isManageModalOpen.set(false);

    this.doctorService.replaceAcademicFile(file.id, input.files[0]).subscribe({
      next: () => {
        this.loadUploads();
        this.alertService.showAlert('File replaced successfully!', 'success');
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to replace file.', 'danger');
      }
    });
  }

  deleteFile(): void {
    const file = this.selectedFile();
    if (!file) return;

    if (confirm(`Are you sure you want to delete ${file.file}?`)) {
      this.isLoading.set(true);
      this.isManageModalOpen.set(false);
      this.doctorService.deleteAcademicFile(file.id).subscribe({
        next: () => {
          this.loadUploads();
          this.alertService.showAlert('File deleted successfully.', 'success');
        },
        error: (err) => {
          this.isLoading.set(false);
          this.alertService.showAlert(err?.error?.detail || 'Failed to delete file.', 'danger');
        }
      });
    }
  }
}
