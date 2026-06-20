import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataTableComponent, TableColumn } from '../../../Components/ui/data-table/data-table.component';
import { ModalComponent } from '../../../Components/ui/modal/modal.component';
import { AdminService } from '../../../Services/admin.service';
import { AlertService } from '../../../Services/alert.service';
import { User, UserRole } from '../../../Models/api-models';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent, ModalComponent],
  template: `
    <div class="mb-10 flex justify-between items-center">
      <div>
        <h1 class="font-manrope text-3xl font-bold text-text-dark">Users</h1>
        <p class="text-text-gray mt-1">Manage Doctors and Quality Supervisors.</p>
      </div>
      <div class="flex items-center gap-3">
        <!-- Toggle active/disabled -->
        <button (click)="showDisabled.set(!showDisabled())" 
                [ngClass]="showDisabled() ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100' : 'bg-slate-50 border-ui-border text-text-dark hover:bg-slate-100'"
                class="flex items-center gap-2 px-4 py-2 border rounded-lg text-sm font-semibold transition-colors">
          <span class="material-symbols-outlined text-lg">{{ showDisabled() ? 'check_circle' : 'archive' }}</span>
          {{ showDisabled() ? 'View Active' : 'View Disabled' }}
        </button>

        <button (click)="openCreateModal()" class="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors shadow-sm">
          <span class="material-symbols-outlined text-lg">person_add</span>
          Add User
        </button>
      </div>
    </div>

    <!-- Quick Filters -->
    <div class="mb-6 flex gap-2">
      <button (click)="filterRole.set('all')"
              class="px-4 py-2 font-medium rounded-lg text-sm border transition-colors"
              [ngClass]="filterRole() === 'all' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-white text-text-gray hover:bg-slate-50 border-ui-border'">
        All Users
      </button>
      <button (click)="filterRole.set('doctor')"
              class="px-4 py-2 font-medium rounded-lg text-sm border transition-colors"
              [ngClass]="filterRole() === 'doctor' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-white text-text-gray hover:bg-slate-50 border-ui-border'">
        Doctors
      </button>
      <button (click)="filterRole.set('quality_supervisor')"
              class="px-4 py-2 font-medium rounded-lg text-sm border transition-colors"
              [ngClass]="filterRole() === 'quality_supervisor' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-white text-text-gray hover:bg-slate-50 border-ui-border'">
        Quality Supervisors
      </button>
    </div>

    <!-- Loading -->
    <div *ngIf="isLoading()" class="py-12 flex justify-center">
      <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
    </div>

    <!-- Data Table -->
    <app-data-table *ngIf="!isLoading()"
      [columns]="columns" 
      [data]="filteredData()"
      (actionClicked)="onActionClicked($event)">
    </app-data-table>

    <!-- Create User Modal -->
    <app-modal [isOpen]="isCreateModalOpen()" title="Add New System User" (close)="isCreateModalOpen.set(false)">
      <div class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-text-dark mb-1">Full Name</label>
          <input type="text" [(ngModel)]="fullName" placeholder="e.g. Dr. Ahmed Ali"
            class="w-full px-4 py-2 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20"/>
        </div>
        <div>
          <label class="block text-sm font-medium text-text-dark mb-1">Email Address</label>
          <input type="email" [(ngModel)]="email" placeholder="e.g. ahmed@kfs.ai"
            class="w-full px-4 py-2 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20"/>
        </div>
        <div>
          <label class="block text-sm font-medium text-text-dark mb-1">Role</label>
          <select [(ngModel)]="selectedRole" class="w-full px-4 py-2 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20">
            <option value="doctor">Doctor</option>
            <option value="quality_supervisor">Quality Supervisor</option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-text-dark mb-1">Initial Password</label>
          <input type="password" [(ngModel)]="password" placeholder="••••••••"
            class="w-full px-4 py-2 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20"/>
        </div>
      </div>
      <div modal-footer class="flex gap-2 w-full justify-end">
        <button (click)="isCreateModalOpen.set(false)" class="px-4 py-2 text-text-gray font-medium hover:bg-slate-200 rounded-lg transition-colors">Cancel</button>
        <button (click)="createUser()" [disabled]="!fullName || !email || !password"
                class="px-4 py-2 bg-primary text-white font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50">Create</button>
      </div>
    </app-modal>

    <!-- Manage User Modal -->
    <app-modal [isOpen]="isManageModalOpen()" title="Manage User Account" (close)="isManageModalOpen.set(false)">
      <div class="space-y-4" *ngIf="selectedUser()">
        <div class="p-4 bg-slate-50 rounded-lg border border-ui-border space-y-1">
          <p class="text-sm font-bold text-text-dark">User: <span class="font-normal text-text-gray">{{ selectedUser()?.name }}</span></p>
          <p class="text-sm font-bold text-text-dark mt-1">Email: <span class="font-normal text-text-gray">{{ selectedUser()?.email }}</span></p>
          <p class="text-sm font-bold text-text-dark mt-1">Role: <span class="font-normal text-text-gray font-semibold text-primary uppercase text-xs">{{ selectedUser()?.role_fmt }}</span></p>
          <p class="text-sm font-bold text-text-dark">Created At: <span class="font-normal text-text-gray">{{ selectedUser()?.created_at_fmt }}</span></p>
          <p class="text-sm font-bold text-text-dark">Last Updated: <span class="font-normal text-text-gray">{{ selectedUser()?.updated_at_fmt }}</span></p>
          <p class="text-sm font-bold text-text-dark mt-2">Status: 
            <span class="px-2 py-0.5 rounded text-xs font-semibold"
                  [ngClass]="selectedUser()?.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'">
              {{ selectedUser()?.status }}
            </span>
          </p>
        </div>

        <!-- Edit Profile Section -->
        <div class="border-t border-ui-border pt-4 space-y-3">
          <h4 class="font-bold text-sm text-text-dark">Update User Details</h4>
          <div>
            <label class="block text-xs font-medium text-text-gray mb-1">Full Name</label>
            <input type="text" [(ngModel)]="editUserFullName" class="w-full px-3 py-1.5 rounded-lg border border-ui-border text-sm bg-slate-50"/>
          </div>
          <div>
            <label class="block text-xs font-medium text-text-gray mb-1">Role</label>
            <select [(ngModel)]="editUserRole" class="w-full px-3 py-1.5 rounded-lg border border-ui-border text-sm bg-slate-50">
              <option value="admin">Administrator</option>
              <option value="doctor">Doctor</option>
              <option value="quality_supervisor">QA Supervisor</option>
            </select>
          </div>
          <button (click)="updateUser()" [disabled]="!editUserFullName || !editUserRole || (editUserFullName === selectedUser()?.name && editUserRole === selectedUser()?.role)"
                  class="px-4 py-1.5 bg-primary text-white text-xs font-bold rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50">
            Save Details
          </button>
        </div>

        <div class="border-t border-ui-border pt-4">
          <p class="text-sm font-bold text-text-dark mb-2">Change Password</p>
          <div class="flex gap-2">
            <input type="password" [(ngModel)]="newPassword" placeholder="Enter new password..."
                   class="flex-1 px-4 py-2 rounded-lg border border-ui-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm"/>
            <button (click)="resetPassword()" [disabled]="!newPassword"
                    class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-lg transition-colors disabled:opacity-50">
              Reset
            </button>
          </div>
        </div>

        <div class="flex flex-col gap-2 border-t border-ui-border pt-4">
          <button *ngIf="selectedUser()?.is_active" (click)="toggleUserStatus(false)"
                  class="w-full py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2">
            <span class="material-symbols-outlined text-lg">block</span> Disable Account
          </button>
          <button *ngIf="!selectedUser()?.is_active" (click)="toggleUserStatus(true)"
                  class="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2">
            <span class="material-symbols-outlined text-lg">restore</span> Restore Account
          </button>
        </div>
      </div>
      <div modal-footer class="flex gap-2 w-full justify-end">
        <button (click)="isManageModalOpen.set(false)" class="px-4 py-2 text-text-gray font-medium hover:bg-slate-200 rounded-lg transition-colors">Close</button>
      </div>
    </app-modal>
  `
})
export class AdminUsersComponent implements OnInit {
  private adminService = inject(AdminService);
  private alertService = inject(AlertService);

