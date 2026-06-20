import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CardComponent } from '../../Components/ui/card/card.component';
import { DataTableComponent, TableColumn } from '../../Components/ui/data-table/data-table.component';
import { StatsService } from '../../Services/stats.service';
import { QualityService } from '../../Services/quality.service';
import { AlertService } from '../../Services/alert.service';
import { QualityOverview, AcademicFile } from '../../Models/api-models';

@Component({
  selector: 'app-qa-dashboard',
  standalone: true,
  imports: [CommonModule, CardComponent, DataTableComponent],
  template: `
    <div class="mb-10">
      <h1 class="font-manrope text-3xl font-bold text-text-dark">Quality Assurance Dashboard</h1>
      <p class="text-text-gray mt-1">Review academic files and track faculty progress.</p>
    </div>

    <!-- Loading (Skeleton Row) -->
    <div *ngIf="isLoading()" class="space-y-6">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-6 animate-pulse">
        <div *ngFor="let i of [1,2,3,4,5,6]" class="h-32 bg-slate-200/60 rounded-2xl border border-ui-border"></div>
      </div>
      <div class="h-64 bg-slate-200/60 rounded-2xl border border-ui-border animate-pulse"></div>
    </div>

    <!-- Stats Row -->
    <div *ngIf="!isLoading()" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-6 mb-10">
      <app-card title="Pending Reviews" [value]="overview()?.pending_reviews?.toString() || '0'" icon="pending_actions" iconColor="warning" 
                [badge]="overview()?.pending_reviews ? 'ACTION NEEDED' : 'UP-TO-DATE'" [badgeColor]="overview()?.pending_reviews ? 'warning' : 'gray'"></app-card>
      <app-card title="Approved Today" [value]="overview()?.approved_today?.toString() || '0'" icon="check_circle" iconColor="success"></app-card>
      <app-card title="Rejected Today" [value]="overview()?.rejected_today?.toString() || '0'" icon="cancel" iconColor="danger"></app-card>
      <app-card title="Total Courses" [value]="overview()?.total_courses?.toString() || '0'" icon="book" iconColor="accent"></app-card>
      <app-card title="Total Doctors" [value]="overview()?.total_doctors?.toString() || '0'" icon="person_pin_circle" iconColor="success"></app-card>
      <app-card title="Completion %" [value]="(overview()?.active_year_approved_progress_pct || 0) + '%'" icon="donut_large" iconColor="primary">
        <div class="w-full h-2 bg-slate-100 rounded-full overflow-hidden mt-2">
          <div class="h-full bg-primary" [style.width.%]="overview()?.active_year_approved_progress_pct || 0"></div>
        </div>
      </app-card>
    </div>

    <!-- Recent Reviews Table -->
    <div *ngIf="!isLoading()" class="mb-10">
      <app-data-table 
        title="Recent Review Activity" 
        [columns]="reviewColumns" 
        [data]="reviewData()"
        [showSearch]="false">
      </app-data-table>
    </div>
  `
})
export class QaDashboard implements OnInit {
  private statsService = inject(StatsService);
  private qualityService = inject(QualityService);
  private alertService = inject(AlertService);

  overview = signal<QualityOverview | null>(null);
  isLoading = signal<boolean>(true);
  reviewData = signal<any[]>([]);

  reviewColumns: TableColumn[] = [
    { key: 'doctor', label: 'Doctor' },
    { key: 'course', label: 'Course' },
    { key: 'type', label: 'File Type' },
    { key: 'status', label: 'Status', type: 'badge' },
    { key: 'date', label: 'Review Date' }
  ];

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.isLoading.set(true);
    this.statsService.getQualityOverview().subscribe({
      next: (data) => {
        this.overview.set(data);
        this.loadRecentReviews();
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to load quality stats overview.', 'danger');
      }
    });
  }

  loadRecentReviews(): void {
    this.qualityService.listReviews({ limit: 5 }).subscribe({
      next: (res) => {
        const mapped = res.items.map((f: AcademicFile) => ({
          doctor: f.uploader?.full_name || 'System',
          course: f.assignment?.course?.name || 'Unknown',
          type: f.file_type.replace(/_/g, ' ').toUpperCase(),
          status: f.status,
          date: f.reviewed_at ? new Date(f.reviewed_at).toLocaleDateString() : new Date(f.uploaded_at).toLocaleDateString()
        }));
        this.reviewData.set(mapped);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to load recent reviews activity.', 'danger');
      }
    });
  }
}
