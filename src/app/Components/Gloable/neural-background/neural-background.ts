import { Component, ElementRef, ViewChild, AfterViewInit, OnDestroy, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import * as THREE from 'three';

// ============================================================================
// Improved 3D Perlin Noise Class for Organic Flow Motion
// ============================================================================
class PerlinNoise {
  private p: number[] = new Array(512);

  constructor() {
    const permutation = [151,160,137,91,90,15,
    131,13,201,95,96,53,194,233,7,225,140,36,103,30,69,142,8,99,37,240,21,10,23,
    190, 6,148,247,120,234,75,0,26,197,62,94,252,219,203,117,35,11,32,57,177,33,
    88,237,149,56,87,174,20,125,136,171,168, 68,175,74,165,71,134,139,48,27,166,
    77,146,158,231,83,111,229,122,60,211,133,230,220,105,92,41,55,46,245,40,244,
    102,143,54, 65,25,63,161, 1,216,80,73,209,76,132,187,208, 89,18,169,200,196,
    135,130,116,188,159,86,164,100,109,198,173,186, 3,64,52,217,226,250,124,123,
    5,202,38,147,118,126,255,82,85,212,207,206,59,227,47,150,111,253,190,51,72,
    248,30,58,14,94,184,81,124,250,150,49,182,17,251,40,244,240,119,224,142,229,
    14,138,206,120,234,184,30,34,32,24,137,185,95,236,93,92,204,176,101,112,65,
    64,48,115,140,36,103,30,69,142,8,99,37,240,21,10,23,190, 6,148,247,120,234,
    75,0,26,197,62,94,252,219,203,117,35,11,32,57,177,33,88,237,149,56,87,174,
    20,125,136,171,168,68,175,74,165,71,134,139,48,27,166,77,146,158,231,83,111,
    229,122,60,211,133,230,220,105,92,41,55,46,245,40,244,102,143,54,65,25,63,161,
    1,216,80,73,209,76,132,187,208,89,18,169,200,196,135,130,116,188,159,86,164,
    100,109,198,173,186,3,64,52,217,226,250,124,123,5,202,38,147,118,126,255,82,
    85,212,207,206,59,227,47,150,110,48,115,140,36,103,30,69,142,8,99,37,240,21];
    
    for (let i = 0; i < 256; i++) {
      this.p[i] = permutation[i];
      this.p[256 + i] = permutation[i];
    }
  }

  public noise(x: number, y: number, z: number): number {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const Z = Math.floor(z) & 255;

    x -= Math.floor(x);
    y -= Math.floor(y);
    z -= Math.floor(z);

    const u = this.fade(x);
    const v = this.fade(y);
    const w = this.fade(z);

    const A = this.p[X] + Y;
    const AA = this.p[A] + Z;
    const AB = this.p[A + 1] + Z;
    const B = this.p[X + 1] + Y;
    const BA = this.p[B] + Z;
    const BB = this.p[B + 1] + Z;

    return this.lerp(w, this.lerp(v, this.lerp(u, this.grad(this.p[AA], x, y, z),
                                                   this.grad(this.p[BA], x - 1, y, z)),
                                   this.lerp(u, this.grad(this.p[AB], x, y - 1, z),
                                                   this.grad(this.p[BB], x - 1, y - 1, z))),
                         this.lerp(v, this.lerp(u, this.grad(this.p[AA + 1], x, y, z - 1),
                                                   this.grad(this.p[BA + 1], x - 1, y, z - 1)),
                                   this.lerp(u, this.grad(this.p[AB + 1], x, y - 1, z - 1),
                                                   this.grad(this.p[BB + 1], x - 1, y - 1, z - 1))));
  }

  private fade(t: number): number {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  private lerp(t: number, a: number, b: number): number {
    return a + t * (b - a);
  }

  private grad(hash: number, x: number, y: number, z: number): number {
    const h = hash & 15;
    const u = h < 8 ? x : y;
    const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
    return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
  }
}

// ============================================================================
// Interfaces
// ============================================================================
interface Node3D {
  position: THREE.Vector3;
  basePosition: THREE.Vector3;
  velocity: THREE.Vector3;
  color: THREE.Color;
  baseSize: number;
  size: number;
  noiseOffset: number;
  depth: number;
  pulsePhase: number;
  pulseSpeed: number;
}

interface Pulse3D {
  fromNode: Node3D;
  toNode: Node3D;
  progress: number;
  speed: number;
}

// ============================================================================
// Angular Component
// ============================================================================
@Component({
  selector: 'app-neural-background',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './neural-background.html',
  styleUrls: ['./neural-background.css']
})
export class NeuralBackground implements AfterViewInit, OnDestroy {
  @ViewChild('canvas') canvasRef!: ElementRef<HTMLCanvasElement>;

  // Three.js Core
  private renderer!: THREE.WebGLRenderer;
  private camera!: THREE.PerspectiveCamera;
  private scene!: THREE.Scene;
  private networkGroup!: THREE.Group;

  // WebGL Objects
  private pointsGeometry!: THREE.BufferGeometry;
  private pointsMaterial!: THREE.PointsMaterial;
  private pointsObj!: THREE.Points;

  private linesGeometry!: THREE.BufferGeometry;
  private linesMaterial!: THREE.LineBasicMaterial;
  private linesObj!: THREE.LineSegments;

  private pulseGeometry!: THREE.BufferGeometry;
  private pulseMaterial!: THREE.PointsMaterial;
  private pulseObj!: THREE.Points;

  // Attributes
  private linePositionsAttr!: THREE.BufferAttribute;
  private lineColorsAttr!: THREE.BufferAttribute;
  private maxLines = 1500;

  // Simulation parameters
  private nodes: Node3D[] = [];
  private pulses: Pulse3D[] = [];
  private perlin = new PerlinNoise();
  private animationId: number | null = null;

  // Interactivity tracking
  private mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
  private scroll = { y: 0, lastY: 0, speed: 0 };
  private isMobile = false;
  private isThinking = false;

  ngAfterViewInit() {
    this.initThree();
  }

  ngOnDestroy() {
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
    }

    // Clean up buffers & textures
    if (this.pointsGeometry) this.pointsGeometry.dispose();
    if (this.pointsMaterial) this.pointsMaterial.dispose();
    if (this.linesGeometry) this.linesGeometry.dispose();
    if (this.linesMaterial) this.linesMaterial.dispose();
    if (this.pulseGeometry) this.pulseGeometry.dispose();
    if (this.pulseMaterial) this.pulseMaterial.dispose();
    
    if (this.renderer) {
      this.renderer.dispose();
    }
  }

  @HostListener('window:resize')
  onResize() {
    if (!this.renderer) return;
    
    this.isMobile = window.innerWidth < 768;
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);

    // Rebuild points & line arrays for viewport size scaling
    this.networkGroup.remove(this.pointsObj);
    this.networkGroup.remove(this.linesObj);
    this.networkGroup.remove(this.pulseObj);

    this.pointsGeometry.dispose();
    this.linesGeometry.dispose();
    this.pulseGeometry.dispose();

    this.generateNetwork();
  }

  @HostListener('window:mousemove', ['$event'])
  onMouseMove(event: MouseEvent) {
    // Convert client coordinates to normalized screen coordinates (-1 to 1)
    this.mouse.targetX = (event.clientX / window.innerWidth) * 2 - 1;
    this.mouse.targetY = -(event.clientY / window.innerHeight) * 2 + 1;
  }

  @HostListener('window:mouseleave', [])
  onMouseLeave() {
    this.mouse.targetX = 0;
    this.mouse.targetY = 0;
  }

  @HostListener('window:scroll', [])
  onScroll() {
    this.scroll.speed = (window.scrollY - this.scroll.lastY) * 0.18;
    this.scroll.lastY = window.scrollY;
  }

  @HostListener('document:mouseover', ['$event'])
  onDocumentMouseOver(event: MouseEvent) {
    const target = event.target as HTMLElement;
    if (!target) return;

    // Direct event delegation to check if hovering interactive controls
    const interactive = target.closest('a, button, .interactive-card, .luxury-card, .news-card, input, select, textarea');
    if (interactive) {
      if (!this.isThinking) {
        this.isThinking = true;
        this.triggerRippleFromScreen(this.mouse.targetX, this.mouse.targetY, 150, 2.5);
      }
    } else {
      this.isThinking = false;
    }
  }

  // ============================================================================
  // Initialization & Constellation Setup
  // ============================================================================
  private initThree() {
    const canvas = this.canvasRef.nativeElement;
    this.isMobile = window.innerWidth < 768;

    // Renderer
    this.renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Scene
    this.scene = new THREE.Scene();

    // Camera
    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 1, 1000);
    this.camera.position.z = 250;

    // Container Group
    this.networkGroup = new THREE.Group();
    this.scene.add(this.networkGroup);

    this.generateNetwork();
    this.animate();
  }

  private generateNetwork() {
    const numNodes = this.isMobile ? 70 : 180;
    this.nodes = [];
    this.pulses = [];

    // Styling colors: Warm Sandstone (#D6C2A1), AI accent blue (#4F8CFF), Soft Ivory (#F7F4EE)
    const colorPalette = [
      new THREE.Color('#D6C2A1'), // Sandstone
      new THREE.Color('#4F8CFF'), // AI Blue
      new THREE.Color('#F7F4EE'), // Soft Ivory
      new THREE.Color('#1E293B')  // Soft Slate
    ];

    const boxWidth = window.innerWidth * 0.75;
    const boxHeight = window.innerHeight * 0.75;
    const boxDepth = 250;

    for (let i = 0; i < numNodes; i++) {
      const pos = new THREE.Vector3(
        (Math.random() - 0.5) * boxWidth,
        (Math.random() - 0.5) * boxHeight,
        (Math.random() - 0.5) * boxDepth
      );

      const dice = Math.random();
      let nodeColor = colorPalette[2]; // default Ivory
      if (dice < 0.35) {
        nodeColor = colorPalette[0]; // Sandstone
      } else if (dice < 0.65) {
        nodeColor = colorPalette[1]; // Accent Blue
      } else if (dice < 0.8) {
        nodeColor = colorPalette[3]; // Soft Slate / Navy
      }

      const size = Math.random() * 3.5 + 2.0;

      this.nodes.push({
        position: pos.clone(),
        basePosition: pos.clone(),
        velocity: new THREE.Vector3(),
        color: nodeColor,
        baseSize: size,
        size: size,
        noiseOffset: Math.random() * 500,
        depth: Math.random() * 0.8 + 0.2,
        pulsePhase: Math.random() * Math.PI * 2,
        pulseSpeed: 0.005 + Math.random() * 0.01
      });
    }

    this.buildPointsGeometry();
    this.buildLinesGeometry();
  }

  private createCircleGlowTexture(): THREE.Texture {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
      gradient.addColorStop(0.2, 'rgba(255, 255, 255, 0.85)');
      gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.25)');
      gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 64, 64);
    }
    const texture = new THREE.CanvasTexture(canvas);
    return texture;
  }

  private buildPointsGeometry() {
    this.pointsGeometry = new THREE.BufferGeometry();
    const positions = new Float32Array(this.nodes.length * 3);
    const colors = new Float32Array(this.nodes.length * 3);

    this.nodes.forEach((node, i) => {
      positions[i * 3] = node.position.x;
      positions[i * 3 + 1] = node.position.y;
      positions[i * 3 + 2] = node.position.z;

      colors[i * 3] = node.color.r;
      colors[i * 3 + 1] = node.color.g;
      colors[i * 3 + 2] = node.color.b;
    });

    this.pointsGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.pointsGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const texture = this.createCircleGlowTexture();
    this.pointsMaterial = new THREE.PointsMaterial({
      size: 13, // Global scaling size
      map: texture,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.pointsObj = new THREE.Points(this.pointsGeometry, this.pointsMaterial);
    this.networkGroup.add(this.pointsObj);

    // Dynamic Pulses Geometry Overlay
    this.pulseGeometry = new THREE.BufferGeometry();
    const maxPulses = 100;
    const pulsePositions = new Float32Array(maxPulses * 3);
    this.pulseGeometry.setAttribute('position', new THREE.BufferAttribute(pulsePositions, 3));

    this.pulseMaterial = new THREE.PointsMaterial({
      size: 24, // Glow pulses
      map: texture,
      color: new THREE.Color('#4F8CFF'), // Accent Blue Packets
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.pulseObj = new THREE.Points(this.pulseGeometry, this.pulseMaterial);
    this.networkGroup.add(this.pulseObj);
  }

  private buildLinesGeometry() {
    this.linesGeometry = new THREE.BufferGeometry();
    const posBuffer = new Float32Array(this.maxLines * 2 * 3);
    const colorBuffer = new Float32Array(this.maxLines * 2 * 3);

    this.linePositionsAttr = new THREE.BufferAttribute(posBuffer, 3);
    this.lineColorsAttr = new THREE.BufferAttribute(colorBuffer, 3);

    this.linesGeometry.setAttribute('position', this.linePositionsAttr);
    this.linesGeometry.setAttribute('color', this.lineColorsAttr);

    this.linesMaterial = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.linesObj = new THREE.LineSegments(this.linesGeometry, this.linesMaterial);
    this.networkGroup.add(this.linesObj);
  }

  // ============================================================================
  // Animation loop & Physics Update
  // ============================================================================
  private animate() {
    this.animationId = requestAnimationFrame(() => this.animate());

    const time = Date.now() * (this.isThinking ? 0.0006 : 0.00015);

    // Scroll speed physics damping
    this.scroll.speed += (0 - this.scroll.speed) * 0.1;

    // Smooth cursor coordinates tracking
    this.mouse.x += (this.mouse.targetX - this.mouse.x) * 0.04;
    this.mouse.y += (this.mouse.targetY - this.mouse.y) * 0.04;

    // Parallax scene tilting
    this.networkGroup.rotation.y = this.mouse.x * 0.15;
    this.networkGroup.rotation.x = -this.mouse.y * 0.15;

    const maxDist = this.isMobile ? 85 : 125;

    // Update nodes coordinates
    this.nodes.forEach(node => {
      // 1. Perlin noise displacement flow field
      const nx = node.basePosition.x * 0.002 + time;
      const ny = node.basePosition.y * 0.002 + time;
      const nz = node.basePosition.z * 0.002 + node.noiseOffset;

      const noiseX = this.perlin.noise(nx, ny, nz);
      const noiseY = this.perlin.noise(ny, nz, nx);
      const noiseZ = this.perlin.noise(nz, nx, ny);

      const flowForce = this.isThinking ? 0.55 : 0.28;
      node.velocity.x += noiseX * flowForce;
      node.velocity.y += noiseY * flowForce;
      node.velocity.z += noiseZ * flowForce;

      // 2. Scroll push momentum force
      if (Math.abs(this.scroll.speed) > 0.01) {
        node.velocity.y -= this.scroll.speed * 0.06 * node.depth;
      }

      // 3. Mouse attraction gravity
      if (this.mouse.targetX !== 0 || this.mouse.targetY !== 0) {
        const screenPos = node.position.clone().project(this.camera);
        const m2D = new THREE.Vector2(this.mouse.targetX, this.mouse.targetY);
        const s2D = new THREE.Vector2(screenPos.x, screenPos.y);
        const dist2D = m2D.distanceTo(s2D);

        if (dist2D < 0.4) {
          const force = (0.4 - dist2D) / 0.4;
          const m3D = new THREE.Vector3(this.mouse.targetX, this.mouse.targetY, screenPos.z).unproject(this.camera);
          const dir = m3D.sub(node.position);
          const dist3D = dir.length();

          if (dist3D > 1) {
            dir.normalize();
            node.velocity.addScaledVector(dir, force * 0.45 * node.depth);
          }
        }
      }

      // 4. Elastic returning spring force
      const elastic = 0.006;
      node.velocity.x += (node.basePosition.x - node.position.x) * elastic;
      node.velocity.y += (node.basePosition.y - node.position.y) * elastic;
      node.velocity.z += (node.basePosition.z - node.position.z) * elastic;

      // Friction damping
      const friction = this.isThinking ? 0.94 : 0.92;
      node.velocity.multiplyScalar(friction);

      // Apply coordinates
      node.position.add(node.velocity);
    });

    // Update elements buffers
    this.updatePoints();
    this.updateLines();
    this.updatePulses();

    // Render WebGL
    this.renderer.render(this.scene, this.camera);
  }

  private updatePoints() {
    const posAttr = this.pointsGeometry.getAttribute('position') as THREE.BufferAttribute;
    const pos = posAttr.array as Float32Array;

    this.nodes.forEach((node, i) => {
      pos[i * 3] = node.position.x;
      pos[i * 3 + 1] = node.position.y;
      pos[i * 3 + 2] = node.position.z;
    });

    posAttr.needsUpdate = true;
  }

  private updateLines() {
    const pos = this.linePositionsAttr.array as Float32Array;
    const colors = this.lineColorsAttr.array as Float32Array;
    let lineCount = 0;

    const maxDist = this.isMobile ? 85 : 125;

    for (let i = 0; i < this.nodes.length; i++) {
      const n1 = this.nodes[i];
      for (let j = i + 1; j < this.nodes.length; j++) {
        if (lineCount >= this.maxLines) break;

        const n2 = this.nodes[j];
        const dist = n1.position.distanceTo(n2.position);

        if (dist < maxDist) {
          const index = lineCount * 2;

          pos[index * 3] = n1.position.x;
          pos[index * 3 + 1] = n1.position.y;
          pos[index * 3 + 2] = n1.position.z;

          pos[index * 3 + 3] = n2.position.x;
          pos[index * 3 + 4] = n2.position.y;
          pos[index * 3 + 5] = n2.position.z;

          const opacity = (1 - dist / maxDist) * 0.35;

          colors[index * 3] = n1.color.r * opacity;
          colors[index * 3 + 1] = n1.color.g * opacity;
          colors[index * 3 + 2] = n1.color.b * opacity;

          colors[index * 3 + 3] = n2.color.r * opacity;
          colors[index * 3 + 4] = n2.color.g * opacity;
          colors[index * 3 + 5] = n2.color.b * opacity;

          lineCount++;

          // Chain packets flows
          if (Math.random() < 0.00035 && this.pulses.length < (this.isMobile ? 12 : 30)) {
            this.pulses.push({
              fromNode: n1,
              toNode: n2,
              progress: 0,
              speed: 0.006 + Math.random() * 0.012
            });
          }
        }
      }
    }

    this.linePositionsAttr.needsUpdate = true;
    this.lineColorsAttr.needsUpdate = true;
    this.linesGeometry.setDrawRange(0, lineCount * 2);
  }

  private updatePulses() {
    const posAttr = this.pulseGeometry.getAttribute('position') as THREE.BufferAttribute;
    const pos = posAttr.array as Float32Array;
    let activePulseCount = 0;

    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const pulse = this.pulses[i];
      pulse.progress += pulse.speed;

      if (pulse.progress >= 1) {
        // Chain packets routing automatically
        const nextNode = this.findNextNeighbor(pulse.toNode);
        if (nextNode && Math.random() < 0.78 && this.pulses.length < 50) {
          pulse.fromNode = pulse.toNode;
          pulse.toNode = nextNode;
          pulse.progress = 0;
        } else {
          this.pulses.splice(i, 1);
          continue;
        }
      }

      const px = pulse.fromNode.position.x + (pulse.toNode.position.x - pulse.fromNode.position.x) * pulse.progress;
      const py = pulse.fromNode.position.y + (pulse.toNode.position.y - pulse.fromNode.position.y) * pulse.progress;
      const pz = pulse.fromNode.position.z + (pulse.toNode.position.z - pulse.fromNode.position.z) * pulse.progress;

      pos[activePulseCount * 3] = px;
      pos[activePulseCount * 3 + 1] = py;
      pos[activePulseCount * 3 + 2] = pz;

      activePulseCount++;
      if (activePulseCount >= 100) break;
    }

    // Hide inactive pulses
    for (let i = activePulseCount; i < 100; i++) {
      pos[i * 3] = 99999;
      pos[i * 3 + 1] = 99999;
      pos[i * 3 + 2] = 99999;
    }

    posAttr.needsUpdate = true;
  }

  private findNextNeighbor(node: Node3D): Node3D | null {
    const maxDist = this.isMobile ? 85 : 125;
    const candidates = this.nodes
      .filter(n => n !== node)
      .map(n => ({ node: n, dist: n.position.distanceTo(node.position) }))
      .filter(c => c.dist < maxDist)
      .sort((a, b) => a.dist - b.dist);

    if (candidates.length > 0) {
      const idx = Math.floor(Math.random() * Math.min(candidates.length, 3));
      return candidates[idx].node;
    }
    return null;
  }

  private triggerRippleFromScreen(sx: number, sy: number, radius3D: number, speedBoost: number) {
    const screenPos = new THREE.Vector3(sx, sy, 0.5);
    const m3D = screenPos.unproject(this.camera);

    this.nodes.forEach(p => {
      const dist = p.position.distanceTo(m3D);
      if (dist < radius3D) {
        const force = (radius3D - dist) / radius3D;
        const dir = p.position.clone().sub(m3D).normalize();

        // Push elastically outward
        p.velocity.addScaledVector(dir, force * speedBoost * p.depth);
        p.size = p.baseSize * (1 + force * 1.5);
      }
    });
  }
}
