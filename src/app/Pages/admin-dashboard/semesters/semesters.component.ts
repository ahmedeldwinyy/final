import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataTableComponent, TableColumn } from '../../../Components/ui/data-table/data-table.component';
import { ModalComponent } from '../../../Components/ui/modal/modal.component';
import { AdminService } from '../../../Services/admin.service';
import { AlertService } from '../../../Services/alert.service';
import { Semester } from '../../../Models/api-models';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-semesters',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent, ModalComponent],
  template: `
    <div class="mb-10 flex justify-between items-center">
      <div>
        <h1 class="font-manrope text-3xl font-bold text-text-dark">Semesters</h1>
        <p class="text-text-gray mt-1">Manage semesters.</p>
      </div>
      <div class="flex items-center gap-3">
        <!-- Toggle active/disabled -->
        <button (click)="showDisabled.set(!showDisabled())" 
                [ngClass]="showDisabled() ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100' : 'bg-slate-50 border-ui-border text-text-dark hover:bg-slate-100'"
                class="flex items-center gap-2 px-4 py-2 border rounded-lg text-sm font-semibold transition-colors">
          <span class="material-symbols-outlined text-lg">{{ showDisabled() ? 'check_circle' : 'archive' }}</span>
          {{ showDisabled() ? 'View Active' : 'View Disabled' }}
        </button>

        <button (click)="isCreateModalOpen.set(true)" class="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors shadow-sm">
          <span class="material-symbols-outlined text-lg">add</span>
          Add Semester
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

    <!-- Create Semester Modal -->
    <app-modal [isOpen]="isCreateModalOpen()" title="Add New Semester" (close)="isCreateModalOpen.set(false)">
      <div class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-text-dark mb-1">Semester Name</label>
          <input type="text" [(ngModel)]="semName" placeholder="e.g. First Semester"
            class="w-full px-4 py-2 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20"/>
        </div>
        <div>
          <label class="block text-sm font-medium text-text-dark mb-1">Display Order Index</label>
          <input type="number" [(ngModel)]="semOrder" placeholder="e.g. 1"
            class="w-full px-4 py-2 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20"/>
        </div>
      </div>
      <div modal-footer class="flex gap-2 w-full justify-end">
        <button (click)="isCreateModalOpen.set(false)" class="px-4 py-2 text-text-gray font-medium hover:bg-slate-200 rounded-lg transition-colors">Cancel</button>
        <button (click)="createSemester()" [disabled]="!semName" class="px-4 py-2 bg-primary text-white font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50">Add</button>
      </div>
    </app-modal>

    <!-- Manage Semester Modal -->
    <app-modal [isOpen]="isManageModalOpen()" title="Manage Semester" (close)="isManageModalOpen.set(false)">
      <div class="space-y-4" *ngIf="selectedSemester()">
        <div class="p-4 bg-slate-50 rounded-lg border border-ui-border space-y-1">
          <p class="text-sm font-bold text-text-dark">Semester Name: <span class="font-normal text-text-gray">{{ selectedSemester()?.name }}</span></p>
          <p class="text-sm font-bold text-text-dark">Display Order: <span class="font-normal text-text-gray">{{ selectedSemester()?.order }}</span></p>
          <p class="text-sm font-bold text-text-dark">Created At: <span class="font-normal text-text-gray">{{ selectedSemester()?.created_at_fmt }}</span></p>
          <p class="text-sm font-bold text-text-dark">Last Updated: <span class="font-normal text-text-gray">{{ selectedSemester()?.updated_at_fmt }}</span></p>
          <p class="text-sm font-bold text-text-dark mt-2">Status: 
            <span class="px-2 py-0.5 rounded text-xs font-semibold"
                  [ngClass]="selectedSemester()?.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'">
              {{ selectedSemester()?.status }}
            </span>
          </p>
        </div>

        <!-- Edit Section -->
        <div class="border-t border-ui-border pt-4 space-y-3">
          <h4 class="font-bold text-sm text-text-dark">Update Semester Details</h4>
          <div>
            <label class="block text-xs font-medium text-text-gray mb-1">Rename Semester</label>
            <input type="text" [(ngModel)]="editSemName" class="w-full px-3 py-1.5 rounded-lg border border-ui-border text-sm bg-slate-50"/>
          </div>
          <div>
            <label class="block text-xs font-medium text-text-gray mb-1">Display Order Index</label>
            <input type="number" [(ngModel)]="editSemOrder" class="w-full px-3 py-1.5 rounded-lg border border-ui-border text-sm bg-slate-50"/>
          </div>
          <button (click)="renameSemester()" [disabled]="!editSemName || (editSemName === selectedSemester()?.name && editSemOrder === selectedSemester()?.order)"
                  class="px-4 py-1.5 bg-primary text-white text-xs font-bold rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50">
            Save Details
          </button>
        </div>

        <div class="flex flex-col gap-2 pt-2 border-t border-ui-border">
          <button *ngIf="selectedSemester()?.is_active" (click)="toggleSemesterStatus(false)"
                  class="w-full py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2">
            <span class="material-symbols-outlined text-lg">block</span> Disable Semester
          </button>
          <button *ngIf="!selectedSemester()?.is_active" (click)="toggleSemesterStatus(true)"
                  class="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2">
            <span class="material-symbols-outlined text-lg">restore</span> Restore Semester
          </button>
        </div>
      </div>
      <div modal-footer class="flex gap-2 w-full justify-end">
        <button (click)="isManageModalOpen.set(false)" class="px-4 py-2 text-text-gray font-medium hover:bg-slate-200 rounded-lg transition-colors">Close</button>
      </div>
    </app-modal>
  `
})
export class AdminSemestersComponent implements OnInit {
  private adminService = inject(AdminService);
  private alertService = inject(AlertService);

