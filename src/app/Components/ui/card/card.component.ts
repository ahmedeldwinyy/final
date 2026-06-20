import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="bg-white p-6 rounded-xl border border-ui-border shadow-[0px_4px_20px_rgba(0,0,0,0.04)] hover:border-blue-200 transition-colors h-full flex flex-col">
      <div class="flex justify-between items-start mb-4" *ngIf="icon || badge">
        <div *ngIf="icon" class="p-2 rounded-lg" [ngClass]="iconBgClass">
          <span class="material-symbols-outlined" [ngClass]="iconTextClass" [style.font-variation-settings]="iconFill ? '\\'FILL\\' 1' : ''">{{ icon }}</span>
        </div>
        <div *ngIf="badge" [ngClass]="badgeClass" class="text-xs font-bold px-2 py-1 rounded flex items-center gap-1">
          <span *ngIf="badgeIcon" class="material-symbols-outlined text-sm">{{ badgeIcon }}</span>
          {{ badge }}
        </div>
      </div>
      <p *ngIf="title" class="text-text-gray text-sm font-medium mb-1">{{ title }}</p>
      <div class="flex items-end gap-2">
        <h2 *ngIf="value" class="font-h2 text-2xl font-bold text-text-dark">{{ value }}</h2>
      </div>
      <div class="mt-auto pt-2">
         <ng-content></ng-content>
      </div>
    </div>
  `
})
export class CardComponent {
  @Input() title: string = '';
  @Input() value: string = '';
  @Input() icon: string = '';
  @Input() iconFill: boolean = false;
  @Input() iconColor: 'primary' | 'success' | 'warning' | 'danger' | 'accent' | 'gray' = 'primary';
  @Input() badge: string = '';
  @Input() badgeIcon: string = '';
  @Input() badgeColor: 'primary' | 'success' | 'warning' | 'danger' | 'accent' | 'gray' = 'gray';

  get iconBgClass() {
    switch (this.iconColor) {
      case 'primary': return 'bg-blue-50';
      case 'success': return 'bg-emerald-50';
      case 'warning': return 'bg-amber-50';
      case 'danger': return 'bg-red-50';
      case 'accent': return 'bg-purple-50';
      default: return 'bg-slate-50';
    }
  }
  
  get iconTextClass() {
    switch (this.iconColor) {
      case 'primary': return 'text-blue-600';
      case 'success': return 'text-emerald-600';
      case 'warning': return 'text-amber-600';
      case 'danger': return 'text-red-600';
      case 'accent': return 'text-purple-600';
      default: return 'text-slate-600';
    }
  }

  get badgeClass() {
    switch (this.badgeColor) {
      case 'primary': return 'bg-blue-50 text-blue-600';
      case 'success': return 'bg-emerald-50 text-emerald-600';
      case 'warning': return 'bg-amber-50 text-amber-600';
      case 'danger': return 'bg-red-50 text-red-600';
      case 'accent': return 'bg-purple-50 text-purple-600';
      default: return 'bg-slate-50 text-slate-600';
    }
  }
}
