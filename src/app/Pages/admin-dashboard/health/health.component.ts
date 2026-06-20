import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HealthService } from '../../../Services/health.service';
import { AlertService } from '../../../Services/alert.service';
import { Chat } from '../../../Services/chat';
import { forkJoin, catchError, of } from 'rxjs';

@Component({
  selector: 'app-admin-health',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="mb-10">
      <h1 class="font-manrope text-3xl font-bold text-text-dark">System Health & Diagnostics</h1>
      <p class="text-text-gray mt-1">Real-time status monitoring for Core services, Vector Database, and LLM orchestration.</p>
    </div>

    <!-- Loading indicator -->
    <div *ngIf="isLoading()" class="py-12 flex justify-center items-center">
      <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
    </div>

    <!-- Infrastructure Status & Chatbot Diagnostics -->
    <div *ngIf="!isLoading()" class="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-10 animate-fade-in">
      
      <!-- System & Core API Status -->
      <div class="bg-white p-6 rounded-xl border border-ui-border shadow-[0px_4px_20px_rgba(0,0,0,0.04)] flex flex-col justify-between h-full">
        <div>
          <h3 class="font-bold text-base text-text-dark mb-4 flex items-center gap-2">
            <span class="material-symbols-outlined text-primary">dns</span>
            Overall Health
          </h3>
          <div class="space-y-4">
            <div class="flex justify-between items-center pb-2 border-b border-slate-100">
              <span class="text-sm text-text-gray font-medium">Core API Status</span>
              <span class="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider"
                    [ngClass]="systemHealth()?.overall_status === 'healthy' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-red-50 text-red-700 border border-red-100'">
                {{ systemHealth()?.overall_status || 'Offline' }}
              </span>
            </div>
            <div class="flex justify-between items-center pb-2 border-b border-slate-100">
              <span class="text-sm text-text-gray font-medium">Database (PostgreSQL)</span>
              <span class="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider"
                    [ngClass]="systemHealth()?.database?.status === 'healthy' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-red-50 text-red-700 border border-red-100'">
                {{ systemHealth()?.database?.status || 'Offline' }}
              </span>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-sm text-text-gray font-medium">System CPU/Memory</span>
              <span class="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider"
                    [ngClass]="systemHealth()?.system?.status === 'healthy' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-red-50 text-red-700 border border-red-100'">
                {{ systemHealth()?.system?.status || 'Offline' }}
              </span>
            </div>
          </div>
        </div>
        <div class="pt-4 border-t border-slate-100/80 flex justify-center mt-6">
          <button (click)="showDetails('system_all')" class="text-xs text-primary font-bold hover:underline flex items-center gap-1">
            See Details <span class="material-symbols-outlined text-xs">open_in_new</span>
          </button>
        </div>
      </div>

      <!-- Vector Database (Qdrant) Status -->
      <div class="bg-white p-6 rounded-xl border border-ui-border shadow-[0px_4px_20px_rgba(0,0,0,0.04)] flex flex-col justify-between h-full">
        <div>
          <h3 class="font-bold text-base text-text-dark mb-4 flex items-center gap-2">
            <span class="material-symbols-outlined text-success">database</span>
            Vector Knowledge Base
          </h3>
          <div class="space-y-4">
            <div class="flex justify-between items-center pb-2 border-b border-slate-100">
              <span class="text-sm text-text-gray font-medium">Qdrant Database</span>
              <span class="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider"
                    [ngClass]="systemHealth()?.qdrant?.status === 'healthy' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-red-50 text-red-700 border border-red-100'">
                {{ systemHealth()?.qdrant?.status || 'Offline' }}
              </span>
            </div>
            <div class="flex justify-between items-center pb-2 border-b border-slate-100">
              <span class="text-sm text-text-gray font-medium">Collection Status</span>
              <span class="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider"
                    [ngClass]="chatStats()?.knowledge_base?.status === 'green' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-amber-50 text-amber-700 border border-amber-100'">
                {{ chatStats()?.knowledge_base?.status || 'Unknown' }}
              </span>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-sm text-text-gray font-medium">Total Vectors Indexed</span>
              <span class="text-sm font-bold text-text-dark">
                {{ chatStats()?.knowledge_base?.points_count || '0' }} points
              </span>
            </div>
          </div>
        </div>
        <div class="pt-4 border-t border-slate-100/80 flex justify-center mt-6">
          <button (click)="showDetails('qdrant_all')" class="text-xs text-primary font-bold hover:underline flex items-center gap-1">
            See Details <span class="material-symbols-outlined text-xs">open_in_new</span>
          </button>
        </div>
      </div>

      <!-- Chatbot Pipeline & LLM Status -->
      <div class="bg-white p-6 rounded-xl border border-ui-border shadow-[0px_4px_20px_rgba(0,0,0,0.04)] flex flex-col justify-between h-full">
        <div>
          <h3 class="font-bold text-base text-text-dark mb-4 flex items-center gap-2">
            <span class="material-symbols-outlined text-accent">smart_toy</span>
            AI & RAG Pipeline
          </h3>
          <div class="space-y-4">
            <div class="flex justify-between items-center pb-2 border-b border-slate-100">
              <span class="text-sm text-text-gray font-medium">LLM API Provider</span>
              <span class="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider"
                    [ngClass]="systemHealth()?.llm_provider?.status === 'healthy' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-red-50 text-red-700 border border-red-100'">
                {{ systemHealth()?.llm_provider?.status || 'Offline' }}
              </span>
            </div>
            <div class="flex justify-between items-center pb-2 border-b border-slate-100">
              <span class="text-sm text-text-gray font-medium">Chat Service Status</span>
              <span class="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider"
                    [ngClass]="chatStats()?.service_status === 'operational' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-red-50 text-red-700 border border-red-100'">
                {{ chatStats()?.service_status || 'Offline' }}
              </span>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-sm text-text-gray font-medium">Availability Status</span>
              <span class="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider"
                    [ngClass]="chatStatus()?.chat_ready ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-amber-50 text-amber-700 border border-amber-100'">
                {{ chatStatus()?.chat_ready ? 'Ready for Q&A' : 'No Data' }}
              </span>
            </div>
          </div>
        </div>
        <div class="pt-4 border-t border-slate-100/80 flex justify-center mt-6">
          <button (click)="showDetails('llm_all')" class="text-xs text-primary font-bold hover:underline flex items-center gap-1">
            See Details <span class="material-symbols-outlined text-xs">open_in_new</span>
          </button>
        </div>
      </div>

    </div>

    <!-- Details Modal -->
    <div *ngIf="activePopup()" class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div class="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-ui-border overflow-hidden transform scale-95 transition-all duration-300">
        <!-- Header -->
        <div class="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <h3 class="font-bold text-base text-text-dark flex items-center gap-2">
            <span class="material-symbols-outlined text-primary">info</span>
            {{ popupTitle() }}
          </h3>
          <button (click)="closePopup()" class="text-text-gray hover:text-text-dark flex items-center justify-center p-1 rounded-full hover:bg-slate-200 transition-colors">
            <span class="material-symbols-outlined text-lg">close</span>
          </button>
        </div>
        
        <!-- Content -->
        <div class="p-6 max-h-[350px] overflow-y-auto">
          <div class="space-y-3" *ngIf="popupDetails()">
            <div *ngFor="let entry of popupDetails() | keyvalue" class="flex justify-between py-2 border-b border-slate-100 items-center">
              <span class="text-sm text-text-gray font-medium capitalize">{{ formatKey(entry.key) }}</span>
              <span class="text-sm text-text-dark font-semibold bg-slate-50 px-2 py-1 rounded border border-slate-100">{{ formatValue(entry.key, entry.value) }}</span>
            </div>
          </div>
        </div>
        
        <!-- Footer -->
        <div class="px-6 py-4 border-t border-slate-100 flex justify-end bg-slate-50">
          <button (click)="closePopup()" class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-text-dark text-sm font-semibold rounded-lg transition-colors">
            Close
          </button>
        </div>
      </div>
    </div>
  `
})
export class AdminHealthComponent implements OnInit {
  private alertService = inject(AlertService);
  private healthService = inject(HealthService);
  private chatService = inject(Chat);

  systemHealth = signal<any | null>(null);
  chatStatus = signal<any | null>(null);
  chatStats = signal<any | null>(null);
  features = signal<any | null>(null);
  isLoading = signal<boolean>(true);

  activePopup = signal<string | null>(null);
  popupTitle = signal<string>('');
  popupDetails = signal<any>(null);

  ngOnInit(): void {
    this.isLoading.set(true);
    forkJoin({
      health: this.healthService.getHealth().pipe(
        catchError((err) => {
          console.error('AdminHealthComponent: Health check failed', err);
          return of(null);
        })
      ),
      chatStatus: this.chatService.getChatReadiness().pipe(
        catchError((err) => {
          console.error('AdminHealthComponent: Chat readiness failed', err);
          return of(null);
        })
      ),
      chatStats: this.chatService.getChatStats().pipe(
        catchError((err) => {
          console.error('AdminHealthComponent: Chat stats failed', err);
          return of(null);
        })
      ),
      features: this.healthService.getFeatures().pipe(
        catchError((err) => {
          console.error('AdminHealthComponent: Features check failed', err);
          return of(null);
        })
      )
    }).subscribe({
      next: (res) => {
        this.systemHealth.set(res.health);
        this.chatStatus.set(res.chatStatus);
        this.chatStats.set(res.chatStats);
        this.features.set(res.features);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  showDetails(option: string) {
    const health = this.systemHealth();
    if (!health) {
      this.alertService.showAlert('No health data available.', 'danger');
      return;
    }

    this.activePopup.set(option);

    switch (option) {
      case 'system_all':
        this.popupTitle.set('Overall Health Details');
        const rawFeatures = this.features() || {};
        let unpacked = rawFeatures;
        if (rawFeatures.features_available && typeof rawFeatures.features_available === 'object') {
          unpacked = rawFeatures.features_available;
        } else if (rawFeatures.features && typeof rawFeatures.features === 'object') {
          unpacked = rawFeatures.features;
        }
        const detailsObj = typeof unpacked === 'object' ? unpacked : { status: unpacked };
        this.popupDetails.set(this.flattenObject(detailsObj));
        break;
      case 'qdrant_all':
        this.popupTitle.set('Vector Knowledge Base Details');
        this.popupDetails.set({
          qdrant_status: health.qdrant?.status || 'Offline',
          qdrant_latency: health.qdrant?.latency_ms || null,
          collection_status: this.chatStats()?.knowledge_base?.status || 'Unknown',
          collection_name: this.chatStats()?.knowledge_base?.collection_name ?? health.qdrant?.collection ?? 'faculty',
          points_count: this.chatStats()?.knowledge_base?.points_count ?? health.qdrant?.points_count ?? null
        });
        break;
      case 'llm_all':
        this.popupTitle.set('AI & RAG Pipeline Details');
        const stats = this.chatStats() || {};
        const readiness = this.chatStatus() || {};
        this.popupDetails.set({
          llm_provider_status: health.llm_provider?.status || 'Offline',
          chat_service_status: stats.service_status || 'Offline',
          chat_ready: readiness.chat_ready ?? null,
          knowledge_base_status: stats.knowledge_base?.status ?? null,
          points_count: stats.knowledge_base?.points_count ?? null,
          vectors_count: stats.knowledge_base?.vectors_count ?? null,
          rate_limiter_window_minutes: stats.rate_limiter?.window_minutes ?? null,
          rate_limiter_max_requests: stats.rate_limiter?.max_requests ?? null,
          rate_limiter_tracked_identifiers: stats.rate_limiter?.tracked_identifiers ?? null
        });
        break;
    }
  }

  closePopup() {
    this.activePopup.set(null);
    this.popupDetails.set(null);
  }

  flattenObject(obj: any): any {
    if (!obj || typeof obj !== 'object') {
      return obj;
    }
    const result: any = {};
    const recurse = (current: any, parentKey = '') => {
      for (const key of Object.keys(current)) {
        const val = current[key];
        const newKey = parentKey ? `${parentKey}_${key}` : key;
        if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
          recurse(val, newKey);
        } else {
          result[newKey] = val;
        }
      }
    };
    recurse(obj);
    return result;
  }

  formatKey(key: any): string {
    if (typeof key !== 'string') {
      return String(key);
    }
    return key.split('_').join(' ');
  }

  formatValue(key: any, value: any): string {
    if (value === null || value === undefined) {
      return 'N/A';
    }
    if (typeof value === 'boolean') {
      return value ? 'Yes' : 'No';
    }
    if (typeof value === 'object') {
      return JSON.stringify(value);
    }
    const keyStr = String(key).toLowerCase();
    if (keyStr.includes('latency')) {
      return `${value} ms`;
    }
    if (keyStr.includes('percent') || keyStr.includes('usage')) {
      return `${value}%`;
    }
    if (keyStr.includes('disk_free') || keyStr.includes('disk')) {
      return `${value} GB`;
    }
    return String(value);
  }
}
