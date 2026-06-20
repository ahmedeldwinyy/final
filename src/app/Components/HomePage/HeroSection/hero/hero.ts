import { Component, ElementRef, ViewChild, AfterViewInit, OnDestroy, NgZone, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';

class AntigravityParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  baseSize: number;
  color: string;
  depth: number;
  angle: number;
  speed: number;

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
    this.vx = (Math.random() - 0.5) * 0.3;
    this.vy = (Math.random() - 0.5) * 0.3;
    this.size = Math.random() * 2.5 + 2.0; // Larger premium nodes
    this.baseSize = this.size;
    this.depth = Math.random() * 0.8 + 0.2; // Layered depth
    this.angle = Math.random() * Math.PI * 2;
    this.speed = Math.random() * 0.012 + 0.004;

    // Distribute colors: 75% Deep Navy, 25% Antique Gold
    if (Math.random() < 0.25) {
      this.color = 'rgba(197, 160, 89, '; // Antique Gold (#C5A059)
    } else {
      this.color = 'rgba(10, 25, 47, '; // Deep Navy (#0a192f)
    }
  }

  update(
    mouseX: number | null, 
    mouseY: number | null, 
    mouseRadius: number, 
    width: number, 
    height: number
  ) {
    // Apply friction to slow down after click explosions
    const speedLimit = 0.3;
    const currentSpeed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
    if (currentSpeed > speedLimit) {
      this.vx *= 0.94;
      this.vy *= 0.94;
    }

    // 1. Organic drifting (sine wave physics)
    this.angle += this.speed;
    const driftX = Math.sin(this.angle) * 0.06 * this.depth;
    const driftY = Math.cos(this.angle) * 0.06 * this.depth;

    this.x += this.vx + driftX;
    this.y += this.vy + driftY;

    // Wrap boundaries smoothly
    if (this.x < -20) this.x = width + 20;
    if (this.x > width + 20) this.x = -20;
    if (this.y < -20) this.y = height + 20;
    if (this.y > height + 20) this.y = -20;

    // 2. Mouse Attraction & Size Pulse
    if (mouseX !== null && mouseY !== null) {
      const dx = mouseX - this.x;
      const dy = mouseY - this.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < mouseRadius) {
        const force = (mouseRadius - distance) / mouseRadius;
        
        // Gentle pull towards cursor (attraction)
        const pullX = (dx / distance) * force * 0.7 * this.depth;
        const pullY = (dy / distance) * force * 0.7 * this.depth;
        this.x += pullX;
        this.y += pullY;

        // Scale size up on hover
        const targetSize = this.baseSize * (1 + force * 1.2);
        this.size += (targetSize - this.size) * 0.1;
      } else {
        this.size += (this.baseSize - this.size) * 0.1;
      }
    } else {
      this.size += (this.baseSize - this.size) * 0.1;
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    const opacity = 0.35 + this.depth * 0.55; // Higher baseline opacity (0.35 - 0.90)
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fillStyle = this.color + opacity + ')';
    ctx.fill();

    // Subtle hover glow ring
    if (this.size > this.baseSize * 1.1) {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size * 2, 0, Math.PI * 2);
      ctx.fillStyle = this.color + '0.12)';
      ctx.fill();
    }
  }
}

@Component({
  selector: 'app-hero',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './hero.html',
  styleUrls: ['./hero.css'],
})
export class Hero implements AfterViewInit, OnDestroy {
  @ViewChild('particlesCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('heroContainer') heroContainerRef!: ElementRef<HTMLElement>;

  private ngZone = inject(NgZone);
  private canvasContext: CanvasRenderingContext2D | null = null;
  private animationFrameId: number | null = null;
  private intersectionObserver: IntersectionObserver | null = null;
  private isCanvasVisible = true;
  particles: AntigravityParticle[] = [];

  mouse: { x: number | null; y: number | null; radius: number } = {
    x: null,
    y: null,
    radius: 160
  };

  private resizeListener = () => this.resizeCanvas();
  private mouseMoveListener = (e: MouseEvent) => this.handleMouseMove(e);
  private mouseLeaveListener = () => this.handleMouseLeave();
  private mouseClickListener = (e: MouseEvent) => this.handleMouseClick(e);

  ngAfterViewInit() {
    this.ngZone.runOutsideAngular(() => {
      this.initCanvasSystem();
    });
  }

  ngOnDestroy() {
    this.removeEventHandlers();
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
    }
    if (this.intersectionObserver) {
      this.intersectionObserver.disconnect();
    }
  }

  private initCanvasSystem() {
    const canvas = this.canvasRef.nativeElement;
    this.canvasContext = canvas.getContext('2d');
    if (!this.canvasContext) return;

    this.resizeCanvas();
    this.generateParticles();
    this.addEventHandlers();
    this.setupIntersectionObserver();
    this.animate();
  }

