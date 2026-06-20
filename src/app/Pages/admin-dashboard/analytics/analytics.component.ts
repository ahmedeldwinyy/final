import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Chat } from '../../../Services/chat';
import { AlertService } from '../../../Services/alert.service';

@Component({
  selector: 'app-admin-analytics',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="mb-10">
      <h1 class="font-manrope text-3xl font-bold text-text-dark">AI Analytics & Security</h1>
      <p class="text-text-gray mt-1 font-medium">Monitoring and analytics for RAG Knowledge base, model orchestrators, and security rate limiters.</p>
    </div>

    <!-- Loading -->
    <div *ngIf="isLoading()" class="py-12 flex justify-center items-center">
      <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
    </div>

    <div *ngIf="!isLoading()" class="space-y-8 animate-fade-in">
      
      <!-- Top Overview Row -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        <!-- Total Chunks -->
        <div class="bg-white p-6 rounded-xl border border-ui-border shadow-[0px_4px_20px_rgba(0,0,0,0.04)] flex items-center gap-4">
          <div class="p-3.5 rounded-lg bg-blue-50 text-primary">
            <span class="material-symbols-outlined text-2xl font-light">database</span>
          </div>
          <div>
            <span class="text-xs text-text-gray uppercase tracking-wider font-semibold block">Knowledge Base Volume</span>
            <span class="text-2xl font-extrabold text-text-dark font-mono block mt-1">
              {{ stats()?.knowledge_base?.vectors_count || 0 }} Chunks
            </span>
          </div>
        </div>

        <!-- Active Chat Sessions -->
        <div class="bg-white p-6 rounded-xl border border-ui-border shadow-[0px_4px_20px_rgba(0,0,0,0.04)] flex items-center gap-4">
          <div class="p-3.5 rounded-lg bg-purple-50 text-accent">
            <span class="material-symbols-outlined text-2xl font-light">lock_person</span>
          </div>
          <div>
            <span class="text-xs text-text-gray uppercase tracking-wider font-semibold block">Tracked Identifiers</span>
            <span class="text-2xl font-extrabold text-text-dark font-mono block mt-1">
              {{ stats()?.rate_limiter?.tracked_identifiers ?? 0 }} Users/IPs
            </span>
          </div>
        </div>

        <!-- LLM Pipeline Status -->
        <div class="bg-white p-6 rounded-xl border border-ui-border shadow-[0px_4px_20px_rgba(0,0,0,0.04)] flex items-center gap-4">
          <div class="p-3.5 rounded-lg bg-emerald-50 text-success">
            <span class="material-symbols-outlined text-2xl font-light">hub</span>
          </div>
          <div>
            <span class="text-xs text-text-gray uppercase tracking-wider font-semibold block">Orchestrator Status</span>
            <span class="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider inline-block mt-1.5"
                  [ngClass]="stats()?.service_status === 'operational' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-red-50 text-red-700 border border-red-100'">
              {{ stats()?.service_status || 'Offline' }}
            </span>
          </div>
        </div>

      </div>

      <!-- Detail Diagnostics Grid -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">

        <!-- Knowledge Base Detail Card -->
        <div class="bg-white p-6 rounded-xl border border-ui-border shadow-[0px_4px_20px_rgba(0,0,0,0.04)]">
          <h3 class="font-bold text-lg text-text-dark mb-5 flex items-center gap-2 font-manrope">
            <span class="material-symbols-outlined text-primary">analytics</span>
            Knowledge Base Analysis
          </h3>
          <div class="space-y-4">
            <div class="flex justify-between items-center pb-2.5 border-b border-slate-100">
              <span class="text-sm text-text-gray font-medium">Qdrant Collection</span>
              <span class="text-sm font-bold text-text-dark font-mono">{{ stats()?.knowledge_base?.collection_name || 'faculty' }}</span>
            </div>
            <div class="flex justify-between items-center pb-2.5 border-b border-slate-100">
              <span class="text-sm text-text-gray font-medium">Collection Integrity Status</span>
              <span class="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider"
                    [ngClass]="stats()?.knowledge_base?.status === 'green' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-amber-50 text-amber-700 border border-amber-100'">
                {{ stats()?.knowledge_base?.status || 'Unknown' }}
              </span>
            </div>
            <div class="p-4 bg-slate-50 rounded-xl border border-ui-border">
              <h4 class="text-xs font-bold text-text-dark uppercase tracking-wider mb-2">Knowledge Base Density</h4>
              <p class="text-xs text-text-gray leading-relaxed">
                The RAG pipeline fragments approved PDFs and study plans into distinct context windows.
                Currently, <strong>{{ stats()?.knowledge_base?.vectors_count || 0 }} chunks</strong> are vector-indexed, enabling high-precision semantic matching during student Q&A.
              </p>
            </div>
          </div>
        </div>

        <!-- Security & Abuse Prevention Card -->
        <div class="bg-white p-6 rounded-xl border border-ui-border shadow-[0px_4px_20px_rgba(0,0,0,0.04)]">
          <h3 class="font-bold text-lg text-text-dark mb-5 flex items-center gap-2 font-manrope">
            <span class="material-symbols-outlined text-red-500">security</span>
            Security & Anti-Abuse Controls
          </h3>
          <div class="space-y-4">
            <div class="flex justify-between items-center pb-2.5 border-b border-slate-100">
              <span class="text-sm text-text-gray font-medium">Rate Limiter Window</span>
              <span class="text-sm font-bold text-text-dark font-mono">{{ stats()?.rate_limiter?.window_minutes || 1 }} minute(s)</span>
            </div>
            <div class="flex justify-between items-center pb-2.5 border-b border-slate-100">
              <span class="text-sm text-text-gray font-medium">Max Allowed Requests</span>
              <span class="text-sm font-bold text-text-dark font-mono">{{ stats()?.rate_limiter?.max_requests || 5 }} requests</span>
            </div>
            <div class="flex justify-between items-center pb-2.5 border-b border-slate-100">
              <span class="text-sm text-text-gray font-medium">Active Limiters Tracked</span>
              <span class="text-sm font-bold text-text-dark font-mono">{{ stats()?.rate_limiter?.tracked_identifiers ?? 0 }} active identifiers</span>
            </div>
            <div class="p-4 bg-amber-50/50 rounded-xl border border-amber-100 flex items-start gap-2.5">
              <span class="material-symbols-outlined text-amber-600 text-sm mt-0.5">info</span>
              <p class="text-xs text-amber-800 leading-relaxed">
                <strong>Anti-Spam Security Rule:</strong> Active rate limiters track unique client identifiers. Users are restricted to a maximum of <strong>{{ stats()?.rate_limiter?.max_requests || 5 }} questions</strong> per <strong>{{ stats()?.rate_limiter?.window_minutes || 1 }} minute(s)</strong> window.
              </p>
            </div>
          </div>
        </div>

      </div>

    </div>
  `
})
export class AdminAnalyticsComponent implements OnInit {
  private chatService = inject(Chat);
  private alertService = inject(AlertService);

  stats = signal<any | null>(null);
  isLoading = signal<boolean>(true);

  ngOnInit(): void {
    this.loadStats();
  }

  loadStats(): void {
    this.isLoading.set(true);
    this.chatService.getChatStats().subscribe({
      next: (res) => {
        this.stats.set(res);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert('Failed to load AI analytics statistics.', 'danger');
        console.error('AdminAnalyticsComponent: stats load failed', err);
      }
    });
  }
}
