import { Routes } from '@angular/router';
import { Home } from './Pages/home/home';
import { About } from './Pages/about/about';
import { Programs } from './Pages/programs/programs';
import { News } from './Pages/news/news';
import { Contact } from './Pages/contact/contact';
import { Login } from './Pages/login/login';

import { StudentDashboardComponent } from './Pages/student-dashboard/student-dashboard';
import { DoctorDashboard } from './Pages/doctor-dashboard/doctor-dashboard';
import { AdminDashboard } from './Pages/admin-dashboard/admin-dashboard';
import { QaDashboard } from './Pages/qa-dashboard/qa-dashboard';
import { Chatbot } from './Pages/chatbot/chatbot';
import { DashboardLayoutComponent } from './Components/dashboard-layout/dashboard-layout.component';

import { authGuard } from './Services/auth.guard';

export const routes: Routes = [
  { path: '', component: Home, title: 'AI KFS' },
  { path: 'about', redirectTo: '' },
  { path: 'programs', component: Programs, title: 'Programs - AI KFS' },
  { path: 'news', component: News, title: 'News - AI KFS' },
  { path: 'contact', component: Contact, title: 'Contact - AI KFS' },
  { path: 'login', component: Login, title: 'Login - AI KFS' },
  { path: 'chat', component: Chatbot, title: 'chat'},

  {
    path: '',
    component: DashboardLayoutComponent,
    canActivate: [authGuard()],
    children: [
      { path: 'student-dashboard', component: StudentDashboardComponent, canActivate: [authGuard(['student', 'admin'])], title: 'Student Dashboard' },
      
      // Admin Dashboard Routes
      { path: 'admin-dashboard', component: AdminDashboard, canActivate: [authGuard(['admin'])], title: 'Admin Dashboard' },
      { path: 'admin-dashboard/health', loadComponent: () => import('./Pages/admin-dashboard/health/health.component').then(m => m.AdminHealthComponent), canActivate: [authGuard(['admin'])], title: 'System Health' },
      { path: 'admin-dashboard/analytics', loadComponent: () => import('./Pages/admin-dashboard/analytics/analytics.component').then(m => m.AdminAnalyticsComponent), canActivate: [authGuard(['admin'])], title: 'AI Analytics' },
      { path: 'admin-dashboard/academic-years', loadComponent: () => import('./Pages/admin-dashboard/academic-years/academic-years.component').then(m => m.AdminAcademicYearsComponent), canActivate: [authGuard(['admin'])], title: 'Academic Years' },
      { path: 'admin-dashboard/programs', loadComponent: () => import('./Pages/admin-dashboard/programs/programs.component').then(m => m.AdminProgramsComponent), canActivate: [authGuard(['admin'])], title: 'Programs' },
      { path: 'admin-dashboard/levels', loadComponent: () => import('./Pages/admin-dashboard/levels/levels.component').then(m => m.AdminLevelsComponent), canActivate: [authGuard(['admin'])], title: 'Levels' },
      { path: 'admin-dashboard/semesters', loadComponent: () => import('./Pages/admin-dashboard/semesters/semesters.component').then(m => m.AdminSemestersComponent), canActivate: [authGuard(['admin'])], title: 'Semesters' },
      { path: 'admin-dashboard/courses', loadComponent: () => import('./Pages/admin-dashboard/courses/courses.component').then(m => m.AdminCoursesComponent), canActivate: [authGuard(['admin'])], title: 'Courses' },
      { path: 'admin-dashboard/users', loadComponent: () => import('./Pages/admin-dashboard/users/users.component').then(m => m.AdminUsersComponent), canActivate: [authGuard(['admin'])], title: 'Users' },
      { path: 'admin-dashboard/assignments', loadComponent: () => import('./Pages/admin-dashboard/assignments/assignments.component').then(m => m.AdminAssignmentsComponent), canActivate: [authGuard(['admin'])], title: 'Assignments' },
      { path: 'admin-dashboard/templates', loadComponent: () => import('./Pages/admin-dashboard/templates/templates.component').then(m => m.AdminTemplatesComponent), canActivate: [authGuard(['admin'])], title: 'Document Templates' },
      { path: 'admin-dashboard/documents', loadComponent: () => import('./Pages/admin-dashboard/documents/documents.component').then(m => m.AdminDocumentsComponent), canActivate: [authGuard(['admin'])], title: 'Rag Files' },
      { path: 'admin-dashboard/academic-files', loadComponent: () => import('./Pages/admin-dashboard/academic-files/academic-files.component').then(m => m.AdminAcademicFilesComponent), canActivate: [authGuard(['admin'])], title: 'Doctor Uploads' },


      // Doctor Dashboard Routes
      { path: 'doctor-dashboard', component: DoctorDashboard, canActivate: [authGuard(['doctor'])], title: 'Doctor Dashboard' },
      { path: 'doctor-dashboard/my-courses', loadComponent: () => import('./Pages/doctor-dashboard/my-courses/my-courses.component').then(m => m.DoctorMyCoursesComponent), canActivate: [authGuard(['doctor'])], title: 'My Courses' },
      { path: 'doctor-dashboard/course-details', loadComponent: () => import('./Pages/doctor-dashboard/course-details/course-details.component').then(m => m.DoctorCourseDetailsComponent), canActivate: [authGuard(['doctor'])], title: 'Course Details' },
      { path: 'doctor-dashboard/uploads', loadComponent: () => import('./Pages/doctor-dashboard/uploads/uploads.component').then(m => m.DoctorUploadsComponent), canActivate: [authGuard(['doctor'])], title: 'Uploads' },
      { path: 'doctor-dashboard/templates', loadComponent: () => import('./Pages/doctor-dashboard/templates/templates.component').then(m => m.DoctorTemplatesComponent), canActivate: [authGuard(['doctor'])], title: 'Templates' },

      // QA Dashboard Routes
      { path: 'qa-dashboard', component: QaDashboard, canActivate: [authGuard(['quality_supervisor'])], title: 'QA Dashboard' },
      { path: 'qa-dashboard/pending-reviews', loadComponent: () => import('./Pages/qa-dashboard/pending-reviews/pending-reviews.component').then(m => m.QaPendingReviewsComponent), canActivate: [authGuard(['quality_supervisor'])], title: 'Pending Reviews' },
      { path: 'qa-dashboard/course-progress', loadComponent: () => import('./Pages/qa-dashboard/course-progress/course-progress.component').then(m => m.QaCourseProgressComponent), canActivate: [authGuard(['quality_supervisor'])], title: 'Course Progress' },
      { path: 'qa-dashboard/missing-files', loadComponent: () => import('./Pages/qa-dashboard/missing-files/missing-files.component').then(m => m.QaMissingFilesComponent), canActivate: [authGuard(['quality_supervisor'])], title: 'Missing Files' },
      { path: 'qa-dashboard/reports', loadComponent: () => import('./Pages/qa-dashboard/reports/reports.component').then(m => m.QaReportsComponent), canActivate: [authGuard(['quality_supervisor'])], title: 'Reports' },
    ]
  },

  { path: '**', redirectTo: '' }
];
