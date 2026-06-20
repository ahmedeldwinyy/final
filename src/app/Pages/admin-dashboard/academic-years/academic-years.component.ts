import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataTableComponent, TableColumn } from '../../../Components/ui/data-table/data-table.component';
import { ModalComponent } from '../../../Components/ui/modal/modal.component';
import { AdminService } from '../../../Services/admin.service';
import { AlertService } from '../../../Services/alert.service';
import { AcademicYear } from '../../../Models/api-models';

@Component({
  selector: 'app-academic-years',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent, ModalComponent],
  template: `
    <div class="mb-10 flex justify-between items-center">
      <div>
        <h1 class="font-manrope text-3xl font-bold text-text-dark">Academic Years</h1>
        <p class="text-text-gray mt-1">Review and manage institutional timelines.</p>
      </div>
      <div class="flex items-center gap-3">
        <button (click)="openCloneModal()" class="flex items-center gap-2 px-4 py-2 border border-ui-border rounded-lg text-sm font-semibold text-text-dark hover:bg-slate-50 transition-colors">
          <span class="material-symbols-outlined text-lg">content_copy</span>
          Clone Previous Year
        </button>
        <button (click)="isCreateModalOpen.set(true)" class="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors shadow-sm">
          <span class="material-symbols-outlined text-lg">add</span>
          Create New Year
        </button>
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
      (actionClicked)="onActionClicked($event)">
    </app-data-table>

    <!-- Create Year Modal -->
    <app-modal [isOpen]="isCreateModalOpen()" title="Create New Academic Year" (close)="isCreateModalOpen.set(false)">
      <div class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-text-dark mb-1">Year Name</label>
          <input type="text" [(ngModel)]="newName" placeholder="e.g. 2027 - 2028"
            class="w-full px-4 py-2 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20"/>
        </div>
      </div>
      <div modal-footer class="flex gap-2 w-full justify-end">
        <button (click)="isCreateModalOpen.set(false)" class="px-4 py-2 text-text-gray font-medium hover:bg-slate-200 rounded-lg transition-colors">Cancel</button>
        <button (click)="createYear()" [disabled]="!newName" class="px-4 py-2 bg-primary text-white font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50">Create</button>
      </div>
    </app-modal>

    <!-- Clone Year Modal -->
    <app-modal [isOpen]="isCloneModalOpen()" title="Clone Previous Academic Year" (close)="isCloneModalOpen.set(false)">
      <div class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-text-dark mb-1">Source Year</label>
          <select [(ngModel)]="cloneSourceId" class="w-full px-4 py-2 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20">
            <option [ngValue]="null">Select Year to clone from...</option>
            <option *ngFor="let year of rawYears" [ngValue]="year.id">{{ year.name }}</option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-text-dark mb-1">New Year Name</label>
          <input type="text" [(ngModel)]="cloneNewName" placeholder="e.g. 2028 - 2029"
            class="w-full px-4 py-2 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20"/>
        </div>
      </div>
      <div modal-footer class="flex gap-2 w-full justify-end">
        <button (click)="isCloneModalOpen.set(false)" class="px-4 py-2 text-text-gray font-medium hover:bg-slate-200 rounded-lg transition-colors">Cancel</button>
        <button (click)="cloneYear()" [disabled]="!cloneSourceId || !cloneNewName" class="px-4 py-2 bg-primary text-white font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50">Clone</button>
      </div>
    </app-modal>

    <!-- Manage Year Modal -->
    <app-modal [isOpen]="isManageModalOpen()" title="Manage Academic Year" (close)="isManageModalOpen.set(false)">
      <div class="space-y-4" *ngIf="selectedYear()">
        <div class="p-4 bg-slate-50 rounded-lg border border-ui-border space-y-1">
          <p class="text-sm font-bold text-text-dark">Year Name: <span class="font-normal text-text-gray">{{ selectedYear()?.name }}</span></p>
          <p class="text-sm font-bold text-text-dark">Created At: <span class="font-normal text-text-gray">{{ selectedYear()?.created_at_fmt }}</span></p>
          <p class="text-sm font-bold text-text-dark">Last Updated: <span class="font-normal text-text-gray">{{ selectedYear()?.updated_at_fmt }}</span></p>
          <p class="text-sm font-bold text-text-dark mt-2">Current Status: 
            <span class="px-2 py-0.5 rounded text-xs font-semibold"
                  [ngClass]="selectedYear()?.is_active ? 'bg-emerald-50 text-emerald-700' : (selectedYear()?.is_archived ? 'bg-slate-100 text-slate-600' : 'bg-amber-50 text-amber-700')">
              {{ selectedYear()?.status }}
            </span>
          </p>
        </div>

        <!-- Rename Section -->
        <div class="border-t border-ui-border pt-4">
          <label class="block text-xs font-medium text-text-gray mb-1">Rename Academic Year</label>
          <div class="flex gap-2">
            <input type="text" [(ngModel)]="editYearName" placeholder="e.g. 2027 - 2028"
              class="flex-1 px-3 py-1.5 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm"/>
            <button (click)="renameYear()" [disabled]="!editYearName || editYearName === selectedYear()?.name"
              class="px-4 py-1.5 bg-primary text-white font-medium rounded-lg hover:bg-blue-700 transition-colors text-sm disabled:opacity-50">
              Save
            </button>
          </div>
        </div>

        <div class="flex flex-col gap-2 pt-2 border-t border-ui-border">
          <button *ngIf="!selectedYear()?.is_active" (click)="activateYear()"
                  class="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2">
            <span class="material-symbols-outlined text-lg">check_circle</span> Set as Active Current Year
          </button>
          <button *ngIf="!selectedYear()?.is_archived" (click)="archiveYear()"
                  class="w-full py-2 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2">
            <span class="material-symbols-outlined text-lg">archive</span> Archive Academic Year
          </button>
          <button *ngIf="selectedYear()?.is_archived" (click)="unarchiveYear()"
                  class="w-full py-2 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2">
            <span class="material-symbols-outlined text-lg">unarchive</span> Unarchive Academic Year
          </button>
        </div>
      </div>
      <div modal-footer class="flex gap-2 w-full justify-end">
        <button (click)="isManageModalOpen.set(false)" class="px-4 py-2 text-text-gray font-medium hover:bg-slate-200 rounded-lg transition-colors">Close</button>
      </div>
    </app-modal>
  `
})
export class AdminAcademicYearsComponent implements OnInit {
  private adminService = inject(AdminService);
  private alertService = inject(AlertService);

