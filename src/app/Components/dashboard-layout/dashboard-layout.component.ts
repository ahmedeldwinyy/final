import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { SidebarComponent, NavLink } from '../sidebar/sidebar.component';
import { NavbarComponent } from '../navbar/navbar.component';
import { AuthService } from '../../Services/auth.service';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-dashboard-layout',
  standalone: true,
  imports: [CommonModule, RouterModule, SidebarComponent, NavbarComponent],
  template: `
    <div class="min-h-screen bg-dashboard-bg flex font-inter text-text-dark">
      <app-sidebar [links]="currentLinks" [isOpen]="isSidebarOpen()"></app-sidebar>
      
      <!-- Backdrop overlay for mobile -->
      <div *ngIf="isSidebarOpen()" 
           (click)="isSidebarOpen.set(false)" 
           class="fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-40 md:hidden">
      </div>

      <div class="ms-0 md:ms-[280px] min-h-screen flex flex-col w-full transition-all duration-300">
        <app-navbar [userName]="userName" [userRole]="userRole" (menuClicked)="isSidebarOpen.set(!isSidebarOpen())"></app-navbar>
        <main class="p-4 md:p-8 flex-1 max-w-[1440px] mx-auto w-full">
          <router-outlet></router-outlet>
        </main>
      </div>
    </div>
  `
})
export class DashboardLayoutComponent implements OnInit {
  private authService = inject(AuthService);

  currentLinks: NavLink[] = [];
  userName = 'User';
  userRole = 'Role';
  isSidebarOpen = signal<boolean>(false);

  adminLinks: NavLink[] = [
    { path: '/admin-dashboard', label: 'Dashboard', icon: 'dashboard' },
    { path: '/admin-dashboard/health', label: 'System Health', icon: 'dns' },
    { path: '/admin-dashboard/academic-years', label: 'Academic Years', icon: 'calendar_month' },
    { path: '/admin-dashboard/programs', label: 'Programs', icon: 'school' },
    { path: '/admin-dashboard/levels', label: 'Levels', icon: 'layers' },
    { path: '/admin-dashboard/semesters', label: 'Semesters', icon: 'view_agenda' },
    { path: '/admin-dashboard/courses', label: 'Courses', icon: 'menu_book' },
    { path: '/admin-dashboard/users', label: 'Users', icon: 'group' },
    { path: '/admin-dashboard/assignments', label: 'Course Assignments', icon: 'assignment_ind' },
    { path: '/admin-dashboard/templates', label: 'Document Templates', icon: 'description' },
    { path: '/admin-dashboard/documents', label: 'Rag Files', icon: 'folder' },
    { path: '/admin-dashboard/academic-files', label: 'Doctor Uploads', icon: 'cloud_upload' },
  ];

  doctorLinks: NavLink[] = [
    { path: '/doctor-dashboard', label: 'Dashboard', icon: 'dashboard' },
    { path: '/doctor-dashboard/my-courses', label: 'My Courses', icon: 'school' },
    { path: '/doctor-dashboard/uploads', label: 'Uploads', icon: 'upload_file' },
    { path: '/doctor-dashboard/templates', label: 'Templates', icon: 'description' },
  ];

  qaLinks: NavLink[] = [
    { path: '/qa-dashboard', label: 'Dashboard', icon: 'dashboard' },
    { path: '/qa-dashboard/pending-reviews', label: 'Pending Reviews', icon: 'pending_actions' },
    { path: '/qa-dashboard/course-progress', label: 'Course Progress', icon: 'donut_large' },
    { path: '/qa-dashboard/missing-files', label: 'Missing Files', icon: 'warning' },
    { path: '/qa-dashboard/reports', label: 'Reports', icon: 'bar_chart' },
  ];

  constructor(private router: Router) {}

  ngOnInit() {
    this.updateLayout(this.router.url);
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      this.updateLayout(event.urlAfterRedirects);
      this.isSidebarOpen.set(false); // Close sidebar on route change
    });
  }

  updateLayout(url: string) {
    const user = this.authService.currentUser();
    if (user) {
      this.userName = user.full_name;
    } else {
      this.userName = 'User';
    }

    if (url.includes('/admin-dashboard')) {
      this.currentLinks = this.adminLinks;
      this.userRole = 'System Administrator';
    } else if (url.includes('/doctor-dashboard')) {
      this.currentLinks = this.doctorLinks;
      this.userRole = 'Doctor';
    } else if (url.includes('/qa-dashboard')) {
      this.currentLinks = this.qaLinks;
      this.userRole = 'Quality Assurance';
    }
  }
}
