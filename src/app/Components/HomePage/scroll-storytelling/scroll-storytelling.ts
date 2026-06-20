import {
  Component,
  ElementRef,
  ViewChild,
  AfterViewInit,
  OnDestroy,
  HostListener,
  inject,
  signal,
  computed,
  ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-scroll-storytelling',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './scroll-storytelling.html',
  styleUrls: ['./scroll-storytelling.css']
})
export class ScrollStorytelling implements AfterViewInit, OnDestroy {
  private readonly elRef = inject(ElementRef);
  private readonly cdr = inject(ChangeDetectorRef);

  @ViewChild('scrollTrack') trackRef!: ElementRef<HTMLElement>;

  // Writable signal for raw scroll progress (0.0 to 1.0)
  progress = signal<number>(0);

  // Helper flags
  isScrollListening = false;

  // Lerp smoothing parameters
  private targetProgress = 0;
  private currentProgress = 0;
  private animationFrameId?: number;

  // Computed visual factors based on scroll progress
  
  // Mascot Scale
  mascotScale = computed(() => {
    const p = this.progress();
    if (p < 0.12) return 1.0;
    if (p < 0.32) {
      // Scale up from 1.0 to 2.3
      const ratio = (p - 0.12) / 0.20;
      return 1.0 + ratio * 1.3;
    }
    if (p < 0.52) return 2.3;
    if (p < 0.68) {
      // Scale down to 0.85
      const ratio = (p - 0.52) / 0.16;
      return 2.3 - ratio * 1.45;
    }
    return 0.85;
  });

  // Mascot Translate Y
  mascotTranslateY = computed(() => {
    const p = this.progress();
    if (p < 0.52) return 0;
    if (p < 0.68) {
      // Move up to -160px
      const ratio = (p - 0.52) / 0.16;
      return -ratio * 160;
    }
    if (p < 0.88) return -160;
    // Center a bit for final CTA screen
    const ratio = (p - 0.88) / 0.12;
    return -160 + ratio * 80;
  });

  // Mascot Translate X (Moves to the side for narrative presentation)
  mascotTranslateX = computed(() => {
    const p = this.progress();
    if (p < 0.68) return 0;
    if (p < 0.74) {
      // Shift to the right (RTL layout) by 250px
      const ratio = (p - 0.68) / 0.06;
      return ratio * 280;
    }
    if (p < 0.88) return 280;
    // Slide back to center for final CTA screen
    const ratio = (p - 0.88) / 0.12;
    return 280 - ratio * 280;
  });

  // Mascot body opacity
  bodyOpacity = computed(() => {
    const p = this.progress();
    if (p < 0.58) return 0.0;
    if (p < 0.68) {
      const ratio = (p - 0.58) / 0.10;
      return ratio;
    }
    return 1.0;
  });

  // Eyes brightness and glow
  eyesGlow = computed(() => {
    const p = this.progress();
    if (p < 0.12) return 0.4;
    if (p < 0.32) {
      const ratio = (p - 0.12) / 0.20;
      return 0.4 + ratio * 0.6;
    }
    return 1.0;
  });

  // Pulse rings scale/opacity at peak zoom
  pulseScale = computed(() => {
    const p = this.progress();
    if (p < 0.32) return 0;
    if (p < 0.52) {
      // Continuously cycle scale based on progress
      const cycle = ((p - 0.32) / 0.20) * Math.PI * 4;
      return 1.0 + Math.sin(cycle) * 0.4;
    }
    return 0;
  });

  pulseOpacity = computed(() => {
    const p = this.progress();
    if (p < 0.32) return 0.0;
    if (p < 0.52) {
      const cycle = ((p - 0.32) / 0.20) * Math.PI * 4;
      return Math.max(0.0, 0.4 * (1 - Math.sin(cycle)));
    }
    return 0.0;
  });

  // Stage 3 Welcome Texts Opacities
  welcomeOpacity1 = computed(() => {
    const p = this.progress();
    if (p < 0.32 || p > 0.41) return 0.0;
    if (p < 0.35) return (p - 0.32) / 0.03;
    if (p < 0.38) return 1.0;
    return 1.0 - (p - 0.38) / 0.03;
  });

  welcomeOpacity2 = computed(() => {
    const p = this.progress();
    if (p < 0.41 || p > 0.49) return 0.0;
    if (p < 0.44) return (p - 0.41) / 0.03;
    if (p < 0.46) return 1.0;
    return 1.0 - (p - 0.46) / 0.03;
  });

