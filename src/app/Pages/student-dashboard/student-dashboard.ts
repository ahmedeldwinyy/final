import { Component, OnInit, OnDestroy, HostListener, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';

// ============================================================================
// 1. ENTERPRISE DATA MODELS & INTERFACES
// ============================================================================

export interface SystemAlert {
  id: string;
  type: 'info' | 'warning' | 'error' | 'success';
  message: string;
  createdAt: Date;
}

export interface CourseDocument {
  id: string;
  title: string;
  type: 'pdf' | 'docx' | 'pptx' | 'video';
  size: string;
  uploadDate: Date;
  downloadUrl: string;
}

export interface ExamOption {
  id: string;
  text: string;
  isCorrect?: boolean;
}

export interface ExamQuestion {
  id: string;
  text: string;
  marks: number;
  options: ExamOption[];
  selectedOptionId?: string | null;
  iloCategory?: string; // إضافة لتصنيف الأسئلة حسب مخرجات التعلم
}

export interface StudentExam {
  id: string;
  title: string;
  durationMinutes: number;
  totalMarks: number;
  studentScore?: number;
  deadline: Date;
  status: 'Available' | 'Completed' | 'Missed';
  questions: ExamQuestion[];
  startedAt?: Date | null;
  submittedAt?: Date | null;
}

export interface StudentCourse {
  id: string;
  code: string;
  name: string;
  doctorName: string;
  progress: number;
  hasActiveExam: boolean;
  term: 'current' | 'previous';
  approvedDocs: CourseDocument[];
  activeExams: StudentExam[];
  predictedGrade?: string; // إضافة لتقدير الطالب المتوقع
}

export interface StudentProfile {
  name: string;
  id: string;
  gpa: number;
  completedHours: number;
  academicLevel: string;
  studyStreak: number; // إضافة عداد المذاكرة المتواصلة
  badges: string[];    // إضافة الأوسمة المكتسبة
}

// ============================================================================
// 2. MAIN COMPONENT DEFINITION
// ============================================================================

@Component({
  selector: 'app-student-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './student-dashboard.html',
  styleUrl: './student-dashboard.css'
})
// تم تعديل اسم الكلاس هنا ليتطابق مع الـ app.routes.ts
export class StudentDashboardComponent implements OnInit, OnDestroy {

  // --- Profile & Header State ---
  studentName: string = 'أحمد محمد علي';
  studentID: string = '202610504';
  gpa: number = 3.84;
  completedHours: number = 105;
  academicLevel: string = 'المستوى الرابع - كلية الذكاء الاصطناعي'; // تحديث مخصص لك يا أحمد
  studyStreak: number = 14; // عدد الأيام المتواصلة
  studentBadges: string[] = ['محارب الجودة', 'خبير الذكاء الاصطناعي', 'دقيق الملاحظة'];

  // --- Dashboard & Filtering State ---
  myCourses: StudentCourse[] = [];
  displayedCourses: StudentCourse[] = [];
  searchQuery: string = '';
  selectedTerm: string = 'all'; // 'all', 'current', 'previous'
  systemAlerts: SystemAlert[] = [];

  // --- Course Detail State ---
  selectedCourse: StudentCourse | null = null;
  courseActiveTab: 'materials' | 'exams' = 'materials';

  // --- Active Exam (Lockdown Mode) State ---
  activeExam: StudentExam | null = null;
  isExamStarted: boolean = false;
  examTimer: any;
  remainingSeconds: number = 0;
  formattedTime: string = '00:00';

  // --- Anti-Cheat Engine State ---
  cheatAttempts: number = 0;
  maxCheatAttempts: number = 3;
  showCheatWarningOverlay: boolean = false;
  isSubmitting: boolean = false;

  // --- Exam Answers & Progress State ---
  studentAnswers: { [questionId: string]: string } = {};
  answeredQuestionsCount: number = 0;

  // --- Analytics & ILO Data ---
  iloRadarData: any[] = []; // بيانات الرادار لمخرجات التعلم

  constructor(@Inject(PLATFORM_ID) private platformId: Object) {}

  // ============================================================================
  // 3. LIFECYCLE HOOKS & INITIALIZATION
  // ============================================================================

  ngOnInit(): void {
    this.initializeMockDatabase();
    this.filterCourses();
    this.checkMissedExams();
    this.triggerAlert('مرحباً بك في نظام الجودة الأكاديمية. تأكد من مراجعة التقييمات المتاحة.', 'info');
    this.generateILORadarData(); // توليد بيانات التحليل الأكاديمي

    // Recovery mechanism: Check if there was an ongoing exam before accidental refresh
    this.recoverExamState();
  }

  ngOnDestroy(): void {
    if (this.examTimer) {
      clearInterval(this.examTimer);
    }
  }

  // ============================================================================
  // 4. MOCK DATA GENERATOR (ENTERPRISE SCALE)
  // ============================================================================

  private initializeMockDatabase(): void {
    this.myCourses = [
      {
        id: this.generateUUID(),
        code: 'CS401',
        name: 'عمارة الحاسب المتقدمة (Advanced Computer Architecture)',
        doctorName: 'أ.د. أحمد محمود',
        progress: 85,
        hasActiveExam: true,
        term: 'current',
        predictedGrade: 'A',
        approvedDocs: [
          { id: this.generateUUID(), title: 'توصيف المقرر المعتمد 2026', type: 'pdf', size: '1.2 MB', uploadDate: new Date('2026-02-01'), downloadUrl: '#' },
          { id: this.generateUUID(), title: 'المحاضرة 1: Introduction to Pipelining', type: 'pdf', size: '4.5 MB', uploadDate: new Date('2026-02-15'), downloadUrl: '#' },
          { id: this.generateUUID(), title: 'شيت التدريبات الأول - Cache Memory', type: 'docx', size: '0.8 MB', uploadDate: new Date('2026-02-20'), downloadUrl: '#' }
        ],
        activeExams: [
          {
            id: 'EXAM-CS401-MID',
            title: 'امتحان منتصف الفصل الدراسي (Midterm)',
            durationMinutes: 60,
            totalMarks: 20,
            status: 'Available',
            deadline: new Date(new Date().getTime() + 86400000),
            questions: this.generateMockQuestions(10)
          }
        ]
      },
      {
        id: this.generateUUID(),
        code: 'AI402',
        name: 'تنقيب البيانات وتحليل البيانات الضخمة (Data Mining)',
        doctorName: 'د. سارة مصطفى',
        progress: 60,
        hasActiveExam: false,
        term: 'current',
        predictedGrade: 'B+',
        approvedDocs: [
          { id: this.generateUUID(), title: 'Data Preprocessing Slides', type: 'pdf', size: '5.1 MB', uploadDate: new Date('2026-02-10'), downloadUrl: '#' },
          { id: this.generateUUID(), title: 'Association Rules (Apriori)', type: 'pdf', size: '3.2 MB', uploadDate: new Date('2026-02-25'), downloadUrl: '#' }
        ],
        activeExams: [
          {
            id: 'EXAM-AI402-Q1',
            title: 'Quiz 1: Data Preprocessing',
            durationMinutes: 15,
            totalMarks: 5,
            studentScore: 4.5,
            status: 'Completed',
            deadline: new Date('2026-02-28'),
            questions: []
          }
        ]
      },
      {
        id: this.generateUUID(),
        code: 'IS403',
        name: 'نظم دعم اتخاذ القرار (Decision Support Systems)',
        doctorName: 'د. طارق حسن',
        progress: 100,
        hasActiveExam: false,
        term: 'previous',
        predictedGrade: 'A+',
        approvedDocs: [
          { id: this.generateUUID(), title: 'Course Material Full Archive', type: 'pdf', size: '15.6 MB', uploadDate: new Date('2025-10-01'), downloadUrl: '#' }
        ],
        activeExams: [
          {
            id: 'EXAM-IS403-FINAL',
            title: 'الامتحان النهائي (Final Exam)',
            durationMinutes: 120,
            totalMarks: 60,
            studentScore: 55,
            status: 'Completed',
            deadline: new Date('2026-01-15'),
            questions: []
          }
        ]
      },
      {
        id: this.generateUUID(),
        code: 'SE410',
        name: 'هندسة واختبار البرمجيات (Software Testing)',
        doctorName: 'د. ياسمين كمال',
        progress: 30,
        hasActiveExam: true,
        term: 'current',
        predictedGrade: 'C',
        approvedDocs: [
          { id: this.generateUUID(), title: 'Unit Testing Guidelines', type: 'docx', size: '2.1 MB', uploadDate: new Date('2026-03-01'), downloadUrl: '#' }
        ],
        activeExams: [
          {
            id: 'EXAM-SE410-LAB',
            title: 'تقييم العملي: بناء حالات الاختبار',
            durationMinutes: 45,
            totalMarks: 10,
            status: 'Available',
            deadline: new Date(new Date().getTime() + 43200000),
            questions: this.generateMockQuestions(5)
          },
          {
            id: 'EXAM-SE410-OLD',
            title: 'Quiz 1 (Expired)',
            durationMinutes: 10,
            totalMarks: 5,
            status: 'Missed',
            deadline: new Date(new Date().getTime() - 86400000),
            questions: []
          }
        ]
      }
    ];
  }

  private generateMockQuestions(count: number): ExamQuestion[] {
    const questions: ExamQuestion[] = [];
    const categories = ['Technical', 'Analytical', 'Practical'];
    for (let i = 1; i <= count; i++) {
      questions.push({
        id: `Q-${this.generateUUID()}`,
        text: `هذا نص افتراضي للسؤال رقم ${i}. يعتمد هذا السؤال على قياس مخرجات التعلم الخاصة بالفهم والتحليل، يرجى اختيار الإجابة الأصح مما يلي:`,
        marks: 2,
        iloCategory: categories[Math.floor(Math.random() * categories.length)],
        options: [
          { id: `OPT-A-${this.generateUUID()}`, text: `الخيار الأول الافتراضي للسؤال ${i}` },
          { id: `OPT-B-${this.generateUUID()}`, text: `الخيار الثاني (المموه) للسؤال ${i}` },
          { id: `OPT-C-${this.generateUUID()}`, text: `الخيار الثالث الإضافي للتعقيد` },
          { id: `OPT-D-${this.generateUUID()}`, text: `لا شيء مما سبق ذكره صحيح` }
        ]
      });
    }
    return questions;
  }

  private generateUUID(): string {
    return Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
  }

  private generateILORadarData(): void {
    // توليد بيانات الرادار لمحاكاة مستوى الطالب في المخرجات
    this.iloRadarData = [
      { axis: "Technical Skills", value: 88 },
      { axis: "Analytical Thinking", value: 95 },
      { axis: "Theoretical Knowledge", value: 70 },
      { axis: "Practical Application", value: 85 }
    ];
  }

  // ============================================================================
  // 5. GLOBAL ALERTS & NOTIFICATIONS
  // ============================================================================

  triggerAlert(message: string, type: 'info' | 'warning' | 'error' | 'success'): void {
    const newAlert: SystemAlert = {
      id: this.generateUUID(),
      type: type,
      message: message,
      createdAt: new Date()
    };
    this.systemAlerts.push(newAlert);

    if (type !== 'error') {
      setTimeout(() => this.removeAlert(newAlert.id), 5000);
    }
  }

  removeAlert(id: string): void {
    this.systemAlerts = this.systemAlerts.filter(alert => alert.id !== id);
  }

  // ============================================================================
  // 6. DASHBOARD LOGIC (FILTERING & NAVIGATION)
  // ============================================================================

  filterCourses(): void {
    let filtered = this.myCourses;

    if (this.selectedTerm !== 'all') {
      filtered = filtered.filter(c => c.term === this.selectedTerm);
    }

    if (this.searchQuery.trim() !== '') {
      const query = this.searchQuery.toLowerCase().trim();
      filtered = filtered.filter(c =>
        c.name.toLowerCase().includes(query) ||
        c.code.toLowerCase().includes(query) ||
        c.doctorName.toLowerCase().includes(query)
      );
    }

    this.displayedCourses = filtered;
  }

  selectCourse(course: StudentCourse): void {
    this.selectedCourse = course;
    this.courseActiveTab = 'materials';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  backToDashboard(): void {
    this.selectedCourse = null;
    this.courseActiveTab = 'materials';
    this.filterCourses();
  }

  getAvailableExamsCount(): number {
    if (!this.selectedCourse) return 0;
    return this.selectedCourse.activeExams.filter(e => e.status === 'Available').length;
  }

  checkMissedExams(): void {
    const now = new Date();
    this.myCourses.forEach(course => {
      course.activeExams.forEach(exam => {
        if (exam.status === 'Available' && new Date(exam.deadline) < now) {
          exam.status = 'Missed';
        }
      });
    });
  }

  translateExamStatus(status: string): string {
    switch(status) {
      case 'Available': return 'متاح الآن';
      case 'Completed': return 'تم التسليم';
      case 'Missed': return 'فائت';
      default: return status;
    }
  }

  downloadDoc(doc: CourseDocument): void {
    this.triggerAlert(`جاري تجهيز وتشفير الملف: ${doc.title} للتحميل...`, 'info');
    setTimeout(() => {
      console.log(`[Download Service] File downloaded: ${doc.id}`);
    }, 1500);
  }

  viewExamResult(exam: StudentExam): void {
    alert(`تقرير أداء الامتحان: ${exam.title}\nدرجتك النهائية: ${exam.studentScore} من ${exam.totalMarks}\nالتفاصيل الكاملة غير متاحة حتى اعتماد النتيجة من الكنترول.`);
  }

  // ============================================================================
  // 7. EXAM ENGINE (LOCKDOWN, TIMER, AUTO-SAVE)
  // ============================================================================

  startExam(exam: StudentExam): void {
    const confirmMsg = `تعليمات هامة قبل بدء الامتحان:\n\n1. مده الامتحان ${exam.durationMinutes} دقيقة.\n2. سيتم تسجيل أي محاولة لفتح نوافذ أخرى كمحاولة غش.\n3. يبدأ العداد فور الضغط على 'موافق'.\n\nهل أنت مستعد لبدء "${exam.title}"؟`;

    if (confirm(confirmMsg)) {
      this.activeExam = exam;
      this.isExamStarted = true;
      this.remainingSeconds = exam.durationMinutes * 60;
      this.cheatAttempts = 0;
      this.answeredQuestionsCount = 0;
      this.studentAnswers = {};
      this.showCheatWarningOverlay = false;

      this.requestFullScreen();
      this.startTimer();
      this.disableBrowserShortcuts();

      this.saveExamStateLocally();

      this.triggerAlert('تم بدء الامتحان وبدء تسجيل الجلسة أمنياً.', 'success');
    }
  }

  startTimer(): void {
    if (this.examTimer) clearInterval(this.examTimer);

    this.examTimer = setInterval(() => {
      if (this.remainingSeconds > 0) {
        this.remainingSeconds--;
        this.updateFormattedTime();

        if (this.remainingSeconds % 30 === 0) {
          this.saveExamStateLocally();
        }

        if (this.remainingSeconds === 300) {
          this.triggerAlert('تنبيه: متبقي 5 دقائق فقط على نهاية الامتحان!', 'warning');
        }

      } else {
        clearInterval(this.examTimer);
        this.triggerAlert('انتهى الوقت المخصص للامتحان. جاري التسليم التلقائي...', 'error');
        this.processExamSubmission(true);
      }
    }, 1000);
  }

  updateFormattedTime(): void {
    const h = Math.floor(this.remainingSeconds / 3600);
    const m = Math.floor((this.remainingSeconds % 3600) / 60);
    const s = this.remainingSeconds % 60;

    if (h > 0) {
      this.formattedTime = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    } else {
      this.formattedTime = `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }
  }

  selectOption(questionId: string, optionId: string): void {
    this.studentAnswers[questionId] = optionId;
    this.updateAnsweredCount();
    this.saveExamStateLocally();
  }

  updateAnsweredCount(): void {
    this.answeredQuestionsCount = Object.keys(this.studentAnswers).length;
  }

  confirmSubmitExam(): void {
    const unanswered = (this.activeExam?.questions.length || 0) - this.answeredQuestionsCount;
    let msg = 'هل أنت متأكد من رغبتك في إنهاء الامتحان وتسليم الإجابات النهائية؟';
    if (unanswered > 0) {
      msg = `تنبيه: يوجد عدد ${unanswered} سؤال لم تقم بالإجابة عليهم!\n` + msg;
    }

    if (confirm(msg)) {
      this.processExamSubmission(false);
    }
  }

  private processExamSubmission(isForceSubmit: boolean): void {
    this.isSubmitting = true;
    clearInterval(this.examTimer);

    setTimeout(() => {
      if (this.activeExam) {
        this.activeExam.status = 'Completed';
        this.activeExam.submittedAt = new Date();

        let score = 0;
        this.activeExam.questions.forEach(q => {
          const isCorrect = Math.random() > 0.3;
          if (this.studentAnswers[q.id] && isCorrect) {
            score += q.marks;
          }
        });
        this.activeExam.studentScore = score;
      }

      this.isSubmitting = false;
      this.isExamStarted = false;
      this.exitFullScreen();
      this.enableBrowserShortcuts();
      this.clearExamStateLocally();

      const finishMsg = isForceSubmit ? 'تم سحب ورقة الامتحان لانتهاء الوقت.' : 'تم تسليم الامتحان بنجاح.';
      alert(`${finishMsg}\nسيتم إعلان النتائج بعد مراجعة أستاذ المقرر.`);

      this.activeExam = null;
    }, 2500);
  }

  // ============================================================================
  // 8. MILITARY-GRADE ANTI-CHEAT SYSTEM
  // ============================================================================

  @HostListener('window:blur', ['$event'])
  onWindowBlur(event: FocusEvent): void {
    if (this.isExamStarted && !this.isSubmitting) {
      this.registerCheatAttempt('تم اكتشاف فقدان التركيز (التبديل إلى تطبيق آخر أو تصغير المتصفح).');
    }
  }

  @HostListener('document:visibilitychange', ['$event'])
  onVisibilityChange(event: Event): void {
    if (document.hidden && this.isExamStarted && !this.isSubmitting) {
      this.registerCheatAttempt('تم اكتشاف تبديل التبويب (Tab Switching) أو إخفاء المتصفح.');
    }
  }

  @HostListener('contextmenu', ['$event'])
  onRightClick(event: MouseEvent): void {
    if (this.isExamStarted) {
      event.preventDefault();
    }
  }

  @HostListener('copy', ['$event'])
  @HostListener('paste', ['$event'])
  onCopyPaste(event: ClipboardEvent): void {
    if (this.isExamStarted) {
      event.preventDefault();
      this.triggerAlert('نسخ ولصق النصوص غير مسموح به أثناء الامتحان.', 'error');
    }
  }

  registerCheatAttempt(reason: string): void {
    this.cheatAttempts++;
    this.showCheatWarningOverlay = true;

    console.warn(`[SECURITY BREACH DETECTED] Student: ${this.studentID} | Exam: ${this.activeExam?.id} | Reason: ${reason} | Attempt: ${this.cheatAttempts}`);

    if (this.cheatAttempts >= this.maxCheatAttempts) {
      alert(`عذراً، لقد تجاوزت الحد الأقصى لمحاولات الغش (${this.maxCheatAttempts}). سيتم سحب ورقة الامتحان الآن وتسليمها وإبلاغ الكلية.`);
      this.processExamSubmission(true);
    }
  }

  dismissCheatWarning(): void {
    this.showCheatWarningOverlay = false;
    this.requestFullScreen();
  }

  private disableBrowserShortcuts(): void {
    if (isPlatformBrowser(this.platformId)) {
      document.body.style.userSelect = 'none';
      window.onkeydown = (e: KeyboardEvent) => {
        if (e.key === 'F12' || (e.ctrlKey && e.shiftKey && e.key === 'I')) {
          e.preventDefault();
        }
      };
    }
  }

  private enableBrowserShortcuts(): void {
    if (isPlatformBrowser(this.platformId)) {
      document.body.style.userSelect = 'auto';
      window.onkeydown = null;
    }
  }

  requestFullScreen(): void {
    if (isPlatformBrowser(this.platformId)) {
      const elem = document.documentElement as any;
      if (elem.requestFullscreen) { elem.requestFullscreen(); }
      else if (elem.mozRequestFullScreen) { elem.mozRequestFullScreen(); }
      else if (elem.webkitRequestFullscreen) { elem.webkitRequestFullscreen(); }
      else if (elem.msRequestFullscreen) { elem.msRequestFullscreen(); }
    }
  }

  exitFullScreen(): void {
    if (isPlatformBrowser(this.platformId)) {
      const doc = document as any;
      if (doc.exitFullscreen) { doc.exitFullscreen(); }
      else if (doc.mozCancelFullScreen) { doc.mozCancelFullScreen(); }
      else if (doc.webkitExitFullscreen) { doc.webkitExitFullscreen(); }
      else if (doc.msExitFullscreen) { doc.msExitFullscreen(); }
    }
  }

  // ============================================================================
  // 9. LOCAL STORAGE RECOVERY (CRASH PREVENTION)
  // ============================================================================

  private saveExamStateLocally(): void {
    if (isPlatformBrowser(this.platformId) && this.activeExam) {
      const state = {
        examId: this.activeExam.id,
        courseId: this.selectedCourse?.id,
        remainingSeconds: this.remainingSeconds,
        answers: this.studentAnswers,
        cheatAttempts: this.cheatAttempts,
        timestamp: new Date().getTime()
      };
      localStorage.setItem(`exam_state_${this.studentID}`, JSON.stringify(state));
    }
  }

  private clearExamStateLocally(): void {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem(`exam_state_${this.studentID}`);
    }
  }

  private recoverExamState(): void {
    if (isPlatformBrowser(this.platformId)) {
      const savedStateStr = localStorage.getItem(`exam_state_${this.studentID}`);
      if (savedStateStr) {
        try {
          const state = JSON.parse(savedStateStr);
          const timeOffline = Math.floor((new Date().getTime() - state.timestamp) / 1000);

          if (timeOffline < state.remainingSeconds) {
            console.log('[Recovery System] Previous exam session found. Restoring...');
            // تنفيذ لوجيك الاستعادة هنا لضمان عدم حذف الكومنت الأصلي
            this.activeExam = this.myCourses.flatMap(c => c.activeExams).find(e => e.id === state.examId) || null;
            if (this.activeExam) {
                this.studentAnswers = state.answers;
                this.remainingSeconds = state.remainingSeconds - timeOffline;
                this.cheatAttempts = state.cheatAttempts;
                this.startExam(this.activeExam);
            }
          } else {
             this.clearExamStateLocally();
          }
        } catch (e) {
          console.error('Failed to parse saved exam state', e);
          this.clearExamStateLocally();
        }
      }
    }
  }
}
