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

interface StudentStar {
  id: number;
  name: string;
  projectName: string;
  category: 'ml' | 'cv' | 'nlp' | 'robotics' | 'ds';
  categoryLabel: string;
  achievement: string;
  techStack: string[];
  x: number; // Base position X
  y: number; // Base position Y
  targetX?: number; // Physics targets
  targetY?: number;
  size: number;
  pulseSpeed: number;
  pulseVal: number;
  glowColor: string;
}

interface AmbientStar {
  x: number;
  y: number;
  size: number;
  alpha: number;
  driftSpeedX: number;
  driftSpeedY: number;
}

@Component({
  selector: 'app-achievement-constellation',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './achievement-constellation.html',
  styleUrls: ['./achievement-constellation.css']
})
export class AchievementConstellation implements AfterViewInit, OnDestroy {
  private readonly elRef = inject(ElementRef);
  private readonly cdr = inject(ChangeDetectorRef);

  @ViewChild('constellationCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;

  // Filter & Navigation
  selectedCategory = signal<string>('all');
  hoveredStar = signal<StudentStar | null>(null);
  
  // HTML detail card positions
  cardX = signal<number>(0);
  cardY = signal<number>(0);
  cardVisible = signal<boolean>(false);

  // Success story stars data (Coordinates calibrated in a 1400x800 coordinate universe)
  successStars: StudentStar[] = [
    {
      id: 1,
      name: 'فاطمة الحربي',
      projectName: 'نظام التشخيص الطبي بالذكاء الاصطناعي',
      category: 'ml',
      categoryLabel: 'تعلم الآلة',
      achievement: 'عملت نموذج تعلم عميق بيكشف بدري عن اعتلال الشبكية السكري بدقة 98.4٪، والبحث بتاعها اتنشر في مجلة IEEE العلمية المرموقة.',
      techStack: ['TensorFlow', 'Python', 'OpenCV', 'Keras'],
      x: 350,
      y: 220,
      size: 7,
      pulseSpeed: 0.04,
      pulseVal: 0,
      glowColor: '#a855f7' // Purple
    },
    {
      id: 2,
      name: 'يوسف العتيبي',
      projectName: 'طائرة التجوال الذاتي في الحرم الجامعي',
      category: 'robotics',
      categoryLabel: 'الروبوتات',
      achievement: 'بنى طيارة درون رباعية بتشتغل بنظام ROS والذكاء الاصطناعي عشان تطير وتتجنب العقبات لوحدها في الكلية.',
      techStack: ['ROS', 'C++', 'Jetson Nano', 'Edge AI'],
      x: 650,
      y: 180,
      size: 7,
      pulseSpeed: 0.035,
      pulseVal: 0,
      glowColor: '#10b981' // Emerald/Green
    },
    {
      id: 3,
      name: 'ديما السديري',
      projectName: 'مترجم اللهجات العربية الذكي',
      category: 'nlp',
      categoryLabel: 'معالجة اللغة الطبيعية',
      achievement: 'دربت نموذج ذكي بيترجم اللهجات العربية المختلفة بدقة عالية جداً وغير مسبوقة.',
      techStack: ['PyTorch', 'Transformers', 'HuggingFace', 'Python'],
      x: 1050,
      y: 250,
      size: 7,
      pulseSpeed: 0.03,
      pulseVal: 0,
      glowColor: '#C5A059' // Antique Gold
    },
    {
      id: 4,
      name: 'عبدالرحمن الفهد',
      projectName: 'نظام الري الذكي وإدارة المياه',
      category: 'ds',
      categoryLabel: 'علم البيانات',
      achievement: 'عمل نظام ري ذكي بيتوقع رطوبة التربة والطقس، وده وفر 35٪ من مياه ري الكلية.',
      techStack: ['IoT', 'Scikit-Learn', 'Pandas', 'Raspberry Pi'],
      x: 220,
      y: 480,
      size: 7,
      pulseSpeed: 0.045,
      pulseVal: 0,
      glowColor: '#ec4899' // Pink/Rose
    },
    {
      id: 5,
      name: 'سارة القحطاني',
      projectName: 'مساعد قراءة الشفاه بالذكاء الاصطناعي',
      category: 'cv',
      categoryLabel: 'الرؤية الحاسوبية',
      achievement: 'اخترعت نظام بيقرأ الشفايف في وقتها للطلاب ضعاف السمع، وخدت بيه المركز الأول في الهاكاثون الوطني.',
      techStack: ['PyTorch', 'MediaPipe', 'LSTM', 'OpenCV'],
      x: 520,
      y: 420,
      size: 7,
      pulseSpeed: 0.05,
      pulseVal: 0,
      glowColor: '#3b82f6' // Light Blue
    },
    {
      id: 6,
      name: 'فيصل المطيري',
      projectName: 'مؤشر التنبؤ بنجاح الطلاب الأكاديمي',
      category: 'ds',
      categoryLabel: 'علم البيانات',
      achievement: 'عمل لوحة تحكم ذكية بتتوقع الطلاب اللي ممكن يتعثروا دراسياً بدري، وده حسن نسب التخرج بنسبة 12٪.',
      techStack: ['Python', 'XGBoost', 'SQL', 'Tableau'],
      x: 850,
      y: 350,
      size: 7,
      pulseSpeed: 0.038,
      pulseVal: 0,
      glowColor: '#ec4899' // Pink/Rose
    },
    {
      id: 7,
      name: 'ليان الغامدي',
      projectName: 'مترجم لغة الإشارة الفوري',
      category: 'cv',
      categoryLabel: 'الرؤية الحاسوبية',
      achievement: 'عملت تطبيق بيترجم لغة الإشارة لكلام وصوت مسموع في وقتها عشان يسهل التواصل.',
      techStack: ['MediaPipe', 'TensorFlow', 'LSTM', 'Android'],
      x: 750,
      y: 580,
      size: 7,
      pulseSpeed: 0.042,
      pulseVal: 0,
      glowColor: '#3b82f6' // Light Blue
    },
    {
      id: 8,
      name: 'خالد الدوسري',
      projectName: 'نموذج الإرشاد الأكاديمي الذكي RAG',
      category: 'nlp',
      categoryLabel: 'معالجة اللغة الطبيعية',
      achievement: 'بنى نموذج الـ RAG الذكي اللي بيشغل مساعد الكلية الأكاديمي دلوقتي عشان يساعد زمايله.',
      techStack: ['LangChain', 'Llama-3', 'Vector DB', 'Python'],
      x: 1180,
      y: 520,
      size: 7,
      pulseSpeed: 0.032,
      pulseVal: 0,
      glowColor: '#C5A059' // Antique Gold
    },
    {
      id: 9,
      name: 'عمر السعيد',
      projectName: 'التحكم الدقيق للذراع الروبوتية بالتعلم المعزز',
      category: 'robotics',
      categoryLabel: 'الروبوتات',
      achievement: 'صمم ذراع روبوت بتتحكم فيها خوارزمية ذكاء اصطناعي عشان تفرز عينات المعمل بدقة متناهية.',
      techStack: ['Reinforcement Learning', 'OpenAI Gym', 'ROS', 'Python'],
      x: 480,
      y: 650,
      size: 7,
      pulseSpeed: 0.036,
      pulseVal: 0,
      glowColor: '#10b981' // Green
    },
    {
      id: 10,
      name: 'ريم المنصوري',
      projectName: 'محسن شبكة طاقة الحرم الجامعي',
      category: 'ml',
      categoryLabel: 'تعلم الآلة',
      achievement: 'عملت نظام بيتوقع استهلاك وتخزين الطاقة الشمسية في الكلية، ووفرت 20٪ من التكاليف السنوية.',
      techStack: ['Reinforcement Learning', 'Python', 'Prophet', 'EnergyPlus'],
      x: 980,
      y: 640,
      size: 7,
      pulseSpeed: 0.044,
      pulseVal: 0,
      glowColor: '#a855f7' // Purple
    }
  ];

  // Particle properties
  private ambientStars: AmbientStar[] = [];
  private canvasCtx: CanvasRenderingContext2D | null = null;
  private animationFrameId?: number;
  private isIgnited = false;
  private entranceProgress = 0; // 0 to 1 for scroll entrance drift

  // Camera coordinates (Pan & Zoom)
  private zoomScale = 1.0;
  private offsetX = 0;
  private offsetY = 0;

  // Mouse Drag Panning state
  private isDragging = false;
  private startDragX = 0;
  private startDragY = 0;
  private currentMouseX = 0;
  private currentMouseY = 0;

  ngAfterViewInit() {
    this.initCanvas();
    this.generateAmbientStars();
    this.setupIntersectionObserver();
    this.animate();
  }

  ngOnDestroy() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
  }