  columns: TableColumn[] = [
    { key: 'name', label: 'Name' },
    { key: 'email', label: 'Email' },
    { key: 'role_fmt', label: 'Role' },
    { key: 'created_at_fmt', label: 'Created At' },
    { key: 'status', label: 'Status', type: 'badge' },
    { key: 'actions', label: 'Actions', type: 'action', actionIcon: 'settings' }
  ];

  data = signal<any[]>([]);
  showDisabled = signal<boolean>(false);
  isLoading = signal<boolean>(true);
  filterRole = signal<string>('all');

  // Modals status
  isCreateModalOpen = signal(false);
  isManageModalOpen = signal(false);

  // Form states
  fullName = '';
  email = '';
  selectedRole = 'doctor';
  password = '';
  newPassword = '';
  selectedUser = signal<any | null>(null);

  // Edit states
  editUserFullName = '';
  editUserRole = '';

  // Filtered computed signal
  filteredData = () => {
    const list = this.data().filter(u => u.is_active === !this.showDisabled());
    const role = this.filterRole();
    if (role === 'all') return list;
    return list.filter(u => u.role === role);
  };

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.isLoading.set(true);
    forkJoin({
      active: this.adminService.listUsers({ is_active: true, limit: 100 }),
      inactive: this.adminService.listUsers({ is_active: false, limit: 100 })
    }).subscribe({
      next: (res) => {
        const activeItems = res.active.items || [];
        const inactiveItems = res.inactive.items || [];
        const allUsers = [...activeItems, ...inactiveItems];
        const mapped = allUsers.map(u => ({
          id: u.id,
          name: u.full_name,
          email: u.email,
          role: u.role,
          role_fmt: u.role === 'admin' ? 'Administrator' : (u.role === 'doctor' ? 'Doctor' : 'QA Supervisor'),
          created_at_fmt: new Date(u.created_at).toLocaleString(),
          updated_at_fmt: u.updated_at ? new Date(u.updated_at).toLocaleString() : 'N/A',
          status: u.is_active ? 'Active' : 'Disabled',
          is_active: u.is_active
        }));
        this.data.set(mapped);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to load users.', 'danger');
      }
    });
  }

  openCreateModal(): void {
    this.fullName = '';
    this.email = '';
    this.selectedRole = 'doctor';
    this.password = '';
    this.isCreateModalOpen.set(true);
  }

  createUser(): void {
    if (!this.fullName || !this.email || !this.password) return;

    this.adminService.createUser({
      email: this.email,
      full_name: this.fullName,
      role: this.selectedRole,
      password: this.password
    }).subscribe({
      next: () => {
        this.isCreateModalOpen.set(false);
        this.loadUsers();
        this.alertService.showAlert('User created successfully!', 'success');
      },
      error: (err) => {
        const errMsg = err?.error?.detail || 'Failed to create user.';
        this.alertService.showAlert(errMsg, 'danger');
      }
    });
  }

  onActionClicked(event: { action: string, row: any }): void {
    this.selectedUser.set(event.row);
    this.editUserFullName = event.row.name;
    this.editUserRole = event.row.role;
    this.newPassword = '';
    this.isManageModalOpen.set(true);
  }

  updateUser(): void {
    const user = this.selectedUser();
    if (!user || !this.editUserFullName || !this.editUserRole) return;

    this.adminService.updateUser(user.id, {
      full_name: this.editUserFullName,
      role: this.editUserRole
    }).subscribe({
      next: () => {
        this.isManageModalOpen.set(false);
        this.loadUsers();
        this.alertService.showAlert('User updated successfully!', 'success');
      },
      error: (err) => {
        const errMsg = err?.error?.detail || 'Failed to update user.';
        this.alertService.showAlert(errMsg, 'danger');
      }
    });
  }

  toggleUserStatus(activate: boolean): void {
    const user = this.selectedUser();
    if (!user) return;

    if (!activate && !confirm(`Are you sure you want to disable user "${user.name}"?`)) return;

    const req = activate
      ? this.adminService.restoreUser(user.id)
      : this.adminService.deleteUser(user.id);

    req.subscribe({
      next: () => {
        this.isManageModalOpen.set(false);
        this.loadUsers();
        this.alertService.showAlert(activate ? 'User restored successfully!' : 'User disabled successfully!', 'success');
      },
      error: (err) => {
        const errMsg = err?.error?.detail || `Failed to ${activate ? 'restore' : 'disable'} user.`;
        this.alertService.showAlert(errMsg, 'danger');
      }
    });
  }

  resetPassword(): void {
    const user = this.selectedUser();
    if (!user || !this.newPassword) return;

    this.adminService.resetPassword(user.id, { new_password: this.newPassword }).subscribe({
      next: () => {
        this.newPassword = '';
        this.isManageModalOpen.set(false);
        this.alertService.showAlert('Password has been reset successfully.', 'success');
      },
      error: (err) => {
        const errMsg = err?.error?.detail || 'Failed to reset password.';
        this.alertService.showAlert(errMsg, 'danger');
      }
    });
  }
}
