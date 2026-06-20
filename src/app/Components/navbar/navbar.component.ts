import { Component, Input, Output, EventEmitter, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ThemeService } from '../../Services/theme.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <header class="sticky top-0 z-40 w-full px-4 md:px-6 py-3 bg-white/80 backdrop-blur-md border-b border-ui-border flex justify-between items-center shadow-sm">
      <div class="flex items-center flex-1 max-w-xl">
        <button (click)="menuClicked.emit()" class="md:hidden p-2 text-text-gray hover:text-primary transition-colors me-2 flex items-center justify-center rounded-lg hover:bg-slate-100">
          <span class="material-symbols-outlined">menu</span>
        </button>
        <div class="relative w-full">
          <span class="material-symbols-outlined absolute start-3 top-1/2 -translate-y-1/2 text-text-gray">search</span>
          <input class="w-full ps-10 pe-4 py-2 bg-slate-50 border-none rounded-full text-sm focus:ring-2 focus:ring-primary/20 placeholder:text-text-gray" placeholder="Search..." type="text"/>
        </div>
      </div>
      <div class="flex items-center gap-3">

        <!-- Dark mode toggle -->
        <button (click)="themeService.toggle()"
                title="{{ themeService.isDark() ? 'Switch to Light Mode' : 'Switch to Dark Mode' }}"
                class="w-9 h-9 rounded-full flex items-center justify-center text-text-gray hover:text-primary hover:bg-slate-100 transition-all duration-200">
          <span class="material-symbols-outlined text-[20px] transition-transform duration-300"
                [style.transform]="themeService.isDark() ? 'rotate(0deg)' : 'rotate(180deg)'">
            {{ themeService.isDark() ? 'light_mode' : 'dark_mode' }}
          </span>
        </button>

        <div class="flex items-center gap-3 cursor-pointer group">
          <div class="text-end">
            <p class="text-sm font-bold text-text-dark group-hover:text-primary transition-colors">{{ userName }}</p>
            <p class="text-[11px] text-text-gray font-medium">{{ userRole }}</p>
          </div>
          <div class="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center font-bold shadow-sm">
            {{ userName.charAt(0) }}
          </div>
        </div>
      </div>
    </header>
  `
})
export class NavbarComponent {
  themeService = inject(ThemeService);

  @Input() userName: string = 'User';
  @Input() userRole: string = 'Role';
  @Output() menuClicked = new EventEmitter<void>();
}
