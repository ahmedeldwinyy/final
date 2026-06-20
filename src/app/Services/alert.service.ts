import { Injectable, signal } from '@angular/core';

export interface Alert {
  message: string;
  type: 'success' | 'danger';
}

@Injectable({
  providedIn: 'root'
})
export class AlertService {
  alert = signal<Alert | null>(null);

  showAlert(message: string, type: 'success' | 'danger' = 'success', duration = 4000): void {
    this.alert.set({ message, type });
    setTimeout(() => {
      const current = this.alert();
      if (current && current.message === message && current.type === type) {
        this.alert.set(null);
      }
    }, duration);
  }

  clear(): void {
    this.alert.set(null);
  }
}
