import { Component, signal, inject, HostListener } from '@angular/core';
import { RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { Header } from './Components/Header/header/header';
import { Footer } from './Components/footer/footer';
import { CommonModule } from '@angular/common';
import { filter } from 'rxjs/operators';
import { AlertService } from './Services/alert.service';
import { NeuralBackground } from './Components/Gloable/neural-background/neural-background';
import { CursorGlow } from './Components/Gloable/cursor-glow/cursor-glow';
import { AICompanionOrb } from './Components/Gloable/ai-companion-orb/ai-companion-orb';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, Header, Footer, NeuralBackground, CursorGlow, AICompanionOrb],
  templateUrl: './app.html',
  styleUrls: ['./app.css'],
})
export class App {
  protected readonly title = signal('frontend');
  isDashboard = false;
  alertService = inject(AlertService);
  showChatOverlay = signal(false);

  constructor(private router: Router) {
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      this.isDashboard = event.urlAfterRedirects.includes('dashboard');
      // Auto-hide chat overlay if navigating to dashboard
      if (this.isDashboard) {
        this.showChatOverlay.set(false);
      }
    });
  }

  toggleChatOverlay() {
    this.showChatOverlay.set(!this.showChatOverlay());
  }

  @HostListener('document:mousemove', ['$event'])
  onMouseMove(event: MouseEvent) {
    if (typeof document === 'undefined') return;
    const cards = document.querySelectorAll('.magnetic-card');
    cards.forEach((card: any) => {
      const rect = card.getBoundingClientRect();
      const cardX = rect.left + rect.width / 2;
      const cardY = rect.top + rect.height / 2;
      const dx = event.clientX - cardX;
      const dy = event.clientY - cardY;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < 180) {
        const pullFactor = 0.12;
        const x = dx * pullFactor;
        const y = dy * pullFactor;
        card.style.transform = `translate3d(${x}px, ${y}px, 0) scale(1.02)`;
        card.style.boxShadow = '0 20px 40px rgba(10, 25, 47, 0.08)';
        card.style.zIndex = '10';
      } else {
        card.style.transform = '';
        card.style.boxShadow = '';
        card.style.zIndex = '';
      }
    });
  }
}
