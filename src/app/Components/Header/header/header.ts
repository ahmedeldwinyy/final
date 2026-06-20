import { Component, HostListener, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, Router } from '@angular/router';
import { NgClass, CommonModule } from '@angular/common';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, NgClass],
  templateUrl: './header.html',
  styleUrls: ['./header.css'],
})
export class Header {
  menuClicked = false;
  isScrolled = false;
  isHidden = false;
  private lastScrollY = 0;
  
  private router = inject(Router);

  @HostListener('window:scroll', [])
  onWindowScroll() {
    const currentScrollY = typeof window !== 'undefined' ? window.scrollY : 0;
    
    // Toggle glassy header state
    this.isScrolled = currentScrollY > 20;

    // Disappear on scroll down, reappear on scroll up
    // Avoid hiding header at the very top (e.g. < 100px)
    if (currentScrollY > 100) {
      if (currentScrollY > this.lastScrollY) {
        // Scrolling down -> hide header
        this.isHidden = true;
      } else {
        // Scrolling up -> show header
        this.isHidden = false;
      }
    } else {
      // Near top of page -> show header
      this.isHidden = false;
    }

    this.lastScrollY = currentScrollY;
  }

  scrollToAbout(event: Event) {
    event.preventDefault();
    this.menuClicked = false; // Close mobile menu if open
    
    const isHomePage = this.router.url === '/' || this.router.url.startsWith('/#') || this.router.url.split('#')[0] === '';
    
    if (isHomePage) {
      if (typeof document !== 'undefined') {
        const element = document.getElementById('about-section');
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      }
    } else {
      this.router.navigate(['/']).then(() => {
        setTimeout(() => {
          if (typeof document !== 'undefined') {
            const element = document.getElementById('about-section');
            if (element) {
              element.scrollIntoView({ behavior: 'smooth' });
            }
          }
        }, 150);
      });
    }
  }
}
