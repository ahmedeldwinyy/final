import { Component, OnInit, inject, signal, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataTableComponent, TableColumn } from '../../../Components/ui/data-table/data-table.component';
import { ModalComponent } from '../../../Components/ui/modal/modal.component';
import { AdminService } from '../../../Services/admin.service';
import { AlertService } from '../../../Services/alert.service';
import { TemplateResponse, AcademicYear } from '../../../Models/api-models';

@Component({
  selector: 'app-admin-templates',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent, ModalComponent],
  template: `
    <div class="mb-10 flex justify-between items-center">
      <div>
        <h1 class="font-manrope text-3xl font-bold text-text-dark">Document Templates</h1>
        <p class="text-text-gray mt-1">Manage official blank documents and templates for doctors to download.</p>
      </div>
      <div>
        <button (click)="openCreateModal()" class="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors shadow-sm">
          <span class="material-symbols-outlined text-lg">upload_file</span>
          Upload Template
        </button>
      </div>
    </div>

    <!-- Filters Row -->
    <div class="mb-6 flex gap-4 bg-white p-4 rounded-xl border border-ui-border shadow-[0px_4px_20px_rgba(0,0,0,0.02)] items-center">
      <div class="flex items-center gap-2">
        <label class="text-xs font-bold text-text-gray uppercase tracking-wider">Academic Year:</label>
        <select [(ngModel)]="filterYearId" (change)="loadTemplates()" 
                class="px-3 py-1.5 rounded-lg border border-ui-border bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20">
          <option [value]="'all'">All Years & Global</option>
          <option *ngFor="let year of academicYears" [value]="year.id">{{ year.name }}</option>
        </select>
      </div>
      <div class="flex items-center gap-2">
        <label class="text-xs font-bold text-text-gray uppercase tracking-wider">Status:</label>
        <select [(ngModel)]="filterActive" (change)="loadTemplates()" 
                class="px-3 py-1.5 rounded-lg border border-ui-border bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20">
          <option [value]="'all'">All Statuses</option>
          <option [value]="'active'">Active Only</option>
          <option [value]="'inactive'">Inactive Only</option>
        </select>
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
      [showSearch]="true"
      (actionClicked)="onActionClicked($event)">
    </app-data-table>

    <!-- Upload Template Modal -->
    <app-modal [isOpen]="isCreateModalOpen()" title="Upload New Document Template" (close)="isCreateModalOpen.set(false)">
      <div class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-text-dark mb-1">Template Name</label>
          <input type="text" [(ngModel)]="newName" placeholder="e.g. Course Specs Template 2026"
            class="w-full px-4 py-2 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20"/>
        </div>
        
        <div>
          <label class="block text-sm font-medium text-text-dark mb-1">Description</label>
          <textarea [(ngModel)]="newDescription" placeholder="Optional details or instructions..."
            class="w-full px-4 py-2 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20 h-24 resize-none"></textarea>
        </div>

        <div>
          <label class="block text-sm font-medium text-text-dark mb-1">Academic Year Scope</label>
          <select [(ngModel)]="newYearId" class="w-full px-4 py-2 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20">
            <option [ngValue]="null">Global Template (All Years)</option>
            <option *ngFor="let year of academicYears" [ngValue]="year.id">{{ year.name }}</option>
          </select>
        </div>

        <div>
          <label class="block text-sm font-medium text-text-dark mb-1">Select File</label>
          <div (click)="fileInput.click()" 
               class="border-2 border-dashed border-slate-300 hover:border-primary rounded-xl p-6 text-center cursor-pointer bg-slate-50/50 hover:bg-blue-50/10 transition-colors">
            <span class="material-symbols-outlined text-3xl text-text-gray mb-1">cloud_upload</span>
            <p class="text-sm font-bold text-text-dark">{{ selectedFile ? selectedFile.name : 'Click to select document' }}</p>
            <p class="text-xs text-text-gray mt-1">Supports PDF, DOCX, TXT up to 25MB</p>
          </div>
          <input type="file" #fileInput class="hidden" (change)="onFileSelected($event)" accept=".pdf,.doc,.docx,.txt"/>
        </div>
      </div>
      <div modal-footer class="flex gap-2 w-full justify-end">
        <button (click)="isCreateModalOpen.set(false)" class="px-4 py-2 text-text-gray font-medium hover:bg-slate-200 rounded-lg transition-colors">Cancel</button>
        <button (click)="uploadTemplate()" [disabled]="!newName || !selectedFile || isActionRunning()" 
                class="px-4 py-2 bg-primary text-white font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2">
          <span *ngIf="isActionRunning()" class="animate-spin border-2 border-white border-t-transparent rounded-full w-4 h-4"></span>
          Upload
        </button>
      </div>
    </app-modal>

    <!-- Manage Template Modal -->
    <app-modal [isOpen]="isManageModalOpen()" [title]="'Manage Template: ' + selectedTemplate()?.name" (close)="isManageModalOpen.set(false)">
      <div class="space-y-4" *ngIf="selectedTemplate()">
        <div class="p-4 bg-slate-50 rounded-lg border border-ui-border text-sm space-y-2">
          <p class="font-bold text-text-dark">Current Name: <span class="font-normal text-text-gray">{{ selectedTemplate()?.name }}</span></p>
          <p class="font-bold text-text-dark">Description: <span class="font-normal text-text-gray">{{ selectedTemplate()?.description || 'No description provided' }}</span></p>
          <p class="font-bold text-text-dark">Academic Year: 
            <span class="font-normal text-text-gray">
              {{ getYearName(selectedTemplate()?.academic_year_id) }}
            </span>
          </p>
          <p class="font-bold text-text-dark">File Size: <span class="font-normal text-text-gray">{{ formatBytes(selectedTemplate()?.file_size || 0) }}</span></p>
          <p class="font-bold text-text-dark">Created At: <span class="font-normal text-text-gray">{{ selectedTemplate()?.created_at | date:'medium' }}</span></p>
          <p class="font-bold text-text-dark">Updated At: <span class="font-normal text-text-gray">{{ selectedTemplate()?.updated_at | date:'medium' }}</span></p>
          <p class="font-bold text-text-dark">Status: 
            <span class="px-2.5 py-0.5 rounded text-xs font-semibold"
                  [ngClass]="selectedTemplate()?.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'">
              {{ selectedTemplate()?.is_active ? 'Active / Available' : 'Inactive / Disabled' }}
            </span>
          </p>
        </div>

        <div class="border-t border-ui-border pt-4">
          <h4 class="font-bold text-sm text-text-dark mb-3">Update Metadata</h4>
          <div class="space-y-3">
            <div>
              <label class="block text-xs font-medium text-text-gray mb-1">Rename Template</label>
              <input type="text" [(ngModel)]="editName" class="w-full px-3 py-1.5 rounded-lg border border-ui-border text-sm bg-slate-50"/>
            </div>
            <div>
              <label class="block text-xs font-medium text-text-gray mb-1">Edit Description</label>
              <textarea [(ngModel)]="editDescription" class="w-full px-3 py-1.5 rounded-lg border border-ui-border text-sm bg-slate-50 h-20 resize-none"></textarea>
            </div>
            <button (click)="saveTemplateEdits()" [disabled]="isActionRunning() || (editName === selectedTemplate()?.name && editDescription === selectedTemplate()?.description)"
                    class="px-4 py-2 bg-primary text-white text-xs font-bold rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50">
              Save Details
            </button>
          </div>
        </div>

        <div class="border-t border-ui-border pt-4 flex flex-col gap-2">
          <h4 class="font-bold text-sm text-text-dark mb-2">Actions</h4>
          <div class="grid grid-cols-2 gap-3">
            <button (click)="downloadTemplateFile(selectedTemplate()!)" [disabled]="isActionRunning()"
               class="py-2 bg-slate-100 hover:bg-slate-200 text-text-dark font-semibold rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50">
              <span class="material-symbols-outlined text-[16px]">download</span> Download File
            </button>
            <button *ngIf="selectedTemplate()?.is_active" (click)="deactivateTemplate()" [disabled]="isActionRunning()"
                    class="py-2 bg-red-50 hover:bg-red-100 text-red-700 font-semibold rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5">
              <span class="material-symbols-outlined text-[16px]">block</span> Deactivate
            </button>
            <button *ngIf="!selectedTemplate()?.is_active" (click)="restoreTemplate()" [disabled]="isActionRunning()"
                    class="py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5">
              <span class="material-symbols-outlined text-[16px]">restore</span> Restore
            </button>
          </div>
        </div>
      </div>
      <div modal-footer class="flex gap-2 w-full justify-end">
        <button (click)="isManageModalOpen.set(false)" class="px-4 py-2 text-text-gray font-medium hover:bg-slate-200 rounded-lg transition-colors">Close</button>
      </div>
    </app-modal>
  `
})
export class AdminTemplatesComponent implements OnInit {
  private adminService = inject(AdminService);
  private alertService = inject(AlertService);