  columns: TableColumn[] = [
    { key: 'name', label: 'Semester Name' },
    { key: 'order', label: 'Display Order' },
    { key: 'status', label: 'Status', type: 'badge' },
    { key: 'actions', label: 'Actions', type: 'action', actionIcon: 'settings' }
  ];

  allSemesters = signal<any[]>([]);
  showDisabled = signal<boolean>(false);
  isLoading = signal<boolean>(true);

  // Modals status
  isCreateModalOpen = signal(false);
  isManageModalOpen = signal(false);

  // Form states
  semName = '';
  semOrder = 1;
  selectedSemester = signal<any | null>(null);
  editSemName = '';
  editSemOrder = 1;

  ngOnInit(): void {
    this.loadSemesters();
  }

  loadSemesters(): void {
    this.isLoading.set(true);
    forkJoin({
      active: this.adminService.listSemesters(true),
      inactive: this.adminService.listSemesters(false)
    }).subscribe({
      next: (res) => {
        const all = [...res.active, ...res.inactive];
        const mapped = all.map(s => ({
          id: s.id,
          name: s.name,
          order: s.order,
          created_at_fmt: new Date(s.created_at).toLocaleString(),
          updated_at_fmt: s.updated_at ? new Date(s.updated_at).toLocaleString() : 'N/A',
          status: s.is_active ? 'Active' : 'Disabled',
          is_active: s.is_active
        }));
        mapped.sort((a, b) => a.order - b.order);
        this.allSemesters.set(mapped);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to load semesters.', 'danger');
      }
    });
  }

  data() {
    return this.allSemesters().filter(s => s.is_active === !this.showDisabled());
  }

  createSemester(): void {
    if (!this.semName) return;
    this.adminService.createSemester({ name: this.semName, order: this.semOrder }).subscribe({
      next: () => {
        this.semName = '';
        this.semOrder = this.data().length + 1;
        this.isCreateModalOpen.set(false);
        this.loadSemesters();
        this.alertService.showAlert('Semester created successfully!', 'success');
      },
      error: (err) => {
        const errMsg = err?.error?.detail || 'Failed to create semester.';
        this.alertService.showAlert(errMsg, 'danger');
      }
    });
  }

  onActionClicked(event: { action: string, row: any }): void {
    this.selectedSemester.set(event.row);
    this.editSemName = event.row.name;
    this.editSemOrder = event.row.order;
    this.isManageModalOpen.set(true);
  }

  renameSemester(): void {
    const sem = this.selectedSemester();
    if (!sem || !this.editSemName) return;
    this.adminService.updateSemester(sem.id, { name: this.editSemName, order: this.editSemOrder }).subscribe({
      next: () => {
        this.isManageModalOpen.set(false);
        this.loadSemesters();
        this.alertService.showAlert('Semester updated successfully!', 'success');
      },
      error: (err) => {
        const errMsg = err?.error?.detail || 'Failed to update semester.';
        this.alertService.showAlert(errMsg, 'danger');
      }
    });
  }

  toggleSemesterStatus(activate: boolean): void {
    const sem = this.selectedSemester();
    if (!sem) return;

    if (!activate && !confirm(`Are you sure you want to disable semester "${sem.name}"?`)) return;

    const req = activate 
      ? this.adminService.restoreSemester(sem.id) 
      : this.adminService.disableSemester(sem.id);

    req.subscribe({
      next: () => {
        this.isManageModalOpen.set(false);
        this.loadSemesters();
        this.alertService.showAlert(activate ? 'Semester restored successfully!' : 'Semester disabled successfully!', 'success');
      },
      error: (err) => {
        const errMsg = err?.error?.detail || `Failed to ${activate ? 'restore' : 'disable'} semester.`;
        this.alertService.showAlert(errMsg, 'danger');
      }
    });
  }
}
