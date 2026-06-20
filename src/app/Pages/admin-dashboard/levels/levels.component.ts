import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataTableComponent, TableColumn } from '../../../Components/ui/data-table/data-table.component';
import { ModalComponent } from '../../../Components/ui/modal/modal.component';
import { AdminService } from '../../../Services/admin.service';
import { AlertService } from '../../../Services/alert.service';
import { Level } from '../../../Models/api-models';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-levels',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent, ModalComponent],
  template: `
    <div class="mb-10 flex justify-between items-center">
      <div>
        <h1 class="font-manrope text-3xl font-bold text-text-dark">Levels</h1>
        <p class="text-text-gray mt-1">Manage academic levels.</p>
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
          Add Level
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

    <!-- Create Level Modal -->
    <app-modal [isOpen]="isCreateModalOpen()" title="Add New Academic Level" (close)="isCreateModalOpen.set(false)">
      <div class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-text-dark mb-1">Level Name</label>
          <input type="text" [(ngModel)]="levelName" placeholder="e.g. First Year"
            class="w-full px-4 py-2 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20"/>
        </div>
        <div>
          <label class="block text-sm font-medium text-text-dark mb-1">Display Order Index</label>
          <input type="number" [(ngModel)]="levelOrder" placeholder="e.g. 1"
            class="w-full px-4 py-2 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20"/>
        </div>
      </div>
      <div modal-footer class="flex gap-2 w-full justify-end">
        <button (click)="isCreateModalOpen.set(false)" class="px-4 py-2 text-text-gray font-medium hover:bg-slate-200 rounded-lg transition-colors">Cancel</button>
        <button (click)="createLevel()" [disabled]="!levelName" class="px-4 py-2 bg-primary text-white font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50">Add</button>
      </div>
    </app-modal>

    <!-- Manage Level Modal -->
    <app-modal [isOpen]="isManageModalOpen()" title="Manage Academic Level" (close)="isManageModalOpen.set(false)">
      <div class="space-y-4" *ngIf="selectedLevel()">
        <div class="p-4 bg-slate-50 rounded-lg border border-ui-border space-y-1">
          <p class="text-sm font-bold text-text-dark">Level Name: <span class="font-normal text-text-gray">{{ selectedLevel()?.name }}</span></p>
          <p class="text-sm font-bold text-text-dark">Display Order: <span class="font-normal text-text-gray">{{ selectedLevel()?.order }}</span></p>
          <p class="text-sm font-bold text-text-dark">Created At: <span class="font-normal text-text-gray">{{ selectedLevel()?.created_at_fmt }}</span></p>
          <p class="text-sm font-bold text-text-dark">Last Updated: <span class="font-normal text-text-gray">{{ selectedLevel()?.updated_at_fmt }}</span></p>
          <p class="text-sm font-bold text-text-dark mt-2">Status: 
            <span class="px-2 py-0.5 rounded text-xs font-semibold"
                  [ngClass]="selectedLevel()?.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'">
              {{ selectedLevel()?.status }}
            </span>
          </p>
        </div>

        <!-- Edit Section -->
        <div class="border-t border-ui-border pt-4 space-y-3">
          <h4 class="font-bold text-sm text-text-dark">Update Level Details</h4>
          <div>
            <label class="block text-xs font-medium text-text-gray mb-1">Rename Level</label>
            <input type="text" [(ngModel)]="editLevelName" class="w-full px-3 py-1.5 rounded-lg border border-ui-border text-sm bg-slate-50"/>
          </div>
          <div>
            <label class="block text-xs font-medium text-text-gray mb-1">Display Order Index</label>
            <input type="number" [(ngModel)]="editLevelOrder" class="w-full px-3 py-1.5 rounded-lg border border-ui-border text-sm bg-slate-50"/>
          </div>
          <button (click)="renameLevel()" [disabled]="!editLevelName || (editLevelName === selectedLevel()?.name && editLevelOrder === selectedLevel()?.order)"
                  class="px-4 py-1.5 bg-primary text-white text-xs font-bold rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50">
            Save Details
          </button>
        </div>

        <div class="flex flex-col gap-2 pt-2 border-t border-ui-border">
          <button *ngIf="selectedLevel()?.is_active" (click)="toggleLevelStatus(false)"
                  class="w-full py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2">
            <span class="material-symbols-outlined text-lg">block</span> Disable Level
          </button>
          <button *ngIf="!selectedLevel()?.is_active" (click)="toggleLevelStatus(true)"
                  class="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2">
            <span class="material-symbols-outlined text-lg">restore</span> Restore Level
          </button>
        </div>
      </div>
      <div modal-footer class="flex gap-2 w-full justify-end">
        <button (click)="isManageModalOpen.set(false)" class="px-4 py-2 text-text-gray font-medium hover:bg-slate-200 rounded-lg transition-colors">Close</button>
      </div>
    </app-modal>
  `
})
export class AdminLevelsComponent implements OnInit {
  private adminService = inject(AdminService);
  private alertService = inject(AlertService);

