import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataTableComponent, TableColumn } from '../../../Components/ui/data-table/data-table.component';
import { ModalComponent } from '../../../Components/ui/modal/modal.component';
import { AdminService } from '../../../Services/admin.service';
import { AlertService } from '../../../Services/alert.service';
import { Program } from '../../../Models/api-models';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-programs-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent, ModalComponent],
  template: `
    <div class="mb-10 flex justify-between items-center">
      <div>
        <h1 class="font-manrope text-3xl font-bold text-text-dark">Academic Programs</h1>
        <p class="text-text-gray mt-1">Manage institutional curriculums and learning tracks (e.g. General, Bio-AI).</p>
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
          Add Program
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

    <!-- Create Program Modal -->
    <app-modal [isOpen]="isCreateModalOpen()" title="Add New Academic Program" (close)="isCreateModalOpen.set(false)">
      <div class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-text-dark mb-1">Program Name</label>
          <input type="text" [(ngModel)]="progName" placeholder="e.g. Bio-Artificial Intelligence"
            class="w-full px-4 py-2 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20"/>
        </div>
      </div>
      <div modal-footer class="flex gap-2 w-full justify-end">
        <button (click)="isCreateModalOpen.set(false)" class="px-4 py-2 text-text-gray font-medium hover:bg-slate-200 rounded-lg transition-colors">Cancel</button>
        <button (click)="createProgram()" [disabled]="!progName" class="px-4 py-2 bg-primary text-white font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50">Add</button>
      </div>
    </app-modal>

    <!-- Manage Program Modal -->
    <app-modal [isOpen]="isManageModalOpen()" title="Manage Academic Program" (close)="isManageModalOpen.set(false)">
      <div class="space-y-4" *ngIf="selectedProg()">
        <div class="p-4 bg-slate-50 rounded-lg border border-ui-border space-y-1">
          <p class="text-sm font-bold text-text-dark">Program: <span class="font-normal text-text-gray">{{ selectedProg()?.name }}</span></p>
          <p class="text-sm font-bold text-text-dark">Created At: <span class="font-normal text-text-gray">{{ selectedProg()?.created_at_fmt }}</span></p>
          <p class="text-sm font-bold text-text-dark">Last Updated: <span class="font-normal text-text-gray">{{ selectedProg()?.updated_at_fmt }}</span></p>
          <p class="text-sm font-bold text-text-dark mt-2">Status: 
            <span class="px-2 py-0.5 rounded text-xs font-semibold"
                  [ngClass]="selectedProg()?.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'">
              {{ selectedProg()?.status }}
            </span>
          </p>
        </div>

        <!-- Rename Section -->
        <div class="border-t border-ui-border pt-4">
          <label class="block text-xs font-medium text-text-gray mb-1">Rename Program</label>
          <div class="flex gap-2">
            <input type="text" [(ngModel)]="editProgName" placeholder="e.g. Bio-Artificial Intelligence"
              class="flex-1 px-3 py-1.5 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm"/>
            <button (click)="renameProgram()" [disabled]="!editProgName || editProgName === selectedProg()?.name"
              class="px-4 py-1.5 bg-primary text-white font-medium rounded-lg hover:bg-blue-700 transition-colors text-sm disabled:opacity-50">
              Save
            </button>
          </div>
        </div>

        <div class="flex flex-col gap-2 pt-2 border-t border-ui-border">
          <button *ngIf="selectedProg()?.is_active" (click)="toggleProgramStatus(false)"
                  class="w-full py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2">
            <span class="material-symbols-outlined text-lg">block</span> Disable Program
          </button>
          <button *ngIf="!selectedProg()?.is_active" (click)="toggleProgramStatus(true)"
                  class="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2">
            <span class="material-symbols-outlined text-lg">restore</span> Restore Program
          </button>
        </div>
      </div>
      <div modal-footer class="flex gap-2 w-full justify-end">
        <button (click)="isManageModalOpen.set(false)" class="px-4 py-2 text-text-gray font-medium hover:bg-slate-200 rounded-lg transition-colors">Close</button>
      </div>
    </app-modal>
  `
})
export class AdminProgramsComponent implements OnInit {
  private adminService = inject(AdminService);
  private alertService = inject(AlertService);

  columns: TableColumn[] = [
    { key: 'name', label: 'Program Name' },
    { key: 'created_at_fmt', label: 'Created At' },
    { key: 'status', label: 'Status', type: 'badge' },
    { key: 'actions', label: 'Actions', type: 'action', actionIcon: 'settings' }
  ];

  allPrograms = signal<any[]>([]);
  showDisabled = signal<boolean>(false);
  isLoading = signal<boolean>(true);

  // Modals status
  isCreateModalOpen = signal(false);
  isManageModalOpen = signal(false);

  // Form states
  progName = '';
  selectedProg = signal<any | null>(null);
  editProgName = '';

  ngOnInit(): void {
    this.loadPrograms();
  }

  loadPrograms(): void {
    this.isLoading.set(true);
    forkJoin({
      active: this.adminService.listPrograms(true),
      inactive: this.adminService.listPrograms(false)
    }).subscribe({
      next: (res) => {
        const all = [...res.active, ...res.inactive];
        const mapped = all.map(p => ({
          id: p.id,
          name: p.name,
          created_at_fmt: new Date(p.created_at).toLocaleString(),
          updated_at_fmt: p.updated_at ? new Date(p.updated_at).toLocaleString() : 'N/A',
          status: p.is_active ? 'Active' : 'Disabled',
          is_active: p.is_active
        }));
        this.allPrograms.set(mapped);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to load programs.', 'danger');
      }
    });
  }

  data() {
    return this.allPrograms().filter(p => p.is_active === !this.showDisabled());
  }

  createProgram(): void {
    if (!this.progName) return;
    this.adminService.createProgram({ name: this.progName }).subscribe({
      next: () => {
        this.progName = '';
        this.isCreateModalOpen.set(false);
        this.loadPrograms();
        this.alertService.showAlert('Program created successfully!', 'success');
      },
      error: (err) => {
        const errMsg = err?.error?.detail || 'Failed to create program.';
        this.alertService.showAlert(errMsg, 'danger');
      }
    });
  }

  onActionClicked(event: { action: string, row: any }): void {
    this.selectedProg.set(event.row);
    this.editProgName = event.row.name;
    this.isManageModalOpen.set(true);
  }

  renameProgram(): void {
    const prog = this.selectedProg();
    if (!prog || !this.editProgName) return;
    this.adminService.updateProgram(prog.id, { name: this.editProgName }).subscribe({
      next: () => {
        this.isManageModalOpen.set(false);
        this.loadPrograms();
        this.alertService.showAlert('Program updated successfully!', 'success');
      },
      error: (err) => {
        const errMsg = err?.error?.detail || 'Failed to update program.';
        this.alertService.showAlert(errMsg, 'danger');
      }
    });
  }

  toggleProgramStatus(activate: boolean): void {
    const prog = this.selectedProg();
    if (!prog) return;

    const req = activate 
      ? this.adminService.restoreProgram(prog.id) 
      : this.adminService.disableProgram(prog.id);

    req.subscribe({
      next: () => {
        this.isManageModalOpen.set(false);
        this.loadPrograms();
        this.alertService.showAlert(activate ? 'Program restored successfully!' : 'Program disabled successfully!', 'success');
      },
      error: (err) => {
        const errMsg = err?.error?.detail || `Failed to ${activate ? 'restore' : 'disable'} program.`;
        this.alertService.showAlert(errMsg, 'danger');
      }
    });
  }
}
