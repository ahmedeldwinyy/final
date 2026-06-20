import { Component, OnInit, ChangeDetectorRef, ViewChild, ElementRef, AfterViewInit, Output, EventEmitter, inject, signal } from '@angular/core';
import { MsgBox } from "./msg-box/msg-box";
import { TextTyping } from '../../Services/text-typing';
import { Chat } from '../../Services/chat';
import { FormsModule } from '@angular/forms';
import { ChatResponse } from '../../Models/chat-response';
import { CommonModule } from "@angular/common";

@Component({
  selector: 'app-chatbot',
  standalone: true,
  imports: [FormsModule, MsgBox, CommonModule],
  templateUrl: './chatbot.html',
  styleUrl: './chatbot.css',
})
export class Chatbot implements OnInit, AfterViewInit {
  // Services
  public readonly textTyping = inject(TextTyping);
  public readonly chatServices = inject(Chat);
  private readonly cdr = inject(ChangeDetectorRef);

  // Inputs/Outputs
  @Output() closeChat = new EventEmitter<void>();

  // State
  msgContent = '';
  newResponse = '';
  chatStarted = false;
  chatReady = signal<boolean>(true);
  chatHistory: { isUser: boolean; msg: string; isLoading?: boolean }[] = [];
  
  suggestions = [
    'مناهج كلية الذكاء الاصطناعي',
    'ما هي شروط القبول بالكلية؟',
    'أقسام وتخصصات الكلية المتاحة',
    'مواعيد الامتحانات والجداول الدراسية'
  ];

  @ViewChild('helloMsg') helloMsgElement!: ElementRef<HTMLElement>;
  @ViewChild('chatHolder') chatHolderRef!: ElementRef<HTMLElement>;

  ngOnInit() {
    this.chatServices.getChatReadiness().subscribe({
      next: (res) => {
        if (res && res.chat_ready !== undefined) {
          this.chatReady.set(res.chat_ready);
          if (res.chat_ready) {
            // Trigger typing effect if ready after API returns
            setTimeout(() => {
              const welcomeText = "أهلاً بك، أنا مساعدك الأكاديمي الذكي. كيف يمكنني مساعدتك اليوم؟";
              if (this.helloMsgElement && !this.chatStarted) {
                this.textTyping.textTyping(welcomeText, this.helloMsgElement.nativeElement);
              }
            }, 100);
          }
        }
      },
      error: (err) => {
        console.error('Chatbot: Failed to check chat readiness', err);
      }
    });
  }

  ngAfterViewInit() {
    // Typing will be triggered in ngOnInit after checking readiness to avoid popping welcome text during offline state.
  }

  submitAnswer(msg: string) {
    if (!msg.trim()) return;
    this.updateChat({ isUser: true, msg });
    this.sendMsg(msg);
    this.msgContent = '';
    this.updateChat({ isUser: false, msg, isLoading: true });
  }

  clickSuggestion(suggestion: string) {
    this.submitAnswer(suggestion);
  }

  onClose() {
    this.closeChat.emit();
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