  columns: TableColumn[] = [
    { key: 'name', label: 'Year Name' },
    { key: 'created_at_fmt', label: 'Created At' },
    { key: 'status', label: 'Status', type: 'badge' },
    { key: 'actions', label: 'Actions', type: 'action', actionIcon: 'settings' }
  ];

  data = signal<any[]>([]);
  isLoading = signal<boolean>(true);

  // Modals status
  isCreateModalOpen = signal(false);
  isCloneModalOpen = signal(false);
  isManageModalOpen = signal(false);

  // Form states
  newName = '';
  cloneSourceId: number | null = null;
  cloneNewName = '';
  rawYears: AcademicYear[] = [];
  selectedYear = signal<any | null>(null);
  editYearName = '';

  ngOnInit(): void {
    this.loadYears();
  }

  loadYears(): void {
    this.isLoading.set(true);
    this.adminService.listAcademicYears(true).subscribe({
      next: (res) => {
        this.rawYears = res;
        const mapped = res.map(y => ({
          id: y.id,
          name: y.name,
          created_at_fmt: new Date(y.created_at).toLocaleString(),
          updated_at_fmt: y.updated_at ? new Date(y.updated_at).toLocaleString() : 'N/A',
          status: y.is_active ? 'Active' : (y.is_archived ? 'Archived' : 'Inactive'),
          is_active: y.is_active,
          is_archived: y.is_archived
        }));
        this.data.set(mapped);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to load academic years.', 'danger');
      }
    });
  }

