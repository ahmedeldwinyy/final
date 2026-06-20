import {
  Component,
  OnInit,
  ElementRef,
  ViewChild,
  AfterViewInit,
  OnDestroy,
  inject,
  signal,
  computed,
  ChangeDetectorRef,
  HostListener,
  Output,
  EventEmitter
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MsgBox } from '../../../Pages/chatbot/msg-box/msg-box';
import { Chat } from '../../../Services/chat';
import { TextTyping } from '../../../Services/text-typing';
import { ChatResponse } from '../../../Models/chat-response';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  size: number;
  color: string;
  angle: number;
  speed: number;
  distance: number;
}

@Component({
  selector: 'app-ai-companion-orb',
  standalone: true,
  imports: [CommonModule, FormsModule, MsgBox],
  templateUrl: './ai-companion-orb.html',
  styleUrls: ['./ai-companion-orb.css']
})
export class AICompanionOrb implements OnInit, AfterViewInit, OnDestroy {
  // Services
  private readonly chatServices = inject(Chat);
  private readonly textTyping = inject(TextTyping);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly elementRef = inject(ElementRef);

  // Component States
  state = signal<'orb' | 'chat'>('orb');
  showHint = signal(false);
  currentHint = signal('أهلاً بيك! أنا رفيقك الذكي في الكلية.');
  
  // Magnetic pull transform
  orbTransform = signal('translate3d(0, 0, 0)');

  // Chat States
  msgContent = '';
  chatStarted = false;
  chatReady = signal<boolean>(true);
  chatHistory: { isUser: boolean; msg: string; isLoading?: boolean }[] = [];
  
  suggestions = [
    'مناهج الكلية بتدرس إيه؟',
    'إيه هي شروط القبول بالكلية؟',
    'أقسام وتخصصات الكلية المتاحة',
    'مشاريع الطلاب المتميزة بالكلية'
  ];

  hintsList = [
    'عايز تتفرج على مشاريع الذكاء الاصطناعي؟ 🚀',
    'شوف الطلاب بتوعنا عملوا إيه تحت! ✨',
    'اسألني عن أي حاجة تخص القبول والتخصصات 🤖',
    'جرب تلعب شوية بالذكاء الاصطناعي في ساحة التجربة!'
  ];

  @ViewChild('helloMsg') helloMsgElement!: ElementRef<HTMLElement>;
  @ViewChild('chatHolder') chatHolderRef!: ElementRef<HTMLElement>;
  @ViewChild('orbCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;

  // Animation & Interactive states
  private animationFrameId?: number;
  private canvasCtx: CanvasRenderingContext2D | null = null;
  private particles: Particle[] = [];
  private mouseX = 0;
  private mouseY = 0;
  private isNearMouse = false;
  private hintIntervalId?: any;
  private idleTimeoutId?: any;
  private lastActivityTime = Date.now();
  private welcomeHintActive = false;
  private welcomeHintTimerId?: any;
  private welcomeDismissTimerId?: any;

  ngOnInit() {
    this.chatServices.getChatReadiness().subscribe({
      next: (res) => {
        if (res && res.chat_ready !== undefined) {
          this.chatReady.set(res.chat_ready);
        }
      },
      error: (err) => {
        console.error('AICompanionOrb: Failed to check chat readiness', err);
      }
    });
  }

  ngAfterViewInit() {
    this.initCanvas();
    this.scheduleWelcomeHint();
    this.cdr.detectChanges();
  }

  private scheduleWelcomeHint() {
    this.welcomeHintTimerId = setTimeout(() => {
      if (this.state() === 'orb' && !this.showHint()) {
        this.currentHint.set('أهلاً، أنا مساعدك الأكاديمي، تقدر تسألني عن الكلية! 🤖');
        this.showHint.set(true);
        this.welcomeHintActive = true;

        this.welcomeDismissTimerId = setTimeout(() => {
          this.endWelcomeSequence();
        }, 5000);
      } else {
        this.startInactivityTracker();
      }
    }, 3000);
  }

  private endWelcomeSequence() {
    clearTimeout(this.welcomeDismissTimerId);
    if (this.welcomeHintActive) {
      this.showHint.set(false);
      this.welcomeHintActive = false;
    }
    this.startInactivityTracker();
  }

  ngOnDestroy() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
    this.clearTimers();
    clearTimeout(this.welcomeHintTimerId);
    clearTimeout(this.welcomeDismissTimerId);
  }

