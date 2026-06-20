import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span [ngClass]="badgeClass" class="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider">
      <ng-content></ng-content>
    </span>
  `
})
export class BadgeComponent {
  @Input() status: 'approved' | 'pending' | 'rejected' | 'missing' | 'default' = 'default';

  get badgeClass() {
    switch (this.status) {
      case 'approved': return 'bg-emerald-50 text-emerald-700';
      case 'pending': return 'bg-amber-50 text-amber-700';
      case 'rejected': return 'bg-red-50 text-red-700';
      case 'missing': return 'bg-slate-100 text-slate-600';
      default: return 'bg-blue-50 text-blue-700';
    }
  }
}
