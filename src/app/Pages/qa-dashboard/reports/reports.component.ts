import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpParams } from '@angular/common/http';
import { AdminService } from '../../../Services/admin.service';
import { QualityService } from '../../../Services/quality.service';
import { AlertService } from '../../../Services/alert.service';
import { AcademicYear, Program } from '../../../Models/api-models';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="mb-10">
      <h1 class="font-manrope text-3xl font-bold text-text-dark">Export Reports</h1>
      <p class="text-text-gray mt-1">Generate and download faculty progress reports.</p>
    </div>

    <!-- Loading -->
    <div *ngIf="isLoading()" class="py-12 flex justify-center">
      <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
    </div>

    <div *ngIf="!isLoading()" class="bg-white p-8 rounded-xl border border-ui-border shadow-[0px_4px_20px_rgba(0,0,0,0.04)] max-w-2xl">
      <div class="space-y-6">
        <div>
          <label class="block text-sm font-medium text-text-dark mb-2">Report Type</label>
          <select [(ngModel)]="selectedReportType" class="w-full px-4 py-3 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20">
            <option value="completion">Comprehensive Progress Report</option>
            <option value="missing-files">Missing Files Report</option>
            <option value="approval-stats">Approval Stats Report</option>
          </select>
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium text-text-dark mb-2">Academic Year</label>
            <select [(ngModel)]="selectedYearId" class="w-full px-4 py-3 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20">
              <option [ngValue]="null">All Years</option>
              <option *ngFor="let year of years" [ngValue]="year.id">{{ year.name }}</option>
            </select>
          </div>
          <div *ngIf="selectedReportType !== 'approval-stats'">
            <label class="block text-sm font-medium text-text-dark mb-2">Program</label>
            <select [(ngModel)]="selectedDeptId" class="w-full px-4 py-3 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20">
              <option [ngValue]="null">All Programs</option>
              <option *ngFor="let dept of departments" [ngValue]="dept.id">{{ dept.name }}</option>
            </select>
          </div>
        </div>
        <div>
          <label class="block text-sm font-medium text-text-dark mb-2">Export Format</label>
          <select [(ngModel)]="selectedFormat" class="w-full px-4 py-3 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20">
            <option value="excel">Excel Sheet (.xlsx)</option>
            <option value="csv">CSV Format (.csv)</option>
          </select>
        </div>
      </div>
      
      <div class="mt-8 flex gap-4 pt-6 border-t border-slate-100">
        <button (click)="exportReport()" 
                [disabled]="isExporting()"
                class="flex items-center justify-center gap-2 flex-1 py-3 bg-primary text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50">
          <span class="material-symbols-outlined">download</span>
          {{ isExporting() ? 'Exporting...' : 'Export & Download Report' }}
        </button>
      </div>
    </div>
  `
})
export class QaReportsComponent implements OnInit {
  private adminService = inject(AdminService);
  private qualityService = inject(QualityService);
  private alertService = inject(AlertService);
  private http = inject(HttpClient);

  isLoading = signal(true);
  isExporting = signal(false);

  years: AcademicYear[] = [];
  departments: Program[] = [];

  // Form states
  selectedReportType = 'completion';
  selectedYearId: number | null = null;
  selectedDeptId: number | null = null;
  selectedFormat = 'excel';

  ngOnInit(): void {
    this.loadFilterData();
  }

  loadFilterData(): void {
    this.isLoading.set(true);
    // Load academic years and departments/programs
    this.adminService.listAcademicYears(true).subscribe({
      next: (yrs) => {
        this.years = yrs;
        const activeY = yrs.find(y => y.is_active);
        this.selectedYearId = activeY ? activeY.id : null;

        this.adminService.listPrograms().subscribe({
          next: (depts) => {
            this.departments = depts.filter(d => d.is_active);
            this.isLoading.set(false);
          },
          error: (err) => {
            this.isLoading.set(false);
            this.alertService.showAlert(err?.error?.detail || 'Failed to load academic programs lists.', 'danger');
          }
        });
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to load academic years lists.', 'danger');
      }
    });
  }

  exportReport(): void {
    this.isExporting.set(true);

    let url = '';
    if (this.selectedReportType === 'completion') {
      url = this.qualityService.getCompletionReportUrl();
    } else if (this.selectedReportType === 'missing-files') {
      url = this.qualityService.getMissingFilesReportUrl();
    } else {
      url = this.qualityService.getApprovalStatsReportUrl();
    }

    let httpParams = new HttpParams().set('format', this.selectedFormat);
    if (this.selectedYearId !== null) {
      httpParams = httpParams.set('year_id', this.selectedYearId);
    }
    if (this.selectedReportType !== 'approval-stats' && this.selectedDeptId !== null) {
      httpParams = httpParams.set('program_id', this.selectedDeptId);
    }

    this.http.get(url, { responseType: 'blob', params: httpParams }).subscribe({
      next: (blob) => {
        const fileExtension = this.selectedFormat === 'excel' ? 'xlsx' : 'csv';
        const fileName = `${this.selectedReportType}_report_${new Date().toISOString().split('T')[0]}.${fileExtension}`;
        
        const objectUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = objectUrl;
        a.download = fileName;
        a.click();
        
        URL.revokeObjectURL(objectUrl);
        this.isExporting.set(false);
        this.alertService.showAlert('Report exported successfully!', 'success');
      },
      error: (err) => {
        this.isExporting.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to export report. Please try again.', 'danger');
      }
    });
  }
}