  // --- Particle & Canvas Logic ---
  private initCanvas() {
    if (!this.canvasRef) return;
    const canvas = this.canvasRef.nativeElement;
    canvas.width = 140;
    canvas.height = 140;
    this.canvasCtx = canvas.getContext('2d');
    
    this.createParticles();
    this.animateParticles();
  }

  private createParticles() {
    this.particles = [];
    const colors = ['#7FA6C9', '#6E7EBB', '#C5A059', '#496A8A'];
    for (let i = 0; i < 40; i++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = 35 + Math.random() * 25;
      this.particles.push({
        x: 70 + Math.cos(angle) * distance,
        y: 70 + Math.sin(angle) * distance,
        vx: 0,
        vy: 0,
        alpha: 0.2 + Math.random() * 0.6,
        size: 1 + Math.random() * 2.2,
        color: colors[Math.floor(Math.random() * colors.length)],
        angle: angle,
        speed: 0.02 + Math.random() * 0.03,
        distance: distance
      });
    }
  }

  private animateParticles() {
    if (this.state() !== 'orb' || !this.canvasCtx || !this.canvasRef) {
      this.animationFrameId = requestAnimationFrame(() => this.animateParticles());
      return;
    }

    const canvas = this.canvasRef.nativeElement;
    const ctx = this.canvasCtx;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    this.particles.forEach(p => {
      // Swirling Orbit Movement around orb core
      p.angle += p.speed;
      p.distance += Math.sin(p.angle * 2) * 0.15; // Slow wavy breathing path
      
      let targetX = centerX + Math.cos(p.angle) * p.distance;
      let targetY = centerY + Math.sin(p.angle) * p.distance;

      // Magnetic Attraction to Cursor in Canvas Space
      if (this.isNearMouse) {
        // Convert screen mouse to canvas coordinates (approximate inside relative orb element)
        const orbRect = canvas.getBoundingClientRect();
        const localMouseX = this.mouseX - orbRect.left;
        const localMouseY = this.mouseY - orbRect.top;

        const dx = localMouseX - p.x;
        const dy = localMouseY - p.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 100) {
          const force = (100 - dist) / 100 * 0.18;
          targetX += (localMouseX - targetX) * force;
          targetY += (localMouseY - targetY) * force;
        }
      }

      // Smooth interpolation to target position
      p.x += (targetX - p.x) * 0.1;
      p.y += (targetY - p.y) * 0.1;

      // Render glowing particle
      ctx.save();
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.alpha * (this.isNearMouse ? 1.0 : 0.7);
      ctx.shadowBlur = 4;
      ctx.shadowColor = p.color;
      ctx.fill();
      ctx.restore();
    });