  private initCanvas() {
    const canvas = this.canvasRef.nativeElement;
    const parent = canvas.parentElement;
    if (parent) {
      canvas.width = parent.clientWidth;
      canvas.height = 680;
    }
    this.canvasCtx = canvas.getContext('2d');
    
    // Center the camera on first load
    this.centerCamera();
  }

  private centerCamera() {
    const canvas = this.canvasRef.nativeElement;
    // We want to center the coordinates (approx 700, 400) inside the canvas space
    this.offsetX = (canvas.width / 2) - (700 * this.zoomScale);
    this.offsetY = (canvas.height / 2) - (400 * this.zoomScale);
  }

  @HostListener('window:resize')
  onResize() {
    const canvas = this.canvasRef.nativeElement;
    const parent = canvas.parentElement;
    if (parent && this.canvasCtx) {
      const oldW = canvas.width;
      const oldH = canvas.height;
      canvas.width = parent.clientWidth;
      
      // Recenter offset relative to new screen width
      this.offsetX += (canvas.width - oldW) / 2;
    }
  }

  private generateAmbientStars() {
    this.ambientStars = [];
    const colors = ['#ffffff', '#7FA6C9', '#6E7EBB', '#C5A059'];
    for (let i = 0; i < 160; i++) {
      this.ambientStars.push({
        x: Math.random() * 1600 - 100, // wider coordinate system
        y: Math.random() * 1000 - 100,
        size: 0.5 + Math.random() * 1.5,
        alpha: 0.2 + Math.random() * 0.6,
        driftSpeedX: (Math.random() - 0.5) * 0.08,
        driftSpeedY: (Math.random() - 0.5) * 0.08
      });
    }
  }

