import {
  Component,
  ElementRef,
  ViewChild,
  AfterViewInit,
  OnDestroy,
  NgZone,
} from '@angular/core';

@Component({
  selector: 'app-cursor-glow',
  standalone: true,
  imports: [],
  template: `<div #glow class="cursor-glow-orb"></div>`,
  styles: [
    `
      .cursor-glow-orb {
        position: fixed;
        top: 0;
        left: 0;
        width: 380px;
        height: 380px;
        border-radius: 50%;
        pointer-events: none;
        z-index: 9;
        transform: translate3d(-999px, -999px, 0) translate(-50%, -50%);
        background: radial-gradient(
          circle,
          rgba(197, 160, 89, 0.13) 0%,
          rgba(197, 160, 89, 0.05) 40%,
          transparent 68%
        );
        will-change: transform;
        mix-blend-mode: multiply;
      }
    `,
  ],
})
export class CursorGlow implements AfterViewInit, OnDestroy {
  @ViewChild('glow') glowRef!: ElementRef<HTMLDivElement>;

  private rafId!: number;
  private targetX = -999;
  private targetY = -999;
  private currentX = -999;
  private currentY = -999;
  private readonly EASE = 0.25; // Higher = tighter to cursor

  constructor(private zone: NgZone) {}

  ngAfterViewInit() {
    if (typeof window === 'undefined') return;

    // Register mousemove AND run RAF both outside Angular zone
    // so they share the same timing context — eliminates lag
    this.zone.runOutsideAngular(() => {
      document.addEventListener('mousemove', this.onMouseMove, { passive: true });
      this.loop();
    });
  }

  ngOnDestroy() {
    cancelAnimationFrame(this.rafId);
    document.removeEventListener('mousemove', this.onMouseMove);
  }

  private onMouseMove = (e: MouseEvent) => {
    this.targetX = e.clientX;
    this.targetY = e.clientY;
  };

  private loop = () => {
    this.rafId = requestAnimationFrame(this.loop);

    this.currentX += (this.targetX - this.currentX) * this.EASE;
    this.currentY += (this.targetY - this.currentY) * this.EASE;

    const el = this.glowRef?.nativeElement;
    if (el) {
      el.style.transform = `translate3d(${this.currentX}px, ${this.currentY}px, 0) translate(-50%, -50%)`;
    }
  };
}
