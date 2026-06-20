import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface TableColumn {
  key: string;
  label: string;
  type?: 'text' | 'badge' | 'action';
  actionIcon?: string;
}

@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="bg-white rounded-xl border border-ui-border overflow-hidden shadow-[0px_4px_20px_rgba(0,0,0,0.04)]">
      <div class="p-4 border-b border-slate-100 flex justify-between items-center bg-white" *ngIf="title || showSearch">
        <h3 class="font-bold text-lg text-text-dark" *ngIf="title">{{ title }}</h3>
        <div class="relative w-64" *ngIf="showSearch">
          <span class="material-symbols-outlined absolute start-3 top-1/2 -translate-y-1/2 text-text-gray text-sm">search</span>
          <input class="w-full ps-9 pe-4 py-2 bg-slate-50 border-none rounded-lg text-sm focus:ring-2 focus:ring-primary/20 placeholder:text-text-gray" 
                 placeholder="Search..." 
                 type="text"
                 [value]="searchQuery"
                 (input)="onSearch($event)"/>
        </div>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-start border-collapse">
          <thead>
            <tr class="bg-slate-50 border-b border-slate-200">
              <th *ngFor="let col of columns" class="px-6 py-4 text-xs font-bold text-text-gray uppercase tracking-wider">
                {{ col.label }}
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr *ngFor="let row of filteredData()" class="hover:bg-slate-50/50 transition-colors">
              <td *ngFor="let col of columns" class="px-6 py-4 text-sm text-text-dark">
                <ng-container *ngIf="!col.type || col.type === 'text'">
                  {{ row[col.key] }}
                </ng-container>
                <ng-container *ngIf="col.type === 'badge'">
                  <span class="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider"
                        [ngClass]="getBadgeClass(row[col.key])">
                    {{ row[col.key] }}
                  </span>
                </ng-container>
                <ng-container *ngIf="col.type === 'action'">
                   <button (click)="actionClicked.emit({action: col.key, row: row})" class="p-2 text-text-gray hover:text-primary transition-colors">
                      <span class="material-symbols-outlined">{{ col.actionIcon || getActionIcon(col.key) }}</span>
                   </button>
                </ng-container>
              </td>
            </tr>
            <tr *ngIf="filteredData().length === 0">
              <td [attr.colspan]="columns.length" class="px-6 py-8 text-center text-text-gray text-sm">
                No data available.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class DataTableComponent {
  @Input() title: string = '';
  @Input() columns: TableColumn[] = [];
  @Input() data: any[] = [];
  @Input() showSearch: boolean = true;
  @Output() actionClicked = new EventEmitter<{action: string, row: any}>();

  searchQuery: string = '';

  onSearch(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.searchQuery = input.value;
  }

  filteredData(): any[] {
    const query = this.searchQuery.trim().toLowerCase();
    if (!query) {
      return this.data;
    }
    return this.data.filter(row => {
      return this.columns.some(col => {
        const val = row[col.key];
        if (val == null) return false;
        return val.toString().toLowerCase().includes(query);
      });
    });
  }

  getBadgeClass(status: string) {
    const s = status?.toLowerCase() || '';
    if (s.includes('approved') || s.includes('active') || s.includes('current')) return 'bg-emerald-50 text-emerald-700';
    if (s.includes('pending')) return 'bg-amber-50 text-amber-700';
    if (s.includes('rejected') || s.includes('disabled')) return 'bg-red-50 text-red-700';
    if (s.includes('missing') || s.includes('past')) return 'bg-slate-100 text-slate-600';
    return 'bg-blue-50 text-blue-700';
  }

  getActionIcon(action: string) {
    if (action.includes('edit')) return 'edit';
    if (action.includes('delete')) return 'delete';
    if (action.includes('view')) return 'visibility';
    return 'more_horiz';
  }
}