  columns: TableColumn[] = [
    { key: 'name', label: 'Level Name' },
    { key: 'order', label: 'Display Order' },
    { key: 'status', label: 'Status', type: 'badge' },
    { key: 'actions', label: 'Actions', type: 'action', actionIcon: 'settings' }
  ];

  allLevels = signal<any[]>([]);
  showDisabled = signal<boolean>(false);
  isLoading = signal<boolean>(true);

  // Modals status
  isCreateModalOpen = signal(false);
  isManageModalOpen = signal(false);

  // Form states
  levelName = '';
  levelOrder = 1;
  selectedLevel = signal<any | null>(null);
  editLevelName = '';
  editLevelOrder = 1;

  ngOnInit(): void {
    this.loadLevels();
  }

  loadLevels(): void {
    this.isLoading.set(true);
    forkJoin({
      active: this.adminService.listLevels(true),
      inactive: this.adminService.listLevels(false)
    }).subscribe({
      next: (res) => {
        const all = [...res.active, ...res.inactive];
        const mapped = all.map(l => ({
          id: l.id,
          name: l.name,
          order: l.order,
          created_at_fmt: new Date(l.created_at).toLocaleString(),
          updated_at_fmt: l.updated_at ? new Date(l.updated_at).toLocaleString() : 'N/A',
          status: l.is_active ? 'Active' : 'Disabled',
          is_active: l.is_active
        }));
        // Sort levels by order
        mapped.sort((a, b) => a.order - b.order);
        this.allLevels.set(mapped);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to load levels.', 'danger');
      }
    });
  }

  data() {
    return this.allLevels().filter(l => l.is_active === !this.showDisabled());
  }

  createLevel(): void {
    if (!this.levelName) return;
    this.adminService.createLevel({ name: this.levelName, order: this.levelOrder }).subscribe({
      next: () => {
        this.levelName = '';
        this.levelOrder = this.data().length + 1;
        this.isCreateModalOpen.set(false);
        this.loadLevels();
        this.alertService.showAlert('Level created successfully!', 'success');
      },
      error: (err) => {
        const errMsg = err?.error?.detail || 'Failed to create level.';
        this.alertService.showAlert(errMsg, 'danger');
      }
    });
  }

  onActionClicked(event: { action: string, row: any }): void {
    this.selectedLevel.set(event.row);
    this.editLevelName = event.row.name;
    this.editLevelOrder = event.row.order;
    this.isManageModalOpen.set(true);
  }

  renameLevel(): void {
    const lvl = this.selectedLevel();
    if (!lvl || !this.editLevelName) return;
    this.adminService.updateLevel(lvl.id, { name: this.editLevelName, order: this.editLevelOrder }).subscribe({
      next: () => {
        this.isManageModalOpen.set(false);
        this.loadLevels();
        this.alertService.showAlert('Level updated successfully!', 'success');
      },
      error: (err) => {
        const errMsg = err?.error?.detail || 'Failed to update level.';
        this.alertService.showAlert(errMsg, 'danger');
      }
    });
  }

  toggleLevelStatus(activate: boolean): void {
    const lvl = this.selectedLevel();
    if (!lvl) return;

    const req = activate 
      ? this.adminService.restoreLevel(lvl.id) 
      : this.adminService.disableLevel(lvl.id);

    req.subscribe({
      next: () => {
        this.isManageModalOpen.set(false);
        this.loadLevels();
        this.alertService.showAlert(activate ? 'Level restored successfully!' : 'Level disabled successfully!', 'success');
      },
      error: (err) => {
        const errMsg = err?.error?.detail || `Failed to ${activate ? 'restore' : 'disable'} level.`;
        this.alertService.showAlert(errMsg, 'danger');
      }
    });
  }
}