  private setupIntersectionObserver() {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      this.isIgnited = true;
      this.entranceProgress = 1.0;
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            this.isIgnited = true;
            observer.disconnect();
          }
        });
      },
      { threshold: 0.15 }
    );

    observer.observe(this.elRef.nativeElement);
  }

  // --- Animation loop ---
  private animate = () => {
    this.draw();
    this.animationFrameId = requestAnimationFrame(this.animate);
  };

  private draw() {
    if (!this.canvasCtx || !this.canvasRef) return;
    const canvas = this.canvasRef.nativeElement;
    const ctx = this.canvasCtx;

    // Deep Dark Cosmic Background
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw space nebula gradients
    const radialGlow = ctx.createRadialGradient(
      canvas.width / 2, canvas.height / 2, 50,
      canvas.width / 2, canvas.height / 2, canvas.width
    );
    radialGlow.addColorStop(0, '#0a101e');
    radialGlow.addColorStop(1, '#050b14');
    ctx.fillStyle = radialGlow;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    
    // Apply Pan and Zoom Transforms
    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.zoomScale, this.zoomScale);

    // Dynamic Entrance Animation
    if (this.isIgnited && this.entranceProgress < 1.0) {
      this.entranceProgress += 0.02;
      if (this.entranceProgress > 1.0) this.entranceProgress = 1.0;
    }

    // 1. Draw connections/lines between ambient stars in proximity (Neural Network)
    ctx.strokeStyle = 'rgba(110, 126, 187, 0.06)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i < this.ambientStars.length; i++) {
      const s1 = this.ambientStars[i];
      
      // Update drift position
      s1.x += s1.driftSpeedX;
      s1.y += s1.driftSpeedY;
      
      // Keep inside bounds
      if (s1.x < -200) s1.x = 1800;
      if (s1.x > 1800) s1.x = -200;
      if (s1.y < -200) s1.y = 1200;
      if (s1.y > 1200) s1.y = -200;

      // Draw Star
      ctx.beginPath();
      ctx.arc(s1.x, s1.y, s1.size, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = s1.alpha * (0.3 + 0.7 * Math.sin(Date.now() * 0.001 * s1.size));
      ctx.fill();
    }

    // Connections between ambient stars (Neural-like structure)
    ctx.globalAlpha = 1.0;
    for (let i = 0; i < this.ambientStars.length; i += 3) {
      const s1 = this.ambientStars[i];
      for (let j = i + 1; j < i + 6; j++) {
        if (j >= this.ambientStars.length) break;
        const s2 = this.ambientStars[j];
        const dx = s1.x - s2.x;
        const dy = s1.y - s2.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist < 110) {
          ctx.beginPath();
          ctx.moveTo(s1.x, s1.y);
          ctx.lineTo(s2.x, s2.y);
          ctx.stroke();
        }
      }
    }

    // 2. Draw connections between success story stars
    ctx.lineWidth = 1.2;
    for (let i = 0; i < this.successStars.length; i++) {
      const s1 = this.successStars[i];
      const category = this.selectedCategory();
      const s1Visible = category === 'all' || s1.category === category;

      if (!s1Visible) continue;

      for (let j = i + 1; j < this.successStars.length; j++) {
        const s2 = this.successStars[j];
        const s2Visible = category === 'all' || s2.category === category;
        
        if (!s2Visible) continue;

        const dx = s1.x - s2.x;
        const dy = s1.y - s2.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 380) { // Connect nodes in similar regions
          const alphaFactor = (380 - dist) / 380 * 0.28 * this.entranceProgress;
          
          ctx.beginPath();
          ctx.moveTo(s1.x, s1.y);
          ctx.lineTo(s2.x, s2.y);
          
          // Gradient between success star colors
          const lineGrad = ctx.createLinearGradient(s1.x, s1.y, s2.x, s2.y);
          lineGrad.addColorStop(0, this.hexToRgba(s1.glowColor, alphaFactor));
          lineGrad.addColorStop(1, this.hexToRgba(s2.glowColor, alphaFactor));
          
          ctx.strokeStyle = lineGrad;
          ctx.stroke();
        }
      }
    }

    // 3. Draw Success Stars themselves with glows, pulses, and text names
    this.successStars.forEach((star) => {
      // Animate pulsing
      star.pulseVal += star.pulseSpeed;
      const pulseMult = 1.0 + Math.sin(star.pulseVal) * 0.25;

      const category = this.selectedCategory();
      const isActive = category === 'all' || star.category === category;
      const isHovered = this.hoveredStar()?.id === star.id;

      // Handle scroll entry: slide stars gently from spread out coordinates
      let drawX = star.x;
      let drawY = star.y;
      
      if (this.entranceProgress < 1.0) {
        // Slide inward from offset
        const offsetX = (star.x - 700) * (1 - this.entranceProgress) * 0.5;
        const offsetY = (star.y - 400) * (1 - this.entranceProgress) * 0.5;
        drawX = star.x + offsetX;
        drawY = star.y + offsetY;
      }

      ctx.save();

      // Core opacity adjustments for active/dim state
      let starAlpha = isActive ? 1.0 : 0.15;
      if (isHovered) starAlpha = 1.0;

      // Glow halo rings
      ctx.shadowBlur = isHovered ? 26 : 14;
      ctx.shadowColor = star.glowColor;
      
      ctx.beginPath();
      ctx.arc(drawX, drawY, star.size * pulseMult, 0, Math.PI * 2);
      ctx.fillStyle = this.hexToRgba(star.glowColor, starAlpha);
      ctx.fill();

      // Inner glowing core
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(drawX, drawY, star.size * 0.4, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = starAlpha;
      ctx.fill();

      // Outer breathing orbit ring (drawn for active stars or hovered stars)
      if (isActive || isHovered) {
        ctx.strokeStyle = this.hexToRgba(star.glowColor, 0.45 * starAlpha);
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.arc(drawX, drawY, star.size * 2.8 * pulseMult, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw short label under the star (Arabic title)
      ctx.font = '500 11.5px Inter, Manrope, sans-serif';
      ctx.fillStyle = 'rgba(248, 246, 240, 0.7)';
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = 3;
      ctx.globalAlpha = starAlpha;
      ctx.fillText(star.projectName, drawX, drawY + star.size * 4 + 6);
      
      ctx.restore();
    });

    ctx.restore();
  }

  // --- Interaction / Move / Zoom ---
  onCanvasMouseDown(event: MouseEvent) {
    this.isDragging = true;
    this.startDragX = event.clientX - this.offsetX;
    this.startDragY = event.clientY - this.offsetY;
  }

  onCanvasMouseMove(event: MouseEvent) {
    const canvas = this.canvasRef.nativeElement;
    this.currentMouseX = event.clientX;
    this.currentMouseY = event.clientY;

    if (this.isDragging) {
      // Pan camera coordinates
      this.offsetX = event.clientX - this.startDragX;
      this.offsetY = event.clientY - this.startDragY;
      
      // Update HTML card location on drag
      if (this.hoveredStar()) {
        this.updateCardCoordinates(this.hoveredStar()!);
      }
      return;
    }

    // Normal move: check collision hover on Success Stars
    const rect = canvas.getBoundingClientRect();
    const mouseCanvasX = (event.clientX - rect.left - this.offsetX) / this.zoomScale;
    const mouseCanvasY = (event.clientY - rect.top - this.offsetY) / this.zoomScale;

    let foundStar: StudentStar | null = null;

    for (let i = 0; i < this.successStars.length; i++) {
      const star = this.successStars[i];
      const category = this.selectedCategory();
      const isActive = category === 'all' || star.category === category;
      
      if (!isActive) continue;

      const dx = mouseCanvasX - star.x;
      const dy = mouseCanvasY - star.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Collision threshold: 24px around success star center
      if (dist < 24) {
        foundStar = star;
        break;
      }
    }

    if (foundStar) {
      this.hoveredStar.set(foundStar);
      this.updateCardCoordinates(foundStar);
      this.cardVisible.set(true);
    } else {
      // Don't hide immediately to allow mouse to enter the popup if needed
      // Check distance from current hovered star, if cursor is far, hide it
      const current = this.hoveredStar();
      if (current) {
        const dx = mouseCanvasX - current.x;
        const dy = mouseCanvasY - current.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        // Hide if cursor left hover area (greater than 40px)
        if (dist > 42) {
          this.hoveredStar.set(null);
          this.cardVisible.set(false);
        }
      }
    }
  }

  onCanvasMouseUp() {
    this.isDragging = false;
  }

  onCanvasMouseLeave() {
    this.isDragging = false;
    this.hoveredStar.set(null);
    this.cardVisible.set(false);
  }

  onCanvasWheel(event: WheelEvent) {
    event.preventDefault();
    const canvas = this.canvasRef.nativeElement;
    const rect = canvas.getBoundingClientRect();
    
    // Mouse coords relative to canvas
    const mouseX = event.clientX - rect.left;
    const mouseY = event.clientY - rect.top;

    // Target zoom value
    const zoomFactor = 1.1;
    let nextZoom = this.zoomScale;
    
    if (event.deltaY < 0) {
      nextZoom *= zoomFactor;
    } else {
      nextZoom /= zoomFactor;
    }

    // Constraint Zoom limits
    nextZoom = Math.min(Math.max(nextZoom, 0.45), 2.2);

    // Interpolate offset to zoom centered on mouse
    this.offsetX = mouseX - (mouseX - this.offsetX) * (nextZoom / this.zoomScale);
    this.offsetY = mouseY - (mouseY - this.offsetY) * (nextZoom / this.zoomScale);
    this.zoomScale = nextZoom;

    // Update coordinates of details popover
    if (this.hoveredStar()) {
      this.updateCardCoordinates(this.hoveredStar()!);
    }
  }

  private updateCardCoordinates(star: StudentStar) {
    const canvas = this.canvasRef.nativeElement;
    // Map canvas coordinates to viewport coordinates relative to parent element
    const rect = canvas.getBoundingClientRect();
    
    const viewX = (star.x * this.zoomScale) + this.offsetX;
    const viewY = (star.y * this.zoomScale) + this.offsetY;

    // Positioning: popover placed right beside the star
    this.cardX.set(viewX + 22);
    this.cardY.set(viewY - 80);
  }

  // Filter click handler
  setFilter(category: string) {
    this.selectedCategory.set(category);
    this.hoveredStar.set(null);
    this.cardVisible.set(false);
    
    // Zoom slightly in or out to reorganize visual grid
    const targetZoom = category === 'all' ? 1.0 : 1.15;
    const interval = setInterval(() => {
      this.zoomScale += (targetZoom - this.zoomScale) * 0.12;
      if (Math.abs(this.zoomScale - targetZoom) < 0.01) {
        this.zoomScale = targetZoom;
        clearInterval(interval);
      }
    }, 20);
  }

  // Reset constellation zoom & offset
  resetView() {
    this.zoomScale = 1.0;
    this.centerCamera();
    this.hoveredStar.set(null);
    this.cardVisible.set(false);
  }

  // --- Helper: Convert HEX to RGBA ---
  private hexToRgba(hex: string, alpha: number): string {
    let c: any;
    if (/^#([A-Fa-f0-9]{3}){1,2}$/.test(hex)) {
      c = hex.substring(1).split('');
      if (c.length === 3) {
        c = [c[0], c[0], c[1], c[1], c[2], c[2]];
      }
      c = '0x' + c.join('');
      return `rgba(${[(c >> 16) & 255, (c >> 8) & 255, c & 255].join(',')},${alpha})`;
    }
    return `rgba(255,255,255,${alpha})`;
  }
}
