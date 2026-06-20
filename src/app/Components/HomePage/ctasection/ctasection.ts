import { Component, ElementRef, ViewChild, AfterViewInit, OnDestroy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';

interface CTADash {
  radius: number;
  baseAngle: number;
  length: number;
  width: number;
  ringIndex: number;
}

@Component({
  selector: 'app-ctasection',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './ctasection.html',
  styleUrls: ['./ctasection.css'],
})
export class CTASection implements AfterViewInit, OnDestroy {
  @ViewChild('ctaCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('ctaContainer') containerRef!: ElementRef<HTMLElement>;

  private canvasContext: CanvasRenderingContext2D | null = null;
  private animationFrameId: number | null = null;
  private particles: CTADash[] = [];
  private lastTime: number = Date.now();
  private ringAngles: number[] = [];
  private ringSpeeds: number[] = [];
  private ripples: Array<{
    cx: number;
    cy: number;
    startTime: number;
    duration: number;
    maxRadius: number;
    strength: number;
  }> = [];

  mouse: { x: number | null; y: number | null } = {
    x: null,
    y: null
  };

  private resizeListener = () => this.resizeCanvas();
  private mouseMoveListener = (e: MouseEvent) => this.handleMouseMove(e);
  private mouseLeaveListener = () => this.handleMouseLeave();
  private mouseClickListener = (e: MouseEvent) => this.handleMouseClick(e);

  ngAfterViewInit() {
    this.initCanvasSystem();
  }

  ngOnDestroy() {
    this.removeEventHandlers();
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
    }
  }

  private initCanvasSystem() {
    const canvas = this.canvasRef.nativeElement;
    this.canvasContext = canvas.getContext('2d');
    if (!this.canvasContext) return;

    this.resizeCanvas();
    this.generateParticles();
    this.addEventHandlers();
    this.animate();
  }

  private generateParticles() {
    this.particles = [];
    this.ringAngles = [];
    this.ringSpeeds = [];

    const canvas = this.canvasRef.nativeElement;
    const isMobile = canvas.width < 768;

    const numRings = isMobile ? 12 : 20;
    const ringSpacing = isMobile ? 32 : 44;
    const baseRadius = isMobile ? 40 : 70;

    for (let i = 0; i < numRings; i++) {
      const radius = baseRadius + i * ringSpacing;
      // alternate speed direction
      const direction = i % 2 === 0 ? 1 : -1;
      // slow, majestic rotation speed
      const speed = direction * (0.015 + (numRings - i) * 0.002);
      
      this.ringAngles.push(0);
      this.ringSpeeds.push(speed);

      // calculate circumference and number of dashes
      const circumference = 2 * Math.PI * radius;
      const dashPeriod = isMobile ? 24 : 34; // length + gap
      const numDashes = Math.max(6, Math.round(circumference / dashPeriod));

      for (let j = 0; j < numDashes; j++) {
        const baseAngle = (j / numDashes) * Math.PI * 2;
        this.particles.push({
          radius: radius,
          baseAngle: baseAngle,
          length: isMobile ? 10 : 15,
          width: 1.5,
          ringIndex: i
        });
      }
    }
  }

  private animate() {
    const canvas = this.canvasRef.nativeElement;
    const ctx = this.canvasContext;
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const now = Date.now();
    let dt = (now - this.lastTime) * 0.001;
    this.lastTime = now;
    if (dt > 0.1) dt = 0.1; // Cap dt to avoid large jumps on tab switch

    const time = now * 0.001;

    // Center of the concentric vortex: offset to the right on desktop, centered on mobile
    const isMobile = canvas.width < 768;
    const centerX = isMobile ? canvas.width * 0.5 : canvas.width * 0.78;
    const centerY = canvas.height * 0.5;

    // Update ring rotation angles
    for (let i = 0; i < this.ringAngles.length; i++) {
      this.ringAngles[i] += this.ringSpeeds[i] * dt;
    }

    // Clean up expired ripples
    this.ripples = this.ripples.filter(ripple => {
      const elapsed = now - ripple.startTime;
      return elapsed < ripple.duration;
    });

    // 3D Perspective settings
    const rotX = -0.55; // Tilt pitch
    const rotY = 0.28;  // Tilt yaw
    const cosX = Math.cos(rotX);
    const sinX = Math.sin(rotX);
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const perspective = 900;

    // Helper to calculate warped and projected screen position
    const getWarpedPosition = (radius: number, angle: number): { x: number; y: number; isNearMouse: boolean; mouseDist: number } => {
      // 1. Subtle radial breathing sine wave
      const breathingWave = Math.sin(radius * 0.008 - time * 1.6) * 7;
      const r = radius + breathingWave;

      // 2. Local 3D Coordinates (Dome/Bowl Shape)
      const lx = r * Math.cos(angle);
      const ly = r * Math.sin(angle);
      // Center of dome is closer to viewer (negative Z)
      const maxPossibleRadius = isMobile ? 450 : 950;
      const lz = -Math.cos(Math.min(1.0, radius / maxPossibleRadius) * Math.PI * 0.5) * 70;

      // 3. 3D Rotation (Pitch & Yaw)
      const y1 = ly * cosX - lz * sinX;
      const z1 = ly * sinX + lz * cosX;
      const x2 = lx * cosY + z1 * sinY;
      const z2 = -lx * sinY + z1 * cosY;

      // 4. Perspective Projection
      const scale = perspective / (perspective + z2);
      let sx = centerX + x2 * scale;
      let sy = centerY + y1 * scale;

      // 5. Apply Click Ripple Shockwaves
      this.ripples.forEach(ripple => {
        const rdx = sx - ripple.cx;
        const rdy = sy - ripple.cy;
        const rdist = Math.sqrt(rdx * rdx + rdy * rdy);
        const elapsed = now - ripple.startTime;
        const progress = elapsed / ripple.duration;

        if (progress < 1.0) {
          const waveFront = progress * ripple.maxRadius;
          const distToWave = Math.abs(rdist - waveFront);
          const waveWidth = 140;

          if (distToWave < waveWidth) {
            // Smooth sine wave packet (push then pull back)
            const waveFactor = Math.sin((distToWave / waveWidth) * Math.PI * 2);
            const force = waveFactor * (1 - progress) * ripple.strength;
            sx += (rdx / rdist) * force;
            sy += (rdy / rdist) * force;
          }
        }
      });

      // 6. Apply Mouse Attraction Warp
      let isNearMouse = false;
      let mouseDist = 999999;
      if (this.mouse.x !== null && this.mouse.y !== null) {
        const mdx = this.mouse.x - sx;
        const mdy = this.mouse.y - sy;
        mouseDist = Math.sqrt(mdx * mdx + mdy * mdy);
        const attractionRadius = 240;

        if (mouseDist < attractionRadius) {
          isNearMouse = true;
          // Smooth curve for attraction pull
          const pull = Math.pow(1 - mouseDist / attractionRadius, 2.2) * 55;
          sx += (mdx / mouseDist) * pull;
          sy += (mdy / mouseDist) * pull;
        }
      }

      return { x: sx, y: sy, isNearMouse, mouseDist };
    };

    // Render dashes
    this.particles.forEach(p => {
      const angle = p.baseAngle + this.ringAngles[p.ringIndex];
      const pos = getWarpedPosition(p.radius, angle);

      // Skip rendering if off-screen to optimize performance
      if (pos.x < -50 || pos.x > canvas.width + 50 || pos.y < -50 || pos.y > canvas.height + 50) {
        return;
      }

      // Find tangent vector by calculating position at a tiny angle step ahead
      const posNext = getWarpedPosition(p.radius, angle + 0.012);
      const tdx = posNext.x - pos.x;
      const tdy = posNext.y - pos.y;
      const tlen = Math.sqrt(tdx * tdx + tdy * tdy);
      
      let tx = tlen > 0.01 ? tdx / tlen : 1;
      let ty = tlen > 0.01 ? tdy / tlen : 0;

      // Magnetic Vector Alignment blending
      let finalDx = tx;
      let finalDy = ty;
      const maxMagneticDist = 220;

      if (pos.isNearMouse && pos.mouseDist < maxMagneticDist && this.mouse.x !== null && this.mouse.y !== null) {
        const mdx = this.mouse.x - pos.x;
        const mdy = this.mouse.y - pos.y;
        const mdlen = Math.sqrt(mdx * mdx + mdy * mdy);

        if (mdlen > 0.1) {
          const mx = mdx / mdlen;
          const my = mdy / mdlen;
          
          // Blend factor: stronger as mouse gets closer
          const blend = Math.pow(1 - pos.mouseDist / maxMagneticDist, 2.0);
          finalDx = tx * (1 - blend) + mx * blend;
          finalDy = ty * (1 - blend) + my * blend;

          // Normalize final direction
          const finalLen = Math.sqrt(finalDx * finalDx + finalDy * finalDy);
          if (finalLen > 0.01) {
            finalDx /= finalLen;
            finalDy /= finalLen;
          }
        }
      }

      // Draw the dash segment
      const halfL = (p.length / 2) * (pos.isNearMouse ? 1.25 : 1.0);
      const xStart = pos.x - finalDx * halfL;
      const yStart = pos.y - finalDy * halfL;
      const xEnd = pos.x + finalDx * halfL;
      const yEnd = pos.y + finalDy * halfL;

      // Base opacity decreases for outer rings for depth fading
      const baseOpacity = (isMobile ? 0.35 : 0.45) * (1.0 - (p.radius / (isMobile ? 450 : 950)) * 0.45);
      
      ctx.lineCap = 'round';

      // 1. Ambient Glow (for hovered particles)
      if (pos.isNearMouse && pos.mouseDist < maxMagneticDist) {
        const blend = Math.pow(1 - pos.mouseDist / maxMagneticDist, 1.5);
        ctx.beginPath();
        ctx.moveTo(xStart, yStart);
        ctx.lineTo(xEnd, yEnd);
        ctx.strokeStyle = `rgba(79, 140, 255, ${blend * 0.28})`;
        ctx.lineWidth = 6.0;
        ctx.stroke();
      }

      // 2. Base Stroke Color Interpolation
      let strokeColor = '';
      if (pos.isNearMouse && pos.mouseDist < maxMagneticDist) {
        const blend = Math.pow(1 - pos.mouseDist / maxMagneticDist, 1.5);
        // Blend from deep brand blue (79, 140, 255) to bright cyan-white (180, 230, 255)
        const r = Math.round(79 + (180 - 79) * blend);
        const g = Math.round(140 + (230 - 140) * blend);
        const b = Math.round(255 + (255 - 255) * blend);
        const op = Math.min(baseOpacity + blend * 0.55, 0.95);
        strokeColor = `rgba(${r}, ${g}, ${b}, ${op})`;
      } else {
        strokeColor = `rgba(79, 140, 255, ${baseOpacity})`;
      }

      ctx.beginPath();
      ctx.moveTo(xStart, yStart);
      ctx.lineTo(xEnd, yEnd);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = pos.isNearMouse ? 2.3 : 1.4;
      ctx.stroke();

      // 3. Draw a bright white center core for highly magnetic/hovered particles
      if (pos.isNearMouse && pos.mouseDist < 120) {
        const coreBlend = Math.pow(1 - pos.mouseDist / 120, 2.0);
        ctx.beginPath();
        const coreHalfL = halfL * 0.5;
        ctx.moveTo(pos.x - finalDx * coreHalfL, pos.y - finalDy * coreHalfL);
        ctx.lineTo(pos.x + finalDx * coreHalfL, pos.y + finalDy * coreHalfL);
        ctx.strokeStyle = `rgba(255, 255, 255, ${coreBlend * 0.9})`;
        ctx.lineWidth = 1.0;
        ctx.stroke();
      }
    });

    this.animationFrameId = requestAnimationFrame(() => this.animate());
  }

  private resizeCanvas() {
    const canvas = this.canvasRef.nativeElement;
    const container = this.containerRef.nativeElement;
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
    this.generateParticles();
  }

  private addEventHandlers() {
    window.addEventListener('resize', this.resizeListener);
    const container = this.containerRef.nativeElement;
    container.addEventListener('mousemove', this.mouseMoveListener);
    container.addEventListener('mouseleave', this.mouseLeaveListener);
    container.addEventListener('click', this.mouseClickListener);
  }

  private removeEventHandlers() {
    window.removeEventListener('resize', this.resizeListener);
    if (this.containerRef) {
      const container = this.containerRef.nativeElement;
      container.removeEventListener('mousemove', this.mouseMoveListener);
      container.removeEventListener('mouseleave', this.mouseLeaveListener);
      container.removeEventListener('click', this.mouseClickListener);
    }
  }

  private handleMouseMove(e: MouseEvent) {
    const container = this.containerRef.nativeElement;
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
    
    // Trigger elastic shockwave ripple
    this.ripples.push({
      cx: this.mouse.x,
      cy: this.mouse.y,
      startTime: Date.now(),
      duration: 1100,
      maxRadius: this.canvasRef.nativeElement.width * 0.9,
      strength: 45
    });
  }
}