  createYear(): void {
    if (!this.newName) return;
    this.adminService.createAcademicYear({ name: this.newName }).subscribe({
      next: () => {
        this.newName = '';
        this.isCreateModalOpen.set(false);
        this.loadYears();
        this.alertService.showAlert('Academic year created successfully!', 'success');
      },
      error: (err) => {
        const errMsg = err?.error?.detail || 'Failed to create academic year.';
        this.alertService.showAlert(errMsg, 'danger');
      }
    });
  }

  openCloneModal(): void {
    this.cloneSourceId = null;
    this.cloneNewName = '';
    this.isCloneModalOpen.set(true);
  }

  cloneYear(): void {
    if (!this.cloneSourceId || !this.cloneNewName) return;
    this.adminService.cloneAcademicYear(this.cloneSourceId, this.cloneNewName).subscribe({
      next: () => {
        this.isCloneModalOpen.set(false);
        this.loadYears();
        this.alertService.showAlert('Academic year structure cloned successfully!', 'success');
      },
      error: (err) => {
        const errMsg = err?.error?.detail || 'Failed to clone academic year.';
        this.alertService.showAlert(errMsg, 'danger');
      }
    });
  }

  onActionClicked(event: { action: string, row: any }): void {
    this.selectedYear.set(event.row);
    this.editYearName = event.row.name;
    this.isManageModalOpen.set(true);
  }

  activateYear(): void {
    const year = this.selectedYear();
    if (!year) return;

    if (!confirm(`Are you sure you want to activate "${year.name}"? This will automatically deactivate all other academic years.`)) return;

    this.adminService.activateAcademicYear(year.id).subscribe({
      next: () => {
        this.isManageModalOpen.set(false);
        this.loadYears();
        this.alertService.showAlert('Academic year activated successfully!', 'success');
      },
      error: (err) => {
        const errMsg = err?.error?.detail || 'Failed to activate academic year.';
        this.alertService.showAlert(errMsg, 'danger');
      }
    });
  }

  archiveYear(): void {
    const year = this.selectedYear();
    if (!year) return;

    if (!confirm(`Are you sure you want to archive "${year.name}"?`)) return;

    this.adminService.archiveAcademicYear(year.id).subscribe({
      next: () => {
        this.isManageModalOpen.set(false);
        this.loadYears();
        this.alertService.showAlert('Academic year archived successfully!', 'success');
      },
      error: (err) => {
        const errMsg = err?.error?.detail || 'Failed to archive academic year.';
        this.alertService.showAlert(errMsg, 'danger');
      }
    });
  }

  unarchiveYear(): void {
    const year = this.selectedYear();
    if (!year) return;

    this.adminService.unarchiveAcademicYear(year.id).subscribe({
      next: () => {
        this.isManageModalOpen.set(false);
        this.loadYears();
        this.alertService.showAlert('Academic year unarchived successfully!', 'success');
      },
      error: (err) => {
        const errMsg = err?.error?.detail || 'Failed to unarchive academic year.';
        this.alertService.showAlert(errMsg, 'danger');
      }
    });
  }

  renameYear(): void {
    const year = this.selectedYear();
    if (!year || !this.editYearName) return;
    this.adminService.updateAcademicYear(year.id, { name: this.editYearName }).subscribe({
      next: () => {
        this.isManageModalOpen.set(false);
        this.loadYears();
        this.alertService.showAlert('Academic year updated successfully!', 'success');
      },
      error: (err) => {
        const errMsg = err?.error?.detail || 'Failed to update academic year.';
        this.alertService.showAlert(errMsg, 'danger');
      }
    });
  }
}
