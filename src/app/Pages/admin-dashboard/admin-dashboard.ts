import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { CardComponent } from '../../Components/ui/card/card.component';
import { DataTableComponent, TableColumn } from '../../Components/ui/data-table/data-table.component';
import { StatsService } from '../../Services/stats.service';
import { AlertService } from '../../Services/alert.service';
import { HealthService } from '../../Services/health.service';
import { AdminOverview, AdminStructureSummary } from '../../Models/api-models';
import { forkJoin, Subscription, timer, of } from 'rxjs';
import { switchMap, catchError } from 'rxjs/operators';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, CardComponent, DataTableComponent],
  templateUrl: './admin-dashboard.html'
})
export class AdminDashboard implements OnInit, OnDestroy {
  private statsService = inject(StatsService);
  private alertService = inject(AlertService);
  private healthService = inject(HealthService);

  overview = signal<AdminOverview | null>(null);
  structureSummary = signal<AdminStructureSummary | null>(null);
  systemHealth = signal<any | null>(null);
  isLoading = signal<boolean>(true);
  private pollingSub?: Subscription;

  activityColumns: TableColumn[] = [
    { key: 'action', label: 'Action' },
    { key: 'user', label: 'User' },
    { key: 'date', label: 'Date' }
  ];

  activityData = signal<any[]>([
    { action: 'Dashboard initialized', user: 'System', date: new Date().toLocaleDateString() }
  ]);

  ngOnInit(): void {
    this.isLoading.set(true);
    forkJoin({
      overview: this.statsService.getAdminOverview(),
      structure: this.statsService.getAdminStructureSummary()
    }).subscribe({
      next: (res) => {
        this.overview.set(res.overview);
        this.structureSummary.set(res.structure);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to load admin stats overview.', 'danger');
      }
    });

    // Start 30-second system status polling
    this.pollingSub = timer(0, 30000).pipe(
      switchMap(() => this.healthService.getHealth().pipe(
        catchError((err) => {
          console.error('AdminDashboard: Failed to poll system health', err);
          return of(null);
        })
      ))
    ).subscribe({
      next: (health) => {
        if (health) {
          this.systemHealth.set(health);
        }
      }
    });
  }

  ngOnDestroy(): void {
    if (this.pollingSub) {
      this.pollingSub.unsubscribe();
    }
  }

  formatUptime(seconds: number | undefined | null): string {
    if (seconds == null || isNaN(seconds)) return 'N/A';
    const d = Math.floor(seconds / (3600 * 24));
    const h = Math.floor((seconds % (3600 * 24)) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    return `${d}d ${h}h ${m}m`;
  }
}
