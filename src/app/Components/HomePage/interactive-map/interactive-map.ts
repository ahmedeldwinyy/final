import { Component, ElementRef, ViewChild, AfterViewInit, OnDestroy, NgZone, inject } from '@angular/core';
import { CommonModule } from '@angular/common';

interface MapNode {
  id: string;
  label: string;
  labelAr: string;
  type: 'center' | 'main' | 'sub';
  x: number;
  y: number;
  vx: number;
  vy: number;
  fx: number;
  fy: number;
  radius: number;
  baseRadius: number;
  color: string;
  anchorX: number;
  anchorY: number;
  parent?: MapNode;
  isActive: boolean;
  isHovered: boolean;
  isDragging: boolean;
  description: string;
  descriptionAr: string;
  subfields?: string[];
  applications?: Array<{ title: string; desc: string }>;
}

interface MapLink {
  source: MapNode;
  target: MapNode;
  pulses: Array<{ progress: number; speed: number }>;
  type?: 'primary' | 'sub' | 'cross';
}

@Component({
  selector: 'app-interactive-map',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './interactive-map.html',
  styleUrls: ['./interactive-map.css'],
})
export class InteractiveMap implements AfterViewInit, OnDestroy {
  @ViewChild('mapSectionRef') sectionRef!: ElementRef<HTMLElement>;
  @ViewChild('mapCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('canvasContainerRef') containerRef!: ElementRef<HTMLElement>;

  private ngZone = inject(NgZone);
  private ctx: CanvasRenderingContext2D | null = null;
  private animationFrameId: number | null = null;
  private intersectionObserver: IntersectionObserver | null = null;
  private isCanvasVisible = true;

  nodes: MapNode[] = [];
  links: MapLink[] = [];
  selectedNode: MapNode | null = null;
  
  isFullscreen = false;
  isAutoCentering = true;
  zoomScale = 1.0;
  
  // Viewport metrics (in CSS pixels)
  viewportWidth = 0;
  viewportHeight = 0;
  isMobile = false;

  // Camera Panning offsets
  panOffset = { x: 0, y: 0 };
  private targetPanOffset = { x: 0, y: 0 };
  private isUserPanning = false;
  private lastMousePos = { x: 0, y: 0 };

  private hoverNode: MapNode | null = null;
  private rotationAngle = 0;
  private lastTime = Date.now();

  // Resize listener
  private resizeListener = () => this.resizeCanvas();
  private mouseMoveListener = (e: MouseEvent) => this.handleMouseMove(e);
  private mouseDownListener = (e: MouseEvent) => this.handleMouseDown(e);
  private mouseUpListener = (e: MouseEvent) => this.handleMouseUp(e);
  private touchMoveListener = (e: TouchEvent) => this.handleTouchMove(e);
  private touchStartListener = (e: TouchEvent) => this.handleTouchStart(e);
  private touchEndListener = () => this.handleTouchEnd();
  private wheelListener = (e: WheelEvent) => this.handleWheel(e);
  private fullscreenChangeListener = () => {
    const doc = document as any;
    this.isFullscreen = !!(
      document.fullscreenElement ||
      doc.webkitFullscreenElement ||
      doc.mozFullScreenElement ||
      doc.msFullscreenElement
    );
    this.resizeCanvas();
    this.isAutoCentering = true;
  };

  ngAfterViewInit() {
    this.ngZone.runOutsideAngular(() => {
      this.initSystem();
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

  private initSystem() {
    const canvas = this.canvasRef.nativeElement;
    this.ctx = canvas.getContext('2d');
    if (!this.ctx) return;

    this.resizeCanvas();
    this.generateGraph();
    this.addEventHandlers();
    
    // Set initial pan to center of canvas container (in CSS pixels)
    this.panOffset.x = this.viewportWidth * 0.35;
    this.panOffset.y = this.viewportHeight * 0.5;
    this.targetPanOffset.x = this.panOffset.x;
    this.targetPanOffset.y = this.panOffset.y;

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
            this.lastTime = Date.now(); // reset time delta to avoid jump explosion
            if (this.animationFrameId !== null) {
              cancelAnimationFrame(this.animationFrameId);
            }
            this.animate();
          }
        });
      }, { threshold: 0.05 });
      this.intersectionObserver.observe(this.sectionRef.nativeElement);
    } else {
      this.animate();
    }
  }

  private generateGraph() {
    this.nodes = [];
    this.links = [];

    const isMobile = this.isMobile;
    const centerX = 0; // relative to origin
    const centerY = 0;

    // 1. Create Core Center Node (The Brain Hub)
    const centerNode: MapNode = {
      id: 'ai',
      label: 'Artificial Intelligence',
      labelAr: 'الذكاء الاصطناعي',
      type: 'center',
      x: centerX,
      y: centerY,
      vx: 0,
      vy: 0,
      fx: 0,
      fy: 0,
      radius: isMobile ? 60 : 90,
      baseRadius: isMobile ? 60 : 90,
      color: '#ffffff',
      anchorX: centerX,
      anchorY: centerY,
      isActive: false,
      isHovered: false,
      isDragging: false,
      description: 'The overarching science of engineering intelligent machines, systems, and algorithms capable of reasoning, learning, and self-optimization.',
      descriptionAr: 'العلم الجامع لبناء أنظمة برمجية وذكية قادرة على التفكير، التعلم والتحليل ومحاكاة القدرات الذهنية البشرية لحل المشكلات المعقدة.',
      subfields: [
        'التعلم الآلي (Machine Learning)',
        'معالجة اللغات (NLP)',
        'الرؤية الحاسوبية (Computer Vision)',
        'الذكاء التوليدي (Generative AI)',
        'الروبوتات (Robotics)',
        'الأنظمة الخبيرة (Expert Systems)'
      ],
      applications: [
        { title: 'التحول الرقمي الشامل', desc: 'أتمتة الأعمال الإدارية والتعليمية للمؤسسات الكبرى.' },
        { title: 'أنظمة الدعم الذكي', desc: 'تقديم تحليلات وتوصيات تنبؤية فورية لصناع القرار.' }
      ]
    };
    this.nodes.push(centerNode);

    // 2. Asymmetrical Primary Fields Configuration (The Brain Lobes)
    const scale = isMobile ? 0.6 : 1.0;
    const primaryFields = [
      {
        id: 'ml',
        label: 'Machine Learning',
        labelAr: 'التعلم الآلي',
        color: '#4F8CFF', // blue
        anchorX: -260 * scale,
        anchorY: -160 * scale,
        description: 'Algorithms that enable computers to learn from patterns in historical datasets and improve performance automatically without explicit programming.',
        descriptionAr: 'فرع يركز على تطوير خوارزميات تمكن الأنظمة من التعرف على الأنماط واتخاذ القرارات بناءً على البيانات دون برمجة صريحة.',
        subfields: [
          'التعلم العميق (Deep Learning)',
          'التعلم الخاضع للإشراف (Supervised)',
          'التعلم غير الخاضع للإشراف (Unsupervised)',
          'التعلم التعزيزي (Reinforcement)'
        ],
        applications: [
          { title: 'التنبؤ بالبيانات المستقبلية', desc: 'تحليل الأنماط التاريخية لتوقع سير عمليات العمل.' },
          { title: 'أنظمة الكشف عن الاحتيال', desc: 'تحديد العمليات المالية المشبوهة وتأمين المعاملات بدقة.' }
        ]
      },
      {
        id: 'nlp',
        label: 'Natural Language Processing',
        labelAr: 'معالجة اللغة الطبيعية',
        color: '#10B981', // emerald
        anchorX: 250 * scale,
        anchorY: -200 * scale,
        description: 'Technological solutions allowing systems to parse, comprehend, translate, and synthesize human language text and conversational speech.',
        descriptionAr: 'تمكين الحواسيب من فهم وتفسير وتوليد اللغات البشرية (النصوص والكلام) بكفاءة عالية تسهل التواصل البشري التقني.',
        subfields: [
          'النماذج اللغوية الكبيرة (LLMs)',
          'تحليل المشاعر الآلي (Sentiment Analysis)',
          'الترجمة الآلية الفورية (Machine Translation)',
          'التعرف على الكلام (Speech Recognition)'
        ],
        applications: [
          { title: 'المساعدات الذكية وروبوتات الدردشة', desc: 'تطوير بوتات محادثة تفاعلية تفهم اللهجات واللغة الطبيعية.' },
          { title: 'التلخيص التلقائي للنصوص', desc: 'استخراج الأفكار الرئيسية من المستندات الطويلة والتقارير بلحظات.' }
        ]
      },
      {
        id: 'cv',
        label: 'Computer Vision',
        labelAr: 'الرؤية الحاسوبية',
        color: '#D6C2A1', // gold sandstone
        anchorX: -320 * scale,
        anchorY: 60 * scale,
        description: 'Systems capable of capturing, analyzing, segmenting, and interpreting complex visual data from digital frames, scans, or active video feeds.',
        descriptionAr: 'تمكين الآلات من التقاط وتحليل وتفسير البيانات البصرية من الصور الرقمية ومقاطع الفيديو ومحاكاة نظام الرؤية البشري.',
        subfields: [
          'تحديد وفحص الكائنات (Object Detection)',
          'تقسيم الصور الرقمية (Image Segmentation)',
          'التعرف على الوجوه (Face Recognition)',
          'مسح النصوص الذكي (OCR)'
        ],
        applications: [
          { title: 'السيارات ذاتية القيادة', desc: 'التعرف على إشارات المرور والمشاة والممرات لتوجيه المركبات بأمان.' },
          { title: 'التشخيص الطبي الرقمي', desc: 'تحليل صور الأشعة والرنين المغناطيسي لاكتشاف الأورام والأمراض مبكراً.' }
        ]
      },
      {
        id: 'genai',
        label: 'Generative AI',
        labelAr: 'الذكاء الاصطناعي التوليدي',
        color: '#A855F7', // purple
        anchorX: 300 * scale,
        anchorY: -30 * scale,
        description: 'Advanced deep learning models capable of synthesizing novel content, including artwork, text copies, program code, audio clips, and synthetic datasets.',
        descriptionAr: 'نماذج متطورة قادرة على ابتكار محتوى جديد كلياً يتشابه مع المحتوى البشري، مثل الصور، الكود، النصوص والفيديو.',
        subfields: [
          'نماذج الانتشار (Diffusion Models)',
          'النماذج اللغوية التوليدية (Transformers)',
          'الشبكات التنافسية التوليدية (GANs)',
          'التصميم الإبداعي الآلي (Neural Rendering)'
        ],
        applications: [
          { title: 'المساعد البرمجي المساعد (Co-pilot)', desc: 'توليد الأكواد البرمجية وتصحيحها واقتراح الحلول للمطورين.' },
          { title: 'توليد البيانات الاصطناعية', desc: 'إنشاء بيانات تجريبية آمنة لتدريب النماذج دون انتهاك الخصوصية.' }
        ]
      },
      {
        id: 'robotics',
        label: 'Robotics & Control',
        labelAr: 'الروبوتات وأنظمة التحكم',
        color: '#06B6D4', // cyan
        anchorX: -190 * scale,
        anchorY: 260 * scale,
        description: 'Design and engineering of physical actuators integrated with neural networks to navigate, sense, and manipulate physical surroundings.',
        descriptionAr: 'دمج برمجيات الذكاء الاصطناعي مع الأجهزة والمحركات الميكانيكية لتمكين الروبوتات من التفاعل والحركة في العالم المادي.',
        subfields: [
          'الملاحة وتخطيط المسار (Pathfinding)',
          'دمج البيانات الحسية (Sensor Fusion)',
          'الحركية والتحكم الديناميكي (Kinematics)',
          'التفاعل المباشر بين البشر والآلة (HRI)'
        ],
        applications: [
          { title: 'المصانع والمستودعات الذكية', desc: 'أذرع روبوتية ذكية تفرز وتجمع وتشحن البضائع بشكل مؤتمت بالكامل.' },
          { title: 'طائرات بدون طيار للمسح والإنقاذ', desc: 'طائرات مسيرة تستكشف المناطق المتضررة وترسم خرائط حية للإنقاذ.' }
        ]
      },
      {
        id: 'decision',
        label: 'Decision & Expert Systems',
        labelAr: 'أنظمة المعرفة واتخاذ القرار',
        color: '#F43F5E', // rose
        anchorX: 180 * scale,
        anchorY: 250 * scale,
        description: 'Logic engines utilizing structured rule systems, deduction chains, and knowledge graphs to solve highly specialized challenges similar to a human expert.',
        descriptionAr: 'أنظمة تستند إلى قواعد منطقية منظمة ومحركات استدلال لمحاكاة تفكير الخبراء وتقديم توصيات وحلول للمسائل المعقدة.',
        subfields: [
          'الأنظمة الخبيرة (Expert Systems)',
          'خرائط المعرفة المترابطة (Knowledge Graphs)',
          'أنظمة التوصية المخصصة (Recommendations)',
          'المنطق الضبابي والتحليل (Fuzzy Logic)'
        ],
        applications: [
          { title: 'دعم القرار الطبي للتشخيص', desc: 'مساعدة الأطباء في تحديد بروتوكولات العلاج المناسبة للمرضى.' },
          { title: 'أنظمة التوصية الاستثمارية', desc: 'تحليل المخاطر واقتراح محافظ مالية مخصصة ومحسنة للمستثمرين.' }
        ]
      }
    ];

    // 3. Populate primary nodes with fixed anchors
    primaryFields.forEach((field) => {
      const mainNode: MapNode = {
        id: field.id,
        label: field.label,
        labelAr: field.labelAr,
        type: 'main',
        x: field.anchorX,
        y: field.anchorY,
        vx: 0,
        vy: 0,
        fx: 0,
        fy: 0,
        radius: isMobile ? 22 : 32,
        baseRadius: isMobile ? 22 : 32,
        color: field.color,
        anchorX: field.anchorX,
        anchorY: field.anchorY,
        isActive: false,
        isHovered: false,
        isDragging: false,
        description: field.description,
        descriptionAr: field.descriptionAr,
        subfields: field.subfields,
        applications: field.applications
      };

      this.nodes.push(mainNode);

      // Link center to this primary node (with type: 'primary')
      this.links.push({
        source: centerNode,
        target: mainNode,
        type: 'primary',
        pulses: [
          { progress: Math.random(), speed: 0.12 + Math.random() * 0.08 },
          { progress: Math.random(), speed: 0.08 + Math.random() * 0.06 }
        ]
      });

      // 4. Create child subfield nodes in a neat radial fanning constellation
      const baseAngle = Math.atan2(field.anchorY, field.anchorX);
      const fanSpread = Math.PI * 0.45; // Spread angle (~80 degrees)
      const N = field.subfields.length;
      const fanStart = baseAngle - fanSpread / 2;
      const fanEnd = baseAngle + fanSpread / 2;
      const subDist = (isMobile ? 100 : 160) * scale;

      field.subfields.forEach((subLabel, sIdx) => {
        // Distribute angles symmetrically facing away from the center core
        const subAngle = N > 1 ? fanStart + sIdx * (fanEnd - fanStart) / (N - 1) : baseAngle;
        const offsetX = subDist * Math.cos(subAngle);
        const offsetY = subDist * Math.sin(subAngle);
        
        const sx = field.anchorX + offsetX;
        const sy = field.anchorY + offsetY;
        
        const subNode: MapNode = {
          id: `${field.id}_sub_${sIdx}`,
          label: subLabel.match(/\((.+)\)/)?.[1] || subLabel,
          labelAr: subLabel.replace(/\s*\(.+\)/, ''),
          type: 'sub',
          x: sx,
          y: sy,
          vx: 0,
          vy: 0,
          fx: 0,
          fy: 0,
          radius: isMobile ? 8 : 11,
          baseRadius: isMobile ? 8 : 11,
          color: field.color,
          anchorX: offsetX, // Store relative offset
          anchorY: offsetY,
          parent: mainNode,
          isActive: false,
          isHovered: false,
          isDragging: false,
          description: `A core technical subfield of ${field.label} specialized in developing models for ${subLabel}.`,
          descriptionAr: `تخصص تقني فرعي وثيق الصلة بـ ${field.labelAr}، يهدف إلى دراسة وتطوير نماذج متخصصة في ${subLabel.replace(/\s*\(.+\)/, '')}.`,
          subfields: [subLabel],
          applications: [
            { title: 'تحسين الكفاءة التشغيلية', desc: 'تطبيق نماذج فرعية لحل مسائل محددة في بيئات العمل.' },
            { title: 'التحليل المعمق', desc: 'استخلاص علاقات دقيقة من هياكل البيانات المعقدة.' }
          ]
        };

        this.nodes.push(subNode);

        // Link primary node to subfield node (with type: 'sub')
        this.links.push({
          source: mainNode,
          target: subNode,
          type: 'sub',
          pulses: [
            { progress: Math.random(), speed: 0.16 + Math.random() * 0.08 }
          ]
        });
      });
    });

    // 5. Intelligent Cross-Domain Links (Semantic Knowledge Graph)
    const crossConnections = [
      { sId: 'ml', tId: 'cv' },
      { sId: 'ml', tId: 'genai' },
      { sId: 'nlp', tId: 'genai' },
      { sId: 'robotics', tId: 'cv' },
      { sId: 'decision', tId: 'genai' }
    ];

    crossConnections.forEach(conn => {
      const sNode = this.nodes.find(n => n.id === conn.sId);
      const tNode = this.nodes.find(n => n.id === conn.tId);
      if (sNode && tNode) {
        this.links.push({
          source: sNode,
          target: tNode,
          type: 'cross',
          pulses: [
            { progress: Math.random(), speed: 0.04 + Math.random() * 0.04 }
          ]
        });
      }
    });
  }

  private animate() {
    if (!this.isCanvasVisible) return;
    const canvas = this.canvasRef.nativeElement;
    const ctx = this.ctx;
    if (!ctx) return;

    const now = Date.now();
    let dt = (now - this.lastTime) * 0.001;
    this.lastTime = now;
    if (dt > 0.1) dt = 0.1; // cap

    this.rotationAngle += 0.005;

    // Apply physics and draw
    this.applyPhysicsSimulation(dt);
    this.updateCameraPan();
    this.drawCanvas(ctx, canvas);

    this.animationFrameId = requestAnimationFrame(() => this.animate());
  }

  private applyPhysicsSimulation(dt: number) {
    const time = Date.now() * 0.0008; // slow rate for ultra-smooth breathing float
    const scale = this.isMobile ? 0.6 : 1.0;

    this.nodes.forEach(node => {
      // 1. Radius interactive pulsing and size interpolation
      let targetRadius = node.baseRadius;
      if (node.type === 'center') {
        // Center node gentle pulsing aura
        targetRadius = node.baseRadius + Math.sin(time * 2.5) * 3 * scale;
      } else if (node.type === 'main') {
        if (node.isActive || node.isHovered) {
          targetRadius = node.baseRadius + 6 * scale;
        }
      } else if (node.type === 'sub') {
        if (node.isActive || node.isHovered) {
          targetRadius = node.baseRadius + 4 * scale;
        }
      }
      node.radius += (targetRadius - node.radius) * 0.16;

      // 2. Position updates
      if (node.type === 'center') {
        // Center node is static at (0, 0)
        node.x += (0 - node.x) * 0.1;
        node.y += (0 - node.y) * 0.1;
        return;
      }

      if (node.type === 'main') {
        // Slow multi-frequency organic breathing float around its fixed anchor position
        const breatheX = Math.sin(time * 0.85 + node.anchorX * 0.01) * 8 + Math.cos(time * 1.6 + node.anchorY * 0.02) * 3;
        const breatheY = Math.cos(time * 0.75 + node.anchorY * 0.01) * 8 + Math.sin(time * 1.5 + node.anchorX * 0.02) * 3;

        const targetX = node.anchorX + breatheX;
        const targetY = node.anchorY + breatheY;

        // Smoothly ease position to the target coordinates
        node.x += (targetX - node.x) * 0.06;
        node.y += (targetY - node.y) * 0.06;
      }

      if (node.type === 'sub' && node.parent) {
        // Multi-frequency micro-breathing for child nodes relative to parent's float
        const subBreatheX = Math.sin(time * 1.8 + node.anchorX * 0.025) * 4 + Math.cos(time * 2.8 + node.anchorY * 0.04) * 1.5;
        const subBreatheY = Math.cos(time * 1.6 + node.anchorY * 0.025) * 4 + Math.sin(time * 2.5 + node.anchorX * 0.04) * 1.5;

        const targetX = node.parent.x + node.anchorX + subBreatheX;
        const targetY = node.parent.y + node.anchorY + subBreatheY;

        // Smoothly ease to target position relative to parent
        node.x += (targetX - node.x) * 0.08;
        node.y += (targetY - node.y) * 0.08;
      }
    });
  }

  private updateCameraPan() {
    if (this.isUserPanning) return;

    if (this.isAutoCentering) {
      const isMobile = this.isMobile;
      const focusNode = this.nodes[0];
      if (!focusNode) return;

      let focusCenterX = this.viewportWidth * 0.5;
      if (!isMobile && this.selectedNode) {
        focusCenterX = (this.viewportWidth - 440) * 0.5;
      }
      const focusCenterY = this.viewportHeight * 0.5;

      this.targetPanOffset.x = focusCenterX - focusNode.x;
      this.targetPanOffset.y = focusCenterY - focusNode.y;

      const dx = this.targetPanOffset.x - this.panOffset.x;
      const dy = this.targetPanOffset.y - this.panOffset.y;
      if (Math.sqrt(dx * dx + dy * dy) < 0.5) {
        this.isAutoCentering = false;
      }
    }

    const speed = 0.08;
    this.panOffset.x += (this.targetPanOffset.x - this.panOffset.x) * speed;
    this.panOffset.y += (this.targetPanOffset.y - this.panOffset.y) * speed;
  }

  private drawCanvas(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) {
    ctx.clearRect(0, 0, this.viewportWidth, this.viewportHeight);
    const scale = this.isMobile ? 0.6 : 1.0;

    ctx.save();
    ctx.translate(this.panOffset.x, this.panOffset.y);
    ctx.scale(this.zoomScale, this.zoomScale);

    // Identify active parent sector to apply cognitive highlighting filter
    const activeParent = this.selectedNode
      ? (this.selectedNode.type === 'sub' ? this.selectedNode.parent : (this.selectedNode.type === 'main' ? this.selectedNode : null))
      : (this.hoverNode ? (this.hoverNode.type === 'sub' ? this.hoverNode.parent : (this.hoverNode.type === 'main' ? this.hoverNode : null)) : null);
    
    const isAnyParentActive = activeParent !== null && activeParent !== undefined;

    // Helper to compute quadratic bezier control point dynamically
    const getControlPoint = (link: MapLink, x1: number, y1: number, x2: number, y2: number) => {
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const nx = -dy / dist;
      const ny = dx / dist;

      if (link.type === 'cross') {
        const distToOrigin = Math.sqrt(mx * mx + my * my) || 1;
        const ox = mx / distToOrigin;
        const oy = my / distToOrigin;
        const curvature = 75 * scale;
        return { cx: mx + ox * curvature, cy: my + oy * curvature };
      } else if (link.type === 'sub') {
        const parentAngle = Math.atan2(link.source.y, link.source.x);
        const subAngle = Math.atan2(dy, dx);
        const curveSign = subAngle > parentAngle ? 1 : -1;
        const curvature = 16 * scale * curveSign;
        return { cx: mx + nx * curvature, cy: my + ny * curvature };
      } else {
        const angle = Math.atan2(dy, dx);
        const curveSign = Math.sin(angle * 2) >= 0 ? 1 : -1;
        const curvature = 36 * scale * curveSign;
        return { cx: mx + nx * curvature, cy: my + ny * curvature };
      }
    };

    // Helper to interpolate quadratic bezier path
    const getQuadraticBezierXY = (t: number, x1: number, y1: number, cx: number, cy: number, x2: number, y2: number) => {
      const oneMinusT = 1 - t;
      const px = oneMinusT * oneMinusT * x1 + 2 * oneMinusT * cx * t + t * t * x2;
      const py = oneMinusT * oneMinusT * y1 + 2 * oneMinusT * cy * t + t * t * y2;
      return { x: px, y: py };
    };

    // 1. Draw Organic Bezier Connections
    this.links.forEach(link => {
      if (link.target.radius <= 0.1) return;

      const x1 = link.source.x;
      const y1 = link.source.y;
      const x2 = link.target.x;
      const y2 = link.target.y;

      const isSubLink = link.type === 'sub';
      const isCrossLink = link.type === 'cross';
      
      // Determine if this connection line is in the active highlighted pathway
      let isLinkHighlighted = false;
      if (isAnyParentActive) {
        if (isSubLink) {
          isLinkHighlighted = link.source === activeParent;
        } else if (isCrossLink) {
          isLinkHighlighted = link.source === activeParent || link.target === activeParent;
        } else {
          isLinkHighlighted = link.target === activeParent;
        }
      } else {
        isLinkHighlighted = link.source.isActive || link.target.isActive || link.source.isHovered || link.target.isHovered;
      }

      // Compute ambient transparency base values
      let baseOpacity = 0.35;
      if (isAnyParentActive) {
        baseOpacity = isLinkHighlighted
          ? (isSubLink ? 0.6 : (isCrossLink ? 0.45 : 0.8))
          : (isSubLink ? 0.05 : (isCrossLink ? 0.03 : 0.1));
      } else {
        baseOpacity = isSubLink ? 0.22 : (isCrossLink ? 0.15 : 0.38);
      }

      // Get bezier control point
      const { cx, cy } = getControlPoint(link, x1, y1, x2, y2);

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(cx, cy, x2, y2);

      if (isCrossLink) {
        // Cross-domain links are dotted/dashed
        ctx.strokeStyle = isLinkHighlighted ? `${link.target.color}88` : `rgba(255, 255, 255, ${baseOpacity})`;
        ctx.lineWidth = isLinkHighlighted ? 1.0 : 0.8;
        ctx.setLineDash([2, 5]);
      } else {
        ctx.strokeStyle = isLinkHighlighted
          ? `${link.target.color}cc`
          : (isSubLink ? `${link.target.color}${Math.round(baseOpacity * 255).toString(16).padStart(2, '0')}` : `rgba(255, 255, 255, ${baseOpacity})`);
        ctx.lineWidth = isLinkHighlighted ? (isSubLink ? 1.4 : 1.8) : (isSubLink ? 0.9 : 1.2);
        ctx.setLineDash([]);
      }
      ctx.stroke();
      ctx.setLineDash([]); // Reset

      // 2. Draw Synapstic Pulses traveling along Bezier Curves
      link.pulses.forEach(p => {
        const speedMultiplier = isLinkHighlighted ? 1.4 : 0.6;
        p.progress += p.speed * 0.007 * speedMultiplier;
        if (p.progress >= 1.0) p.progress = 0;

        // Draw comet tail with 3 trailing points
        const segments = [
          { t: p.progress, opacity: 1.0, size: isLinkHighlighted ? 2.8 : 1.8 },
          { t: Math.max(0, p.progress - 0.015), opacity: 0.6, size: isLinkHighlighted ? 2.0 : 1.3 },
          { t: Math.max(0, p.progress - 0.03), opacity: 0.3, size: isLinkHighlighted ? 1.3 : 0.9 }
        ];

        let pulseOpacity = isAnyParentActive ? (isLinkHighlighted ? 0.95 : 0.08) : 0.6;
        if (isCrossLink) pulseOpacity *= 0.7;

        segments.forEach(seg => {
          if (seg.t <= 0 || seg.t >= 1) return;
          const pos = getQuadraticBezierXY(seg.t, x1, y1, cx, cy, x2, y2);

          ctx.beginPath();
          ctx.arc(pos.x, pos.y, seg.size * scale, 0, Math.PI * 2);
          
          ctx.fillStyle = isSubLink || isCrossLink
            ? `${link.target.color}${Math.round(seg.opacity * pulseOpacity * 255).toString(16).padStart(2, '0')}`
            : `rgba(255, 255, 255, ${seg.opacity * pulseOpacity})`;

          if (isLinkHighlighted && seg.opacity === 1.0) {
            ctx.shadowBlur = 8;
            ctx.shadowColor = link.target.color;
          }
          ctx.fill();
          ctx.shadowBlur = 0;
        });
      });
    });

    // 3. Draw Nodes (behind labels)
    this.nodes.forEach(node => {
      if (node.radius <= 0.1) return;

      const isNodeSelected = this.selectedNode === node || node.isActive;
      const isNodeActive = isNodeSelected || node.isHovered;

      // Determine node highlight scaling
      let isNodeHighlighted = false;
      if (isAnyParentActive) {
        if (node.type === 'center') {
          isNodeHighlighted = true;
        } else if (node.type === 'main') {
          isNodeHighlighted = node === activeParent;
        } else {
          isNodeHighlighted = node.parent === activeParent;
        }
      } else {
        isNodeHighlighted = node.isActive || node.isHovered || node.type === 'center';
      }

      let nodeOpacity = 1.0;
      if (isAnyParentActive) {
        nodeOpacity = isNodeHighlighted ? 1.0 : 0.25;
      } else {
        nodeOpacity = 0.75;
      }

      ctx.save();
      ctx.translate(node.x, node.y);

      // A. Center Node: Futuristic HUD Hub
      if (node.type === 'center') {
        ctx.save();
        
        // Dynamic time-based pulsing energy ring
        const t = Date.now();
        const pulseProgress = (t % 2500) / 2500;
        const pulseRadius = node.radius + pulseProgress * 55 * scale;
        const pulseOpacity = (1 - pulseProgress) * 0.4 * nodeOpacity;

        ctx.beginPath();
        ctx.arc(0, 0, Math.max(0.1, pulseRadius), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(79, 140, 255, ${pulseOpacity})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Dual rotating dashed rings
        ctx.save();
        ctx.rotate(this.rotationAngle * 0.5);
        ctx.beginPath();
        ctx.arc(0, 0, node.radius + 15 * scale, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 255, 255, ${nodeOpacity * 0.2})`;
        ctx.lineWidth = 1.0;
        ctx.setLineDash([5, 8]);
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.rotate(-this.rotationAngle * 0.3);
        ctx.beginPath();
        ctx.arc(0, 0, node.radius + 28 * scale, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(168, 85, 247, ${nodeOpacity * 0.25})`;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([8, 12]);
        ctx.stroke();
        ctx.restore();

        // Glowing radial backdrop
        const grad = ctx.createRadialGradient(0, 0, 5, 0, 0, node.radius);
        grad.addColorStop(0, 'rgba(10, 15, 30, 0.95)');
        grad.addColorStop(0.75, 'rgba(5, 8, 16, 0.85)');
        grad.addColorStop(1, 'rgba(79, 140, 255, 0.08)');
        ctx.beginPath();
        ctx.arc(0, 0, node.radius, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();

        // Category indicator notches
        ctx.save();
        ctx.strokeStyle = `rgba(255, 255, 255, ${nodeOpacity * 0.38})`;
        ctx.lineWidth = 1.5;
        for (let a = 0; a < 6; a++) {
          ctx.rotate(Math.PI / 3);
          ctx.beginPath();
          ctx.moveTo(node.radius - 8 * scale, 0);
          ctx.lineTo(node.radius, 0);
          ctx.stroke();
        }
        ctx.restore();

        // Central brain holographic core
        ctx.beginPath();
        ctx.arc(0, 0, 28 * scale, 0, Math.PI * 2);
        ctx.fillStyle = isNodeActive ? 'rgba(79, 140, 255, 0.25)' : 'rgba(79, 140, 255, 0.1)';
        ctx.strokeStyle = '#4F8CFF';
        ctx.lineWidth = 1.5;
        ctx.shadowBlur = 12;
        ctx.shadowColor = '#4F8CFF';
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Stylized Vector Brain Core Silhouette (replaces the simple + crosshair)
        ctx.save();
        ctx.strokeStyle = `rgba(255, 255, 255, ${nodeOpacity * 0.8})`;
        ctx.lineWidth = 1.25;
        
        // Left Hemisphere
        ctx.beginPath();
        ctx.moveTo(-2 * scale, -13 * scale);
        ctx.bezierCurveTo(-9 * scale, -13 * scale, -14 * scale, -8 * scale, -14 * scale, 0);
        ctx.bezierCurveTo(-14 * scale, 8 * scale, -9 * scale, 13 * scale, -2 * scale, 13 * scale);
        ctx.bezierCurveTo(-5 * scale, 6 * scale, -5 * scale, -6 * scale, -2 * scale, -13 * scale);
        ctx.stroke();

        // Right Hemisphere
        ctx.beginPath();
        ctx.moveTo(2 * scale, -13 * scale);
        ctx.bezierCurveTo(9 * scale, -13 * scale, 14 * scale, -8 * scale, 14 * scale, 0);
        ctx.bezierCurveTo(14 * scale, 8 * scale, 9 * scale, 13 * scale, 2 * scale, 13 * scale);
        ctx.bezierCurveTo(5 * scale, 6 * scale, 5 * scale, -6 * scale, 2 * scale, -13 * scale);
        ctx.stroke();

        // Synaptic dot highlights inside hemispheres
        ctx.beginPath();
        ctx.arc(-5 * scale, -4 * scale, 1.0 * scale, 0, Math.PI * 2);
        ctx.arc(-7 * scale, 3 * scale, 1.0 * scale, 0, Math.PI * 2);
        ctx.arc(5 * scale, -4 * scale, 1.0 * scale, 0, Math.PI * 2);
        ctx.arc(7 * scale, 3 * scale, 1.0 * scale, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${nodeOpacity * 0.9})`;
        ctx.fill();

        ctx.restore();

        ctx.restore();
      } else {
        // B. Primary and Subfield Nodes: Glowing tech circles
        if (isNodeActive && node.type !== 'sub') {
          ctx.save();
          ctx.rotate(this.rotationAngle * -1);
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(0.1, node.radius + 8 * scale), 0, Math.PI * 2);
          ctx.strokeStyle = `${node.color}${Math.round(nodeOpacity * 80).toString(16).padStart(2, '0')}`;
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 4]);
          ctx.stroke();
          ctx.restore();
        }

        // Ambient radial glow
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(0.1, node.radius + 4 * scale), 0, Math.PI * 2);
        ctx.fillStyle = isNodeActive 
          ? `${node.color}${Math.round(nodeOpacity * 38).toString(16).padStart(2, '0')}` 
          : `${node.color}${Math.round(nodeOpacity * 12).toString(16).padStart(2, '0')}`;
        ctx.fill();

        // Node outline ring
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(0.1, node.radius), 0, Math.PI * 2);
        ctx.strokeStyle = isNodeSelected 
          ? `rgba(255, 255, 255, ${nodeOpacity})` 
          : (node.isHovered ? node.color : `${node.color}${Math.round(nodeOpacity * 128).toString(16).padStart(2, '0')}`);
        ctx.lineWidth = isNodeSelected ? 2.5 : (node.isHovered ? 1.8 : 1.2);
        
        ctx.shadowBlur = isNodeActive ? 8 : 0;
        ctx.shadowColor = node.color;
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Frosted core inner fill
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(0.1, node.radius - 1.2), 0, Math.PI * 2);
        ctx.fillStyle = isNodeSelected
          ? `${node.color}${Math.round(nodeOpacity * 45).toString(16).padStart(2, '0')}`
          : (node.isHovered ? `rgba(15, 23, 42, ${nodeOpacity * 0.85})` : `rgba(6, 8, 16, ${nodeOpacity * 0.95})`);
        ctx.fill();

        // Center icon or dot
        if (node.type === 'main') {
          ctx.save();
          ctx.strokeStyle = isNodeActive ? `rgba(255, 255, 255, ${nodeOpacity * 0.95})` : `${node.color}${Math.round(nodeOpacity * 180).toString(16).padStart(2, '0')}`;
          ctx.lineWidth = 1.25;

          if (node.id === 'ml') {
            // Machine Learning: 3 node mesh network
            ctx.beginPath();
            ctx.moveTo(-6 * scale, 5 * scale);
            ctx.lineTo(0 * scale, -6 * scale);
            ctx.lineTo(6 * scale, 5 * scale);
            ctx.closePath();
            ctx.stroke();
            // Vertices dots
            ctx.beginPath();
            ctx.arc(-6 * scale, 5 * scale, 1.8 * scale, 0, Math.PI * 2);
            ctx.arc(0 * scale, -6 * scale, 1.8 * scale, 0, Math.PI * 2);
            ctx.arc(6 * scale, 5 * scale, 1.8 * scale, 0, Math.PI * 2);
            ctx.fillStyle = isNodeActive ? '#ffffff' : node.color;
            ctx.fill();
          } else if (node.id === 'nlp') {
            // NLP: Chat bubble
            ctx.beginPath();
            ctx.moveTo(-6 * scale, -4 * scale);
            ctx.lineTo(6 * scale, -4 * scale);
            ctx.quadraticCurveTo(8 * scale, -4 * scale, 8 * scale, -1 * scale);
            ctx.lineTo(8 * scale, 3 * scale);
            ctx.quadraticCurveTo(8 * scale, 5 * scale, 5 * scale, 5 * scale);
            ctx.lineTo(-2 * scale, 5 * scale);
            ctx.lineTo(-7 * scale, 9 * scale);
            ctx.lineTo(-7 * scale, 5 * scale);
            ctx.quadraticCurveTo(-8 * scale, 5 * scale, -8 * scale, 3 * scale);
            ctx.lineTo(-8 * scale, -1 * scale);
            ctx.quadraticCurveTo(-8 * scale, -4 * scale, -6 * scale, -4 * scale);
            ctx.stroke();
          } else if (node.id === 'cv') {
            // Computer Vision: Eye shape
            ctx.beginPath();
            ctx.moveTo(-8.5 * scale, 0);
            ctx.quadraticCurveTo(0, -6.5 * scale, 8.5 * scale, 0);
            ctx.quadraticCurveTo(0, 6.5 * scale, -8.5 * scale, 0);
            ctx.stroke();
            // Pupil
            ctx.beginPath();
            ctx.arc(0, 0, 2.5 * scale, 0, Math.PI * 2);
            ctx.fillStyle = isNodeActive ? '#ffffff' : node.color;
            ctx.fill();
          } else if (node.id === 'genai') {
            // Generative AI: Sparkle shape
            ctx.beginPath();
            ctx.moveTo(0, -8 * scale);
            ctx.quadraticCurveTo(0, 0, 8 * scale, 0);
            ctx.quadraticCurveTo(0, 0, 0, 8 * scale);
            ctx.quadraticCurveTo(0, 0, -8 * scale, 0);
            ctx.quadraticCurveTo(0, 0, 0, -8 * scale);
            ctx.stroke();
            // Inner dot
            ctx.beginPath();
            ctx.arc(0, 0, 1.5 * scale, 0, Math.PI * 2);
            ctx.fillStyle = isNodeActive ? '#ffffff' : node.color;
            ctx.fill();
          } else if (node.id === 'robotics') {
            // Robotics: Robot head actuator
            ctx.beginPath();
            ctx.rect(-5.5 * scale, -4.5 * scale, 11 * scale, 9 * scale);
            ctx.stroke();
            // Antenna
            ctx.beginPath();
            ctx.moveTo(0, -4.5 * scale);
            ctx.lineTo(0, -7.5 * scale);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(0, -7.5 * scale, 1.4 * scale, 0, Math.PI * 2);
            ctx.fillStyle = isNodeActive ? '#ffffff' : node.color;
            ctx.fill();
            // Eyes
            ctx.beginPath();
            ctx.arc(-2.2 * scale, -1 * scale, 1.0 * scale, 0, Math.PI * 2);
            ctx.arc(2.2 * scale, -1 * scale, 1.0 * scale, 0, Math.PI * 2);
            ctx.fillStyle = isNodeActive ? '#ffffff' : node.color;
            ctx.fill();
          } else if (node.id === 'decision') {
            // Decision & Expert Systems: Decision Tree
            ctx.beginPath();
            // Connect lines
            ctx.moveTo(0, -3 * scale);
            ctx.lineTo(-4.2 * scale, 2.8 * scale);
            ctx.moveTo(0, -3 * scale);
            ctx.lineTo(4.2 * scale, 2.8 * scale);
            ctx.stroke();
            // Circles
            ctx.beginPath();
            ctx.arc(0, -4.5 * scale, 1.8 * scale, 0, Math.PI * 2);
            ctx.arc(-4.5 * scale, 4.2 * scale, 1.8 * scale, 0, Math.PI * 2);
            ctx.arc(4.5 * scale, 4.2 * scale, 1.8 * scale, 0, Math.PI * 2);
            ctx.fillStyle = isNodeActive ? '#ffffff' : node.color;
            ctx.fill();
          }

          ctx.restore();
        } else {
          // Subfield nodes: simple center dot
          ctx.beginPath();
          ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = isNodeActive ? `rgba(255, 255, 255, ${nodeOpacity})` : `${node.color}${Math.round(nodeOpacity * 255).toString(16).padStart(2, '0')}`;
          ctx.fill();
        }
      }

      ctx.restore();
    });

    // 4. Draw Labels on Top (Pushing outwards relative to parent quadrant)
    this.nodes.forEach(node => {
      if (node.radius <= 0.1) return;

      const isNodeSelected = this.selectedNode === node;
      const isNodeActive = isNodeSelected || node.isHovered;

      let isNodeHighlighted = false;
      if (isAnyParentActive) {
        if (node.type === 'center') {
          isNodeHighlighted = true;
        } else if (node.type === 'main') {
          isNodeHighlighted = node === activeParent;
        } else {
          isNodeHighlighted = node.parent === activeParent;
        }
      } else {
        isNodeHighlighted = node.isActive || node.isHovered || node.type === 'center';
      }

      let nodeOpacity = 1.0;
      if (isAnyParentActive) {
        nodeOpacity = isNodeHighlighted ? 1.0 : 0.25;
      } else {
        nodeOpacity = 0.75;
      }

      ctx.save();
      ctx.translate(node.x, node.y);

      let fontStyle = '';
      let labelColor = '';
      let align: CanvasTextAlign = 'center';
      let baseline: CanvasTextBaseline = 'middle';
      let lx = 0;
      let ly = 0;
      let drawSubEnglish = false;

      if (node.type === 'center') {
        fontStyle = 'bold 15px "Tajawal", "Inter", sans-serif';
        labelColor = `rgba(255, 255, 255, ${nodeOpacity})`;
        align = 'center';
        baseline = 'top';
        lx = 0;
        ly = node.radius + 15 * scale;
        drawSubEnglish = true;
      } else if (node.type === 'main') {
        fontStyle = 'bold 13px "Tajawal", "Inter", sans-serif';
        labelColor = isNodeActive ? `rgba(255, 255, 255, ${nodeOpacity})` : `rgba(226, 232, 240, ${nodeOpacity})`;
        align = 'center';
        baseline = 'top';
        lx = 0;
        ly = node.radius + 11 * scale;
        drawSubEnglish = true;
      } else if (node.type === 'sub' && node.parent) {
        // Subfield nodes: align text dynamically based on fanning direction vector to avoid overlap
        fontStyle = 'normal 10.5px "Tajawal", "Inter", sans-serif';
        labelColor = isNodeActive ? `rgba(255, 255, 255, ${nodeOpacity})` : `rgba(148, 163, 184, ${nodeOpacity})`;
        
        const dx = node.x - node.parent.x;
        const dy = node.y - node.parent.y;
        
        if (Math.abs(dx) > 15) {
          align = dx < 0 ? 'right' : 'left';
        } else {
          align = 'center';
        }
        
        if (Math.abs(dy) > 15) {
          baseline = dy < 0 ? 'bottom' : 'top';
        } else {
          baseline = 'middle';
        }

        lx = align === 'right' ? -node.radius - 8 * scale : (align === 'left' ? node.radius + 8 * scale : 0);
        ly = baseline === 'bottom' ? -node.radius - 8 * scale : (baseline === 'top' ? node.radius + 8 * scale : 0);
        drawSubEnglish = false;
      }

      ctx.font = fontStyle;
      ctx.textAlign = align;
      ctx.textBaseline = baseline;

      // Drop shadow for legibility
      ctx.strokeStyle = `rgba(0, 0, 0, ${nodeOpacity * 0.95})`;
      ctx.lineWidth = 4.0;
      
      // Arabic Label
      ctx.strokeText(node.labelAr, lx, ly);
      ctx.fillStyle = labelColor;
      ctx.fillText(node.labelAr, lx, ly);

      // English Sub-Label for center and main nodes
      if (drawSubEnglish) {
        ctx.font = node.type === 'center'
          ? 'normal 11px "Inter", sans-serif'
          : 'normal 10px "Inter", sans-serif';
        ctx.strokeText(node.label, lx, ly + 16 * scale);
        ctx.fillStyle = isNodeActive ? node.color : `rgba(148, 163, 184, ${nodeOpacity})`;
        ctx.fillText(node.label, lx, ly + 16 * scale);
      }

      ctx.restore();
    });

    ctx.restore();
  }

  // --- Interaction Event Handlers ---

  selectNode(node: MapNode) {
    this.nodes.forEach(n => n.isActive = false);
    this.selectedNode = node;
    node.isActive = true;
    this.isAutoCentering = true; // Slide focus back to graph center/selected region
  }

  closeDetails() {
    if (this.selectedNode) {
      this.selectedNode.isActive = false;
    }
    this.selectedNode = null;
    this.isAutoCentering = true;
  }

  recenterMap() {
    this.isAutoCentering = true;
    this.zoomScale = 1.0;
  }

  zoomIn() {
    let newScale = this.zoomScale + 0.15;
    newScale = Math.min(2.5, newScale);
    this.zoomToCenter(newScale);
  }

  zoomOut() {
    let newScale = this.zoomScale - 0.15;
    newScale = Math.max(0.4, newScale);
    this.zoomToCenter(newScale);
  }

  private zoomToCenter(newScale: number) {
    const focusCenterX = this.viewportWidth * 0.5;
    const focusCenterY = this.viewportHeight * 0.5;
    
    const dx = focusCenterX - this.panOffset.x;
    const dy = focusCenterY - this.panOffset.y;
    this.panOffset.x = focusCenterX - dx * (newScale / this.zoomScale);
    this.panOffset.y = focusCenterY - dy * (newScale / this.zoomScale);
    
    this.targetPanOffset.x = this.panOffset.x;
    this.targetPanOffset.y = this.panOffset.y;
    this.zoomScale = newScale;
  }

  private handleWheel(e: WheelEvent) {
    e.preventDefault();
    const zoomFactor = 1.05;
    let newScale = this.zoomScale;
    
    if (e.deltaY < 0) {
      newScale *= zoomFactor;
    } else {
      newScale /= zoomFactor;
    }
    
    newScale = Math.max(0.4, Math.min(2.5, newScale));
    
    const container = this.containerRef.nativeElement;
    const rect = container.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    const dx = mouseX - this.panOffset.x;
    const dy = mouseY - this.panOffset.y;
    this.panOffset.x = mouseX - dx * (newScale / this.zoomScale);
    this.panOffset.y = mouseY - dy * (newScale / this.zoomScale);
    this.targetPanOffset.x = this.panOffset.x;
    this.targetPanOffset.y = this.panOffset.y;
    
    this.zoomScale = newScale;
  }

  toggleFullscreen() {
    const elem = this.sectionRef.nativeElement;
    const doc = document as any;
    
    if (!this.isFullscreen) {
      if (elem.requestFullscreen) {
        elem.requestFullscreen();
      } else if ((elem as any).webkitRequestFullscreen) { /* Safari */
        (elem as any).webkitRequestFullscreen();
      } else if ((elem as any).mozRequestFullScreen) { /* Firefox */
        (elem as any).mozRequestFullScreen();
      } else if ((elem as any).msRequestFullscreen) { /* IE11 */
        (elem as any).msRequestFullscreen();
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      } else if (doc.webkitExitFullscreen) {
        doc.webkitExitFullscreen();
      } else if (doc.mozCancelFullScreen) {
        doc.mozCancelFullScreen();
      } else if (doc.msExitFullscreen) {
        doc.msExitFullscreen();
      }
    }
  }

  private handleMouseDown(e: MouseEvent) {
    const worldPos = this.screenToWorldPos(e.clientX, e.clientY);
    const clicked = this.findNodeAt(worldPos.x, worldPos.y);

    if (clicked) {
      // Click node to select it, do NOT drag (prevents physics coordinate errors)
      this.selectNode(clicked);
    } else {
      this.isUserPanning = true;
      this.isAutoCentering = false; // Disable auto-centering when user is dragging background
      this.lastMousePos.x = e.clientX;
      this.lastMousePos.y = e.clientY;
    }
  }

  private handleMouseMove(e: MouseEvent) {
    const worldPos = this.screenToWorldPos(e.clientX, e.clientY);

    if (this.isUserPanning) {
      const dx = e.clientX - this.lastMousePos.x;
      const dy = e.clientY - this.lastMousePos.y;
      this.panOffset.x += dx;
      this.panOffset.y += dy;
      this.lastMousePos.x = e.clientX;
      this.lastMousePos.y = e.clientY;
      return;
    }

    const hovered = this.findNodeAt(worldPos.x, worldPos.y);
    if (this.hoverNode !== hovered) {
      if (this.hoverNode) this.hoverNode.isHovered = false;
      this.hoverNode = hovered;
      if (hovered) hovered.isHovered = true;
    }
  }

  private handleMouseUp(e: MouseEvent) {
    if (this.isUserPanning) {
      this.isUserPanning = false;
      this.targetPanOffset.x = this.panOffset.x;
      this.targetPanOffset.y = this.panOffset.y;
    }
  }

  // --- Touch Support ---

  private handleTouchStart(e: TouchEvent) {
    if (e.touches.length === 0) return;
    const touch = e.touches[0];
    const worldPos = this.screenToWorldPos(touch.clientX, touch.clientY);
    const clicked = this.findNodeAt(worldPos.x, worldPos.y);

    if (clicked) {
      // Tap node to select it, do NOT drag
      this.selectNode(clicked);
      e.preventDefault();
    } else {
      this.isUserPanning = true;
      this.isAutoCentering = false; // Disable auto-centering when user is dragging background
      this.lastMousePos.x = touch.clientX;
      this.lastMousePos.y = touch.clientY;
      e.preventDefault(); // Prevent default mobile browser scrolling to stabilize dragging
    }
  }

  private handleTouchMove(e: TouchEvent) {
    if (e.touches.length === 0) return;
    const touch = e.touches[0];

    if (this.isUserPanning) {
      const dx = touch.clientX - this.lastMousePos.x;
      const dy = touch.clientY - this.lastMousePos.y;
      this.panOffset.x += dx;
      this.panOffset.y += dy;
      this.lastMousePos.x = touch.clientX;
      this.lastMousePos.y = touch.clientY;
      e.preventDefault();
    }
  }

  private handleTouchEnd() {
    if (this.isUserPanning) {
      this.isUserPanning = false;
      this.targetPanOffset.x = this.panOffset.x;
      this.targetPanOffset.y = this.panOffset.y;
    }
  }

  private screenToWorldPos(clientX: number, clientY: number): { x: number; y: number } {
    const container = this.containerRef.nativeElement;
    const rect = container.getBoundingClientRect();
    const screenX = clientX - rect.left;
    const screenY = clientY - rect.top;
    return {
      x: (screenX - this.panOffset.x) / this.zoomScale,
      y: (screenY - this.panOffset.y) / this.zoomScale
    };
  }

  private findNodeAt(worldX: number, worldY: number): MapNode | null {
    for (let i = this.nodes.length - 1; i >= 0; i--) {
      const node = this.nodes[i];
      if (node.radius <= 0.1) continue;

      const dx = worldX - node.x;
      const dy = worldY - node.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      const tolerance = node.type === 'sub' ? 12 : 5;
      if (dist <= node.radius + tolerance) {
        return node;
      }
    }
    return null;
  }

  private resizeCanvas() {
    const canvas = this.canvasRef.nativeElement;
    const container = this.containerRef.nativeElement;
    
    this.viewportWidth = container.clientWidth || window.innerWidth;
    this.viewportHeight = container.clientHeight || 600;
    this.isMobile = this.viewportWidth < 768;

    const dpr = (typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1;
    canvas.width = this.viewportWidth * dpr;
    canvas.height = this.viewportHeight * dpr;
    
    if (this.ctx) {
      this.ctx.scale(dpr, dpr);
    }

    canvas.style.width = `${this.viewportWidth}px`;
    canvas.style.height = `${this.viewportHeight}px`;
  }

  private addEventHandlers() {
    window.addEventListener('resize', this.resizeListener);
    const container = this.containerRef.nativeElement;

    container.addEventListener('mousemove', this.mouseMoveListener);
    container.addEventListener('mousedown', this.mouseDownListener);
    window.addEventListener('mouseup', this.mouseUpListener);
    container.addEventListener('wheel', this.wheelListener, { passive: false });

    container.addEventListener('touchstart', this.touchStartListener, { passive: false });
    container.addEventListener('touchmove', this.touchMoveListener, { passive: false });
    window.addEventListener('touchend', this.touchEndListener);
    window.addEventListener('touchcancel', this.touchEndListener);

    document.addEventListener('fullscreenchange', this.fullscreenChangeListener);
    document.addEventListener('webkitfullscreenchange', this.fullscreenChangeListener);
    document.addEventListener('mozfullscreenchange', this.fullscreenChangeListener);
    document.addEventListener('MSFullscreenChange', this.fullscreenChangeListener);
  }

  private removeEventHandlers() {
    window.removeEventListener('resize', this.resizeListener);
    window.removeEventListener('mouseup', this.mouseUpListener);
    window.removeEventListener('touchend', this.touchEndListener);
    window.removeEventListener('touchcancel', this.touchEndListener);

    document.removeEventListener('fullscreenchange', this.fullscreenChangeListener);
    document.removeEventListener('webkitfullscreenchange', this.fullscreenChangeListener);
    document.removeEventListener('mozfullscreenchange', this.fullscreenChangeListener);
    document.removeEventListener('MSFullscreenChange', this.fullscreenChangeListener);

    if (this.containerRef) {
      const container = this.containerRef.nativeElement;
      container.removeEventListener('mousemove', this.mouseMoveListener);
      container.removeEventListener('mousedown', this.mouseDownListener);
      container.removeEventListener('wheel', this.wheelListener);
      container.removeEventListener('touchstart', this.touchStartListener);
      container.removeEventListener('touchmove', this.touchMoveListener);
    }
  }
}