  welcomeOpacity3 = computed(() => {
    const p = this.progress();
    if (p < 0.49 || p > 0.57) return 0.0;
    if (p < 0.52) return (p - 0.49) / 0.03;
    if (p < 0.54) return 1.0;
    return 1.0 - (p - 0.54) / 0.03;
  });

  // Stage 5 Narrative Cards Opacity
  storyIndex = computed(() => {
    const p = this.progress();
    if (p < 0.68) return -1;
    if (p < 0.73) return 0; // Narrative 1
    if (p < 0.78) return 1; // Narrative 2
    if (p < 0.83) return 2; // Narrative 3
    if (p < 0.88) return 3; // Narrative 4
    return -1;
  });

  storyOpacity = computed(() => {
    const p = this.progress();
    if (p < 0.68 || p > 0.88) return 0.0;
    
    // Find current index fraction
    const segment = 0.05;
    const base = 0.68 + Math.floor((p - 0.68) / segment) * segment;
    const progressInSegment = (p - base) / segment;

    if (progressInSegment < 0.2) return progressInSegment / 0.2; // Fade in
    if (progressInSegment < 0.8) return 1.0;
    return 1.0 - (progressInSegment - 0.8) / 0.2; // Fade out
  });

  // Stage 6 Final Call to Action
  finalCtaOpacity = computed(() => {
    const p = this.progress();
    if (p < 0.88) return 0.0;
    if (p < 0.94) return (p - 0.88) / 0.06;
    return 1.0;
  });

  // Floating particles background opacity
  particlesOpacity = computed(() => {
    const p = this.progress();
    if (p < 0.12) return 0.25;
    if (p < 0.32) return 0.25 + ((p - 0.12) / 0.20) * 0.45;
    if (p < 0.88) return 0.7;
    return 0.7 - ((p - 0.88) / 0.12) * 0.4;
  });

  // Dark background opacity
  bgOverlayOpacity = computed(() => {
    const p = this.progress();
    if (p < 0.12) return 0.0;
    if (p < 0.32) return ((p - 0.12) / 0.20) * 0.92;
    if (p < 0.88) return 0.92;
    return 0.92 - ((p - 0.88) / 0.12) * 0.92;
  });

  ngAfterViewInit() {
    this.checkScrollProgress();
    // Align current progress immediately to prevent initial jump
    this.currentProgress = this.targetProgress;
    this.progress.set(this.currentProgress);
    
    this.startLerpLoop();
    this.cdr.detectChanges();
  }

  ngOnDestroy() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
  }

  private startLerpLoop() {
    const loop = () => {
      const diff = this.targetProgress - this.currentProgress;
      if (Math.abs(diff) > 0.0001) {
        // Linear interpolation (0.07 easing provides a smooth gliding inertia effect)
        this.currentProgress += diff * 0.07;
        this.progress.set(this.currentProgress);
        this.cdr.detectChanges();
      } else if (this.currentProgress !== this.targetProgress) {
        this.currentProgress = this.targetProgress;
        this.progress.set(this.currentProgress);
        this.cdr.detectChanges();
      }
      this.animationFrameId = requestAnimationFrame(loop);
    };
    this.animationFrameId = requestAnimationFrame(loop);
  }

  @HostListener('window:scroll', [])
  onScroll() {
    if (typeof window === 'undefined') return;
    this.checkScrollProgress();
  }

  @HostListener('window:resize', [])
  onResize() {
    this.checkScrollProgress();
  }

  private checkScrollProgress() {
    if (!this.trackRef) return;
    const trackEl = this.trackRef.nativeElement;
    
    const rect = trackEl.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const trackHeight = rect.height;

    // Track scroll offset relative to the viewport top
    const scrolledOffset = -rect.top;
    const totalScrollable = trackHeight - viewportHeight;

    if (totalScrollable <= 0) {
      this.targetProgress = 0;
      return;
    }

    const calculatedProgress = scrolledOffset / totalScrollable;
    const clampedProgress = Math.min(Math.max(calculatedProgress, 0.0), 1.0);

    this.targetProgress = clampedProgress;
  }

  scrollToContact() {
    const contactSection = document.querySelector('app-ctasection');
    if (contactSection) {
      contactSection.scrollIntoView({ behavior: 'smooth' });
    }
  }
}