  private setupIntersectionObserver() {
    if (typeof window !== 'undefined' && 'IntersectionObserver' in window) {
      this.intersectionObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          const wasVisible = this.isCanvasVisible;
          this.isCanvasVisible = entry.isIntersecting;
          if (this.isCanvasVisible && !wasVisible) {
            if (this.animationFrameId !== null) {
              cancelAnimationFrame(this.animationFrameId);
            }
            this.animate();
          }
        });
      }, { threshold: 0.05 });
      this.intersectionObserver.observe(this.heroContainerRef.nativeElement);
    } else {
      this.animate();
    }
  }

  private generateParticles() {
    this.particles = [];
    const canvas = this.canvasRef.nativeElement;
    
    // Spawn particles based on canvas size for uniform density
    const area = canvas.width * canvas.height;
    const particleCount = Math.min(Math.round(area / 12000), 90);

    for (let i = 0; i < particleCount; i++) {
      const x = Math.random() * canvas.width;
      const y = Math.random() * canvas.height;
      this.particles.push(new AntigravityParticle(x, y));
    }
  }

  private animate() {
    if (!this.isCanvasVisible) return;
    const canvas = this.canvasRef.nativeElement;
    const ctx = this.canvasContext;
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Update and draw particles
    for (let i = 0; i < this.particles.length; i++) {
      this.particles[i].update(
        this.mouse.x,
        this.mouse.y,
        this.mouse.radius,
        canvas.width,
        canvas.height
      );
      this.particles[i].draw(ctx);
    }

    // Draw constellation connection lines
    for (let i = 0; i < this.particles.length; i++) {
      const p1 = this.particles[i];
      for (let j = i + 1; j < this.particles.length; j++) {
        const p2 = this.particles[j];
        const dx = p1.x - p2.x;
        const dy = p1.y - p2.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 155) {
          const opacity = (1 - dist / 155) * 0.32 * ((p1.depth + p2.depth) / 2);
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle = p1.color === p2.color ? p1.color + opacity + ')' : 'rgba(197, 160, 89, ' + opacity + ')';
          ctx.lineWidth = 0.8 * ((p1.depth + p2.depth) / 2);
          ctx.stroke();
        }
      }
    }

    // Connect cursor to closest nodes with traveling pulses
    if (this.mouse.x !== null && this.mouse.y !== null) {
      const maxCursorDist = 220;
      const cursorConnections = this.particles
        .map(p => {
          const dx = this.mouse.x! - p.x;
          const dy = this.mouse.y! - p.y;
          return { particle: p, dist: Math.sqrt(dx * dx + dy * dy) };
        })
        .filter(item => item.dist < maxCursorDist)
        .sort((a, b) => a.dist - b.dist)
        .slice(0, 6);

      cursorConnections.forEach(conn => {
        const force = (maxCursorDist - conn.dist) / maxCursorDist;
        const opacity = force * 0.45;
        
        ctx.beginPath();
        ctx.moveTo(this.mouse.x!, this.mouse.y!);
        ctx.lineTo(conn.particle.x, conn.particle.y);
        ctx.strokeStyle = `rgba(197, 160, 89, ${opacity})`; // Glowing gold connections
        ctx.lineWidth = 0.8 + force * 1.4;
        ctx.stroke();

        // Draw traveling glowing pulses
        const pulseTime = (Date.now() / 1200) % 1.0;
        const px = this.mouse.x! + (conn.particle.x - this.mouse.x!) * pulseTime;
        const py = this.mouse.y! + (conn.particle.y - this.mouse.y!) * pulseTime;
        ctx.beginPath();
        ctx.arc(px, py, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(197, 160, 89, 0.95)';
        ctx.shadowBlur = 4;
        ctx.shadowColor = 'rgba(197, 160, 89, 0.8)';
        ctx.fill();
        ctx.shadowBlur = 0; // Reset
      });
    }

    this.animationFrameId = requestAnimationFrame(() => this.animate());
  }

  private resizeCanvas() {
    const canvas = this.canvasRef.nativeElement;
    const container = this.heroContainerRef.nativeElement;
    canvas.width = container.clientWidth || window.innerWidth;
    canvas.height = container.clientHeight || 800;
    this.generateParticles();
  }

  private addEventHandlers() {
    window.addEventListener('resize', this.resizeListener);
    const container = this.heroContainerRef.nativeElement;
    container.addEventListener('mousemove', this.mouseMoveListener);
    container.addEventListener('mouseleave', this.mouseLeaveListener);
    container.addEventListener('click', this.mouseClickListener);
  }

  private removeEventHandlers() {
    window.removeEventListener('resize', this.resizeListener);
    if (this.heroContainerRef) {
      const container = this.heroContainerRef.nativeElement;
      container.removeEventListener('mousemove', this.mouseMoveListener);
      container.removeEventListener('mouseleave', this.mouseLeaveListener);
      container.removeEventListener('click', this.mouseClickListener);
    }
  }

  private handleMouseMove(e: MouseEvent) {
    const container = this.heroContainerRef.nativeElement;
    const rect = container.getBoundingClientRect();
    this.mouse.x = e.clientX - rect.left;
    this.mouse.y = e.clientY - rect.top;
  }

  private handleMouseLeave() {
    this.mouse.x = null;
    this.mouse.y = null;
  }

  private handleMouseClick(e: MouseEvent) {
    if (this.mouse.x === null || this.mouse.y === null) return;
    
    const clickX = this.mouse.x;
    const clickY = this.mouse.y;
    const rippleRadius = 250;

    // Apply high outward velocity impulse (push wave) to all nodes
    this.particles.forEach(p => {
      const dx = p.x - clickX;
      const dy = p.y - clickY;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < rippleRadius) {
        const force = (rippleRadius - dist) / rippleRadius;
        const angle = Math.atan2(dy, dx);
        
        // Push outward
        p.vx += Math.cos(angle) * force * 3.5;
        p.vy += Math.sin(angle) * force * 3.5;
        
        // Boost size temporarily
        p.size = p.baseSize * (1 + force * 2.0);
      }
    });
  }

  scrollToAbout(event: Event) {
    event.preventDefault();
    if (typeof document !== 'undefined') {
      const element = document.getElementById('about-section');
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }
}
