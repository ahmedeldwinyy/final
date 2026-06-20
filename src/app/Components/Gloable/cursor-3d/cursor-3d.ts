import {
  Component,
  ElementRef,
  ViewChild,
  AfterViewInit,
  OnDestroy,
  HostListener,
} from '@angular/core';
import * as THREE from 'three';

@Component({
  selector: 'app-cursor-3d',
  standalone: true,
  imports: [],
  template: `<canvas #canvas></canvas>`,
  styles: [
    `
      :host {
        display: block;
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 9998;
      }
      canvas {
        display: block;
        width: 100% !important;
        height: 100% !important;
      }
    `,
  ],
})
export class Cursor3D implements AfterViewInit, OnDestroy {
  @ViewChild('canvas') canvasRef!: ElementRef<HTMLCanvasElement>;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;

  // Main shape layers
  private wireMesh!: THREE.Mesh;
  private innerGlow!: THREE.Mesh;
  private outerAura!: THREE.Mesh;

  private rafId!: number;

  // Mouse position in NDC (-1 to +1)
  private targetX = -5; // Start off-screen
  private targetY = 5;
  private currentX = -5;
  private currentY = 5;

  // Interaction state
  private isHovering = false;
  private targetScale = 1;
  private currentScale = 1;
  private rotSpeed = { x: 0.008, y: 0.013 };

  // Pulse on click
  private pulseActive = false;
  private pulseT = 0;

  private readonly GOLD = new THREE.Color(0xc5a059);
  private readonly BLUE = new THREE.Color(0x4f8cff);

  ngAfterViewInit() {
    if (typeof window === 'undefined') return;
    this.initRenderer();
    this.buildScene();
    this.animate();
    document.addEventListener('mouseover', this.detectHover);
    document.addEventListener('click', this.onDocClick);
  }

  ngOnDestroy() {
    cancelAnimationFrame(this.rafId);
    document.removeEventListener('mouseover', this.detectHover);
    document.removeEventListener('click', this.onDocClick);
    this.renderer?.dispose();
  }

  @HostListener('document:mousemove', ['$event'])
  onMouseMove(e: MouseEvent) {
    this.targetX = (e.clientX / window.innerWidth) * 2 - 1;
    this.targetY = -(e.clientY / window.innerHeight) * 2 + 1;
  }

  @HostListener('window:resize')
  onResize() {
    if (!this.renderer || !this.camera) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private detectHover = (e: Event) => {
    const el = e.target as HTMLElement;
    this.isHovering = !!el.closest(
      'button, a, input, select, textarea, [role="button"], .cursor-pointer, label'
    );
  };

  private onDocClick = () => {
    this.pulseActive = true;
    this.pulseT = 0;
  };

  private initRenderer() {
    const canvas = this.canvasRef.nativeElement;
    const w = window.innerWidth;
    const h = window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x000000, 0);

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 100);
    this.camera.position.z = 5;
  }

  private buildScene() {
    // ---- Layer 1: Wireframe shell ----
    const wireGeo = new THREE.IcosahedronGeometry(0.5, 1);
    const wireMat = new THREE.MeshBasicMaterial({
      color: this.GOLD,
      wireframe: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.wireMesh = new THREE.Mesh(wireGeo, wireMat);
    this.scene.add(this.wireMesh);

    // ---- Layer 2: Soft inner glow fill ----
    const glowGeo = new THREE.IcosahedronGeometry(0.48, 1);
    const glowMat = new THREE.MeshBasicMaterial({
      color: this.GOLD,
      transparent: true,
      opacity: 0.07,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.BackSide,
    });
    this.innerGlow = new THREE.Mesh(glowGeo, glowMat);
    this.scene.add(this.innerGlow);

    // ---- Layer 3: Large outer aura (very transparent sphere) ----
    const auraGeo = new THREE.SphereGeometry(0.85, 16, 16);
    const auraMat = new THREE.MeshBasicMaterial({
      color: this.GOLD,
      transparent: true,
      opacity: 0.025,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.outerAura = new THREE.Mesh(auraGeo, auraMat);
    this.scene.add(this.outerAura);
  }

  private worldPos() {
    // Convert NDC to world coordinates at z=0 plane
    const aspect = window.innerWidth / window.innerHeight;
    const halfH = Math.tan(((50 * Math.PI) / 180) / 2) * this.camera.position.z;
    const halfW = halfH * aspect;
    return {
      x: this.currentX * halfW,
      y: this.currentY * halfH,
    };
  }

  private animate = () => {
    this.rafId = requestAnimationFrame(this.animate);

    // Spring follow mouse
    const ease = 0.09;
    this.currentX += (this.targetX - this.currentX) * ease;
    this.currentY += (this.targetY - this.currentY) * ease;

    const pos = this.worldPos();

    // Position all layers
    this.wireMesh.position.set(pos.x, pos.y, 0);
    this.innerGlow.position.set(pos.x, pos.y, 0);
    this.outerAura.position.set(pos.x, pos.y, 0);

    // Rotation
    const rx = this.rotSpeed.x;
    const ry = this.rotSpeed.y;
    this.wireMesh.rotation.x += rx;
    this.wireMesh.rotation.y += ry;
    this.innerGlow.rotation.x += rx;
    this.innerGlow.rotation.y += ry;
    this.outerAura.rotation.x += rx * 0.4;
    this.outerAura.rotation.y += ry * 0.4;

    // Scale spring
    this.targetScale = this.isHovering ? 1.7 : 1.0;
    this.currentScale += (this.targetScale - this.currentScale) * 0.1;
    this.wireMesh.scale.setScalar(this.currentScale);
    this.innerGlow.scale.setScalar(this.currentScale);
    this.outerAura.scale.setScalar(this.currentScale);

    // Color lerp
    const targetColor = this.isHovering ? this.BLUE : this.GOLD;
    (this.wireMesh.material as THREE.MeshBasicMaterial).color.lerp(targetColor, 0.08);
    (this.innerGlow.material as THREE.MeshBasicMaterial).color.lerp(targetColor, 0.08);
    (this.outerAura.material as THREE.MeshBasicMaterial).color.lerp(targetColor, 0.08);

    // Click pulse burst
    if (this.pulseActive) {
      this.pulseT += 0.07;
      const pulse = Math.sin(this.pulseT * Math.PI);
      const extra = pulse * 1.2;
      this.outerAura.scale.setScalar(this.currentScale + extra);
      (this.outerAura.material as THREE.MeshBasicMaterial).opacity = 0.025 + pulse * 0.12;
      if (this.pulseT >= 1) {
        this.pulseActive = false;
        this.pulseT = 0;
        (this.outerAura.material as THREE.MeshBasicMaterial).opacity = 0.025;
      }
    }

    // Speed up rotation on hover
    this.rotSpeed.x += ((this.isHovering ? 0.022 : 0.008) - this.rotSpeed.x) * 0.08;
    this.rotSpeed.y += ((this.isHovering ? 0.032 : 0.013) - this.rotSpeed.y) * 0.08;

    this.renderer.render(this.scene, this.camera);
  };
}
