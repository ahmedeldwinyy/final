import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div *ngIf="isOpen" class="fixed inset-0 z-50 flex items-center justify-center">
      <div class="fixed inset-0 bg-slate-900/50 backdrop-blur-sm transition-opacity" (click)="close.emit()"></div>
      <div [class]="'bg-white rounded-xl shadow-[0px_10px_30px_rgba(0,0,0,0.08)] w-full mx-4 relative z-10 overflow-hidden flex flex-col max-h-[90vh] ' + size">
        <div class="p-6 border-b border-ui-border flex justify-between items-center">
          <h3 class="font-bold text-lg text-text-dark">{{ title }}</h3>
          <button (click)="close.emit()" class="text-text-gray hover:text-danger transition-colors">
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>
        <div class="p-6 overflow-y-auto">
          <ng-content></ng-content>
        </div>
        <div class="p-6 border-t border-ui-border bg-slate-50 flex justify-end gap-3" *ngIf="showFooter">
          <ng-content select="[modal-footer]"></ng-content>
        </div>
      </div>
    </div>
  `
})
export class ModalComponent {
  @Input() isOpen: boolean = false;
  @Input() title: string = '';
  @Input() showFooter: boolean = true;
  @Input() size: string = 'max-w-md';
  @Output() close = new EventEmitter<void>();
}