  columns: TableColumn[] = [
    { key: 'name', label: 'Template Name' },
    { key: 'description', label: 'Description' },
    { key: 'year_name', label: 'Academic Year Scope' },
    { key: 'status', label: 'Status', type: 'badge' },
    { key: 'actions', label: 'Manage', type: 'action', actionIcon: 'settings' }
  ];

  templates = signal<TemplateResponse[]>([]);
  academicYears: AcademicYear[] = [];
  isLoading = signal<boolean>(true);
  isActionRunning = signal<boolean>(false);

  // Filters
  filterYearId: string = 'all';
  filterActive: string = 'all';

  // Modals
  isCreateModalOpen = signal(false);
  isManageModalOpen = signal(false);
  selectedTemplate = signal<TemplateResponse | null>(null);

  // Form states
  newName = '';
  newDescription = '';
  newYearId: number | null = null;
  selectedFile: File | null = null;

  // Edit states
  editName = '';
  editDescription = '';

  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  ngOnInit(): void {
    this.loadAcademicYears();
    this.loadTemplates();
  }

  loadAcademicYears(): void {
    this.adminService.listAcademicYears(true).subscribe({
      next: (res) => this.academicYears = res,
      error: (err) => this.alertService.showAlert(err?.error?.detail || 'Failed to load academic years.', 'danger')
    });
  }

