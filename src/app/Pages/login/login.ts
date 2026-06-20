import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../Services/auth.service';
import { UserRole } from '../../Models/api-models';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './login.html'
})
export class Login {
  private authService = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';
  errorMessage = signal('');
  isLoading = signal(false);

  onSubmit(): void {
    if (!this.email || !this.password) {
      this.errorMessage.set('Please enter both email and password');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');

    this.authService.login(this.email, this.password).subscribe({
      next: (user) => {
        this.isLoading.set(false);
        this.navigateRole(user.role);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err?.error?.detail || err?.message || 'Invalid email or password');
      }
    });
  }

  quickLogin(role: string): void {
    let email = '';
    let password = '';

    if (role === 'admin') {
      email = 'admin@KFS.AI';
      password = '30482$382SawA';
    } else if (role === 'doctor') {
      email = 'doctor@kfs.ai';
      password = 'password123';
    } else if (role === 'qa') {
      email = 'qa@kfs.ai';
      password = 'password123';
    }

    this.isLoading.set(true);
    this.errorMessage.set('');

    this.authService.login(email, password).subscribe({
      next: (user) => {
        this.isLoading.set(false);
        this.navigateRole(user.role);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err?.error?.detail || err?.message || 'Quick login failed. Make sure server is running and seeded.');
      }
    });
  }

  private navigateRole(role: string): void {
    if (role === UserRole.ADMIN || role === 'admin') {
      this.router.navigate(['/admin-dashboard']);
    } else if (role === UserRole.DOCTOR || role === 'doctor') {
      this.router.navigate(['/doctor-dashboard']);
    } else if (role === UserRole.QUALITY_SUPERVISOR || role === 'quality_supervisor') {
      this.router.navigate(['/qa-dashboard']);
    } else {
      this.router.navigate(['/']);
    }
  }
}