    this.animationFrameId = requestAnimationFrame(() => this.animateParticles());
  }

  private burstParticles() {
    if (!this.canvasCtx || !this.canvasRef) return;
    this.particles.forEach(p => {
      p.distance += 45; // Explode outward
      p.alpha = 1.0;
    });
    setTimeout(() => this.createParticles(), 400);
  }

  // --- Interaction & Inactivity System ---
  @HostListener('document:mousemove', ['$event'])
  onMouseMove(event: MouseEvent) {
    this.mouseX = event.clientX;
    this.mouseY = event.clientY;
    this.resetActivity();

    if (this.state() === 'chat') {
      this.isNearMouse = false;
      this.orbTransform.set('translate3d(0, 0, 0)');
      return;
    }

    if (typeof document === 'undefined') return;
    
    // Magnetic pull check on the Orb container
    const orbWrapper = this.elementRef.nativeElement.querySelector('.orb-morph-container');
    if (!orbWrapper) return;

    const rect = orbWrapper.getBoundingClientRect();
    const orbX = rect.left + rect.width / 2;
    const orbY = rect.top + rect.height / 2;
    const dx = event.clientX - orbX;
    const dy = event.clientY - orbY;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < 220) {
      this.isNearMouse = true;
      const pullFactor = 0.15; // Magnetic pull intensity
      const x = dx * pullFactor;
      const y = dy * pullFactor;
      this.orbTransform.set(`translate3d(${x}px, ${y}px, 0) scale(1.08)`);
    } else {
      this.isNearMouse = false;
      this.orbTransform.set('translate3d(0, 0, 0)');
    }
  }

  @HostListener('document:scroll')
  onScroll() {
    this.handleUserActivity();
  }

  @HostListener('document:keydown')
  onKeydown() {
    this.handleUserActivity();
  }

  private handleUserActivity() {
    if (this.welcomeHintActive) {
      // Keep welcome hint visible for the full 5 seconds (do not dismiss on scroll/activity)
      return;
    }
    
    // Hide standard rotated hints on scroll/key activity
    if (this.showHint() && this.state() === 'orb') {
      this.showHint.set(false);
    }
    this.resetActivity();
  }

  private resetActivity() {
    this.lastActivityTime = Date.now();
    
    // Restart timers
    clearTimeout(this.idleTimeoutId);
    this.idleTimeoutId = setTimeout(() => this.triggerEngagementHints(), 12000);
  }

  private startInactivityTracker() {
    this.resetActivity();
  }

  private triggerEngagementHints() {
    if (this.state() !== 'orb') return;
    this.welcomeHintActive = false;
    
    let hintIdx = 0;
    this.currentHint.set(this.hintsList[hintIdx]);
    this.showHint.set(true);

    clearInterval(this.hintIntervalId);
    this.hintIntervalId = setInterval(() => {
      if (this.state() !== 'orb') {
        this.clearTimers();
        return;
      }
      hintIdx = (hintIdx + 1) % this.hintsList.length;
      this.currentHint.set(this.hintsList[hintIdx]);
      this.showHint.set(true);
    }, 8000);
  }

  private clearTimers() {
    clearTimeout(this.idleTimeoutId);
    clearInterval(this.hintIntervalId);
  }

  // --- Morph & Transition Navigation ---
  onContainerClick(event: MouseEvent) {
    if (this.state() === 'orb') {
      event.stopPropagation();
      this.burstParticles();
      
      // Morph state transition
      setTimeout(() => {
        this.state.set('chat');
        this.showHint.set(false);
        this.clearTimers();
        this.cdr.detectChanges();
        
        // Typing welcome effect
        setTimeout(() => this.initWelcomeMessage(), 150);
      }, 150);
    }
  }

  closeChat(event: MouseEvent) {
    event.stopPropagation();
    this.state.set('orb');
    this.chatStarted = false;
    this.chatHistory = [];
    this.msgContent = '';
    
    // Restart inactivity track
    this.startInactivityTracker();
    this.cdr.detectChanges();
    
    // Re-init particle canvas after state change
    setTimeout(() => this.initCanvas(), 300);
  }

  // --- Chatbot Functionality ---
  private initWelcomeMessage() {
    if (!this.chatReady()) return;
    const welcomeText = "أهلاً بيك، أنا مساعدك الأكاديمي الذكي. أقدر أساعدك بإيه النهاردة؟";
    if (this.helloMsgElement) {
      this.textTyping.textTyping(welcomeText, this.helloMsgElement.nativeElement);
    }
    this.scrollToBottom();
  }

  submitAnswer(msg: string, event?: Event) {
    if (event) {
      event.stopPropagation();
    }
    if (!msg.trim()) return;
    this.updateChat({ isUser: true, msg });
    this.sendMsg(msg);
    this.msgContent = '';
    this.updateChat({ isUser: false, msg, isLoading: true });
  }

  clickSuggestion(suggestion: string, event: MouseEvent) {
    event.stopPropagation();
    this.submitAnswer(suggestion);
  }

  private sendMsg(msg: string) {
    this.chatServices.sendMsg(msg).subscribe({
      next: (data: ChatResponse) => {
        this.chatHistory[this.chatHistory.length - 1] = { 
          isUser: false, 
          msg: data.answer, 
          isLoading: false 
        };
        this.cdr.detectChanges();
        setTimeout(() => this.scrollToBottom(), 50);
      },
      error: (err) => {
        this.chatHistory[this.chatHistory.length - 1] = {
          isUser: false,
          msg: "عذراً، حدث خطأ أثناء الاتصال بالخادم. يرجى المحاولة مرة أخرى.",
          isLoading: false
        };
        this.cdr.detectChanges();
        setTimeout(() => this.scrollToBottom(), 50);
        console.error(err);
      }
    });
  }

  private updateChat(chat: { isUser: boolean; msg: string; isLoading?: boolean }) {
    this.chatHistory = [...this.chatHistory, chat];
    if (this.chatHistory.length > 0) {
      this.chatStarted = true;
    }
    this.cdr.detectChanges();
    setTimeout(() => this.scrollToBottom(), 50);
  }

  private scrollToBottom() {
    if (this.chatHolderRef) {
      const el = this.chatHolderRef.nativeElement;
      el.scrollTop = el.scrollHeight;
    }
  }
}
