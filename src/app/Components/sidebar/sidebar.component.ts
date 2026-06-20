import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

export interface NavLink {
  path: string;
  label: string;
  icon: string;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <aside [ngClass]="isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'"
           class="fixed start-0 top-0 h-screen w-[280px] bg-white border-e border-ui-border z-50 flex flex-col pt-6 font-manrope text-sm font-medium transition-transform duration-300">
      <div class="px-6 mb-8">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-lg bg-primary flex items-center justify-center text-white shadow-lg">
            <span class="material-symbols-outlined" style="font-variation-settings: 'FILL' 1;">analytics</span>
          </div>
          <div>
            <h1 class="text-lg font-black text-primary leading-none">AI Faculty</h1>
            <p class="text-[10px] text-text-gray uppercase tracking-widest mt-1">Management Portal</p>
          </div>
        </div>
      </div>
      <nav class="flex-1 px-4 space-y-1 overflow-y-auto scrollbar-hide">
        <a *ngFor="let link of links" 
           [routerLink]="link.path" 
           routerLinkActive="bg-blue-50 text-primary border-s-4 border-primary" 
           [routerLinkActiveOptions]="{exact: link.path.split('/').length <= 2}"
           class="flex items-center gap-3 px-4 py-3 text-text-gray hover:bg-slate-50 transition-all duration-200 border-s-4 border-transparent">
          <span class="material-symbols-outlined">{{ link.icon }}</span>
          <span>{{ link.label }}</span>
        </a>
      </nav>
      <div class="p-4 border-t border-ui-border">
        <a routerLink="/login" class="flex items-center gap-3 px-4 py-3 text-danger hover:bg-red-50 transition-all duration-200 rounded-lg">
          <span class="material-symbols-outlined">logout</span>
          <span>Logout</span>
        </a>
      </div>
    </aside>
  `
})
export class SidebarComponent {
  @Input() links: NavLink[] = [];
  @Input() isOpen = false;
}