  loadTemplates(): void {
    this.isLoading.set(true);
    const yearIdParam = this.filterYearId === 'all' ? undefined : +this.filterYearId;
    const activeParam = this.filterActive === 'all' ? undefined : (this.filterActive === 'active');

    this.adminService.listTemplates({ academic_year_id: yearIdParam, is_active: activeParam }).subscribe({
      next: (res) => {
        const list = Array.isArray(res) ? res : (res.items || []);
        this.templates.set(list);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to load templates.', 'danger');
      }
    });
  }

  data() {
    return this.templates().map(tmpl => ({
      ...tmpl,
      year_name: this.getYearName(tmpl.academic_year_id),
      status: tmpl.is_active ? 'active' : 'disabled'
    }));
  }

  getYearName(yearId?: number | null): string {
    if (!yearId) return 'Global (All Years)';
    const year = this.academicYears.find(y => y.id === yearId);
    return year ? year.name : `Year #${yearId}`;
  }

  openCreateModal(): void {
    this.newName = '';
    this.newDescription = '';
    this.newYearId = null;
    this.selectedFile = null;
    if (this.fileInput) {
      this.fileInput.nativeElement.value = '';
    }
    this.isCreateModalOpen.set(true);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.selectedFile = input.files[0];
    }
  }

  uploadTemplate(): void {
    if (!this.selectedFile || !this.newName) return;
    this.isActionRunning.set(true);
    
    this.adminService.uploadTemplate(
      this.selectedFile,
      this.newName,
      this.newDescription,
      this.newYearId || undefined
    ).subscribe({
      next: () => {
        this.isActionRunning.set(false);
        this.isCreateModalOpen.set(false);
        this.alertService.showAlert('Template uploaded successfully!', 'success');
        this.loadTemplates();
      },
      error: (err) => {
        this.isActionRunning.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to upload template.', 'danger');
      }
    });
  }

  onActionClicked(event: { action: string, row: any }): void {
    this.adminService.getTemplate(event.row.id).subscribe({
      next: (tmpl) => {
        this.selectedTemplate.set(tmpl);
        this.editName = tmpl.name;
        this.editDescription = tmpl.description || '';
        this.isManageModalOpen.set(true);
      },
      error: (err) => this.alertService.showAlert(err?.error?.detail || 'Failed to fetch template details.', 'danger')
    });
  }

  saveTemplateEdits(): void {
    const tmpl = this.selectedTemplate();
    if (!tmpl) return;
    this.isActionRunning.set(true);

    this.adminService.updateTemplate(tmpl.id, {
      name: this.editName,
      description: this.editDescription
    }).subscribe({
      next: (updated) => {
        this.isActionRunning.set(false);
        this.selectedTemplate.set(updated);
        this.alertService.showAlert('Template updated successfully!', 'success');
        this.loadTemplates();
      },
      error: (err) => {
        this.isActionRunning.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to update template details.', 'danger');
      }
    });
  }

  deactivateTemplate(): void {
    const tmpl = this.selectedTemplate();
    if (!tmpl) return;
    if (!confirm(`Are you sure you want to deactivate template "${tmpl.name}"? Doctors will no longer be able to download it.`)) return;

    this.isActionRunning.set(true);
    this.adminService.deleteTemplate(tmpl.id).subscribe({
      next: (res) => {
        this.isActionRunning.set(false);
        this.selectedTemplate.set(res);
        this.alertService.showAlert('Template deactivated successfully.', 'success');
        this.loadTemplates();
      },
      error: (err) => {
        this.isActionRunning.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to deactivate template.', 'danger');
      }
    });
  }

  restoreTemplate(): void {
    const tmpl = this.selectedTemplate();
    if (!tmpl) return;
    this.isActionRunning.set(true);

    this.adminService.restoreTemplate(tmpl.id).subscribe({
      next: (res) => {
        this.isActionRunning.set(false);
        this.selectedTemplate.set(res);
        this.alertService.showAlert('Template restored and activated successfully!', 'success');
        this.loadTemplates();
      },
      error: (err) => {
        this.isActionRunning.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to restore template.', 'danger');
      }
    });
  }

  getDownloadUrl(templateId?: number): string {
    if (!templateId) return '#';
    return this.adminService.getTemplateDownloadUrl(templateId);
  }

  downloadTemplateFile(tmpl: TemplateResponse): void {
    if (!tmpl) return;
    this.isActionRunning.set(true);
    this.adminService.downloadTemplate(tmpl.id).subscribe({
      next: (blob) => {
        this.isActionRunning.set(false);
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = tmpl.original_filename || `${tmpl.name}.docx`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      },
      error: (err) => {
        this.isActionRunning.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to download template file.', 'danger');
      }
    });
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
