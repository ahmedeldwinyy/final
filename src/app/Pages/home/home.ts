import { Component, ElementRef, AfterViewInit, inject } from '@angular/core';
import { Hero } from '../../Components/HomePage/HeroSection/hero/hero';
import { AboutSection } from '../../Components/HomePage/about-section/about-section';
import { ProgramsSection } from '../../Components/HomePage/programs-section/programs-section';
import { AchievementConstellation } from '../../Components/HomePage/achievement-constellation/achievement-constellation';
import { ScrollStorytelling } from '../../Components/HomePage/scroll-storytelling/scroll-storytelling';
import { NewsSection } from '../../Components/HomePage/news-section/news-section';
import { CTASection } from '../../Components/HomePage/ctasection/ctasection';
import { InteractiveMap } from '../../Components/HomePage/interactive-map/interactive-map';
import { StatusSection } from '../../Components/HomePage/status-section/status-section';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    Hero,
    AboutSection,
    ProgramsSection,
    AchievementConstellation,
    ScrollStorytelling,
    NewsSection,
    InteractiveMap,
    CTASection,
    StatusSection
  ],
  templateUrl: './home.html',
  styleUrls: ['./home.css'],
})
export class Home implements AfterViewInit {
  private elRef = inject(ElementRef);

  ngAfterViewInit() {
    if (typeof window !== 'undefined' && 'IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('active');
          }
        });
      }, { threshold: 0.12 });

      const elements = this.elRef.nativeElement.querySelectorAll('.reveal-on-scroll');
      elements.forEach((el: HTMLElement) => observer.observe(el));
    } else {
      const elements = this.elRef.nativeElement.querySelectorAll('.reveal-on-scroll');
      elements.forEach((el: HTMLElement) => el.classList.add('active'));
    }
  }
}
