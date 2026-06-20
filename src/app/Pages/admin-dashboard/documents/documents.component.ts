import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CardComponent } from '../../../Components/ui/card/card.component';
import { DataTableComponent, TableColumn } from '../../../Components/ui/data-table/data-table.component';
import { ModalComponent } from '../../../Components/ui/modal/modal.component';
import { DocumentsService } from '../../../Services/documents.service';
import { AlertService } from '../../../Services/alert.service';
import { KBDocument, KBDocumentStats } from '../../../Models/api-models';

@Component({
  selector: 'app-admin-documents',
  standalone: true,
  imports: [CommonModule, FormsModule, CardComponent, DataTableComponent, ModalComponent],
  template: `
    <div class="mb-10 flex justify-between items-center">
      <div>
        <h1 class="font-manrope text-3xl font-bold text-text-dark">Rag Files</h1>
        <p class="text-text-gray mt-1">Ingest, review, edit OCR extractions, and index RAG files for the chatbot RAG pipeline.</p>
      </div>
      <!-- Notification Alert removed, handled globally by AlertService in app.html -->
    </div>

    <!-- Stats Row -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-10">
      <app-card title="Total Documents" [value]="stats()?.total?.toString() || '0'" icon="folder" iconColor="primary" badge="All Ingested" badgeColor="primary"></app-card>
      <app-card title="Pending Review" [value]="stats()?.pending?.toString() || '0'" icon="rate_review" iconColor="warning" badge="Needs Action" badgeColor="warning"></app-card>
      <app-card title="Approved Documents" [value]="stats()?.approved?.toString() || '0'" icon="verified" iconColor="success" badge="Approved" badgeColor="success"></app-card>
      <app-card title="Indexed Vectors" [value]="stats()?.completed?.toString() || '0'" icon="network_node" iconColor="accent" badge="Completed" badgeColor="gray"></app-card>
      <app-card title="Failed Indexing" [value]="stats()?.embedding_failed?.toString() || '0'" icon="error_outline" iconColor="danger" badge="Embedding Errors" badgeColor="danger"></app-card>
    </div>

    <!-- Main Section: Upload and Table -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-10">
      
      <!-- Ingest / Upload Section -->
      <div class="lg:col-span-1 bg-white p-6 rounded-xl border border-ui-border shadow-[0px_4px_20px_rgba(0,0,0,0.04)] h-fit">
        <h3 class="font-bold text-lg text-text-dark mb-4 flex items-center gap-2">
          <span class="material-symbols-outlined text-primary">cloud_upload</span>
          Ingest New Document
        </h3>
        
        <!-- Drag & Drop Zone -->
        <div (dragover)="onDragOver($event)" 
             (dragleave)="onDragLeave($event)" 
             (drop)="onDrop($event)"
             [ngClass]="isDragging() ? 'border-primary bg-blue-50/50' : 'border-slate-300 hover:border-primary bg-slate-50/50'"
             class="border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200"
             (click)="fileInput.click()">
          
          <div class="flex flex-col items-center gap-3">
            <div class="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-primary">
              <span class="material-symbols-outlined text-3xl">upload</span>
            </div>
            <div>
              <p class="text-sm font-bold text-text-dark">Click to upload or drag & drop</p>
              <p class="text-xs text-text-gray mt-1">Supports PDF or TXT up to 25MB</p>
            </div>
          </div>
        </div>
        
        <!-- Hidden input -->
        <input type="file" #fileInput class="hidden" (change)="onFileSelected($event)" accept=".pdf,.txt"/>

        <!-- Upload Queue / Progress -->
        <div *ngIf="uploadingFile()" class="mt-6 p-4 bg-slate-50 rounded-lg border border-ui-border">
          <div class="flex items-center justify-between mb-2">
            <span class="text-xs font-bold text-text-dark truncate max-w-[180px]">{{ uploadingFile()?.name }}</span>
            <span class="text-[10px] bg-blue-50 text-primary px-2 py-0.5 rounded font-bold uppercase tracking-wider">OCR extracting...</span>
          </div>
          <div class="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
            <div class="bg-primary h-1.5 rounded-full animate-[pulse_1.5s_infinite]" style="width: 100%"></div>
          </div>
          <p class="text-[10px] text-text-gray mt-2">Extracting text synchronously. Please stand by...</p>
        </div>
      </div>

      <!-- Listing Section -->
      <div class="lg:col-span-2">
        <div class="flex justify-between items-center mb-4">
          <!-- Filters -->
          <div class="flex gap-2 bg-slate-100 p-1 rounded-lg">
            <button *ngFor="let tab of filterTabs"
                    (click)="selectedTab.set(tab.value); loadDocuments()"
                    [ngClass]="selectedTab() === tab.value ? 'bg-white text-text-dark shadow-sm' : 'text-text-gray hover:text-text-dark'"
                    class="px-4 py-1.5 rounded-md text-xs font-bold transition-all">
              {{ tab.label }}
            </button>
          </div>
          <div class="text-xs text-text-gray font-semibold">
            Showing {{ documents().length }} documents
          </div>
        </div>

        <div *ngIf="isLoading()" class="py-12 flex justify-center bg-white rounded-xl border border-ui-border shadow-[0px_4px_20px_rgba(0,0,0,0.04)]">
          <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
        </div>

        <!-- Data Table -->
        <app-data-table *ngIf="!isLoading()"
          [columns]="columns" 
          [data]="data()"
          [showSearch]="true"
          (actionClicked)="onActionClicked($event)">
        </app-data-table>
      </div>

    </div>

    <!-- Detailed Document & OCR Review Modal -->
    <app-modal [isOpen]="isDetailsModalOpen()" 
               [title]="'Document details: ' + (selectedDoc()?.original_filename)" 
               (close)="isDetailsModalOpen.set(false)"
               size="max-w-4xl"
               [showFooter]="true">
      
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6" *ngIf="selectedDoc()">
        
        <!-- Metadata Sidebar -->
        <div class="lg:col-span-1 space-y-4">
          <div class="p-4 bg-slate-50 rounded-xl border border-ui-border">
            <h4 class="text-xs font-bold text-text-gray uppercase tracking-wider mb-3">Document Properties</h4>
            
            <div class="space-y-3 text-sm">
              <div>
                <p class="text-xs text-text-gray">Filename</p>
                <p class="font-bold text-text-dark truncate" [title]="selectedDoc()?.original_filename">{{ selectedDoc()?.original_filename }}</p>
              </div>
              <div>
                <p class="text-xs text-text-gray">Size</p>
                <p class="font-bold text-text-dark">{{ formatBytes(selectedDoc()?.file_size || 0) }}</p>
              </div>
              <div>
                <p class="text-xs text-text-gray">Status</p>
                <span class="inline-block mt-1 px-2.5 py-0.5 rounded text-xs font-bold uppercase tracking-wider"
                      [ngClass]="getBadgeClass(selectedDoc()?.status || '')">
                  {{ selectedDoc()?.status }}
                </span>
              </div>
              <div>
                <p class="text-xs text-text-gray">Embedding Status</p>
                <span class="inline-block mt-1 px-2.5 py-0.5 rounded text-xs font-bold uppercase tracking-wider"
                      [ngClass]="getBadgeClass(selectedDoc()?.embedding_status || 'none')">
                  {{ selectedDoc()?.embedding_status || 'NOT APPROVED' }}
                </span>
              </div>
              <div *ngIf="selectedDoc()?.chunks_count !== undefined">
                <p class="text-xs text-text-gray">Splits / Chunks Count</p>
                <p class="font-bold text-text-dark">{{ selectedDoc()?.chunks_count }} vectors</p>
              </div>
              <div>
                <p class="text-xs text-text-gray">Ingested Date</p>
                <p class="font-bold text-text-dark">{{ selectedDoc()?.created_at | date:'medium' }}</p>
              </div>
            </div>
          </div>

          <!-- Embedding Error Message -->
          <div *ngIf="selectedDoc()?.embedding_error" class="p-4 bg-red-50 rounded-xl border border-red-200">
            <h4 class="text-xs font-bold text-red-800 uppercase tracking-wider mb-2 flex items-center gap-1">
              <span class="material-symbols-outlined text-sm">error</span>
              Embedding Error
            </h4>
            <p class="text-xs text-red-700 font-medium whitespace-pre-wrap">{{ selectedDoc()?.embedding_error }}</p>
          </div>

          <!-- Quick Action Buttons inside Sidebar -->
          <div class="space-y-2">
            <!-- Retry Embedding if failed -->
            <button *ngIf="selectedDoc()?.status === 'approved' && selectedDoc()?.embedding_status === 'failed'"
                    (click)="retryDocEmbedding()"
                    [disabled]="isActionRunning()"
                    class="w-full py-2.5 bg-accent text-white font-bold rounded-lg text-sm hover:bg-purple-700 transition-colors flex items-center justify-center gap-2 shadow-sm disabled:opacity-50">
              <span class="material-symbols-outlined text-lg" [class.animate-spin]="isActionRunning()">sync</span>
              Retry Embedding
            </button>

            <!-- Approve document (only if pending) -->
            <button *ngIf="selectedDoc()?.status === 'pending'"
                    (click)="approveDoc()"
                    [disabled]="isActionRunning()"
                    class="w-full py-2.5 bg-emerald-600 text-white font-bold rounded-lg text-sm hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2 shadow-sm disabled:opacity-50">
              <span class="material-symbols-outlined text-lg" [class.animate-spin]="isActionRunning()">verified</span>
              {{ isActionRunning() ? 'Chunking & Indexing...' : 'Approve & Vectorize' }}
            </button>

            <!-- Delete document -->
            <button (click)="deleteDoc()"
                    [disabled]="isActionRunning()"
                    class="w-full py-2.5 bg-red-50 hover:bg-red-100 text-red-700 font-bold rounded-lg text-sm transition-colors flex items-center justify-center gap-2">
              <span class="material-symbols-outlined text-lg">delete</span>
              Delete Document
            </button>
          </div>
        </div>

        <!-- Markdown editor / viewer -->
        <div class="lg:col-span-2 flex flex-col h-[50vh] min-h-[400px]">
          <div class="flex justify-between items-center mb-2">
            <h4 class="font-bold text-sm text-text-dark flex items-center gap-1">
              <span class="material-symbols-outlined text-text-gray text-lg">edit_document</span>
              Extracted Markdown Content
            </h4>
            <span *ngIf="selectedDoc()?.status === 'pending'" class="text-[10px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded font-bold uppercase tracking-wider">
              Editable Mode
            </span>
          </div>

          <!-- Edit Mode (Textarea for Pending documents) -->
          <ng-container *ngIf="selectedDoc()?.status === 'pending'; else viewOnlyTpl">
            <textarea [(ngModel)]="docMarkdownEdit"
                      class="w-full flex-1 p-4 border border-ui-border rounded-xl font-mono text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 bg-slate-50/50 leading-relaxed resize-none overflow-y-auto"
                      placeholder="OCR Extracted content markdown...">
            </textarea>
            <div class="mt-3 flex justify-end">
              <button (click)="saveDocEdits()"
                      [disabled]="isActionRunning() || docMarkdownEdit === selectedDoc()?.content_markdown"
                      class="px-4 py-2 bg-primary text-white font-bold rounded-lg text-xs hover:bg-blue-700 transition-colors flex items-center gap-1.5 disabled:opacity-50">
                <span class="material-symbols-outlined text-sm">save</span>
                Save Edits
              </button>
            </div>
          </ng-container>

          <!-- View Only Template (for Approved/Processing/Failed docs) -->
          <ng-template #viewOnlyTpl>
            <div class="w-full flex-1 p-4 border border-ui-border rounded-xl font-mono text-sm bg-slate-50/50 leading-relaxed overflow-y-auto whitespace-pre-wrap select-text selection:bg-blue-100">
              {{ selectedDoc()?.content_markdown || '(No text content extracted)' }}
            </div>
          </ng-template>

        </div>

      </div>

      <div modal-footer class="flex justify-end gap-2 w-full">
        <button (click)="isDetailsModalOpen.set(false)" 
                class="px-4 py-2 text-text-gray font-bold hover:bg-slate-200 rounded-lg text-sm transition-colors">
          Close
        </button>
      </div>
    </app-modal>
  `
})
export class AdminDocumentsComponent implements OnInit {
  private docsService = inject(DocumentsService);
  private alertService = inject(AlertService);

  columns: TableColumn[] = [
    { key: 'display_name', label: 'File Name' },
    { key: 'file_type', label: 'Type' },
    { key: 'file_size_fmt', label: 'Size' },
    { key: 'status', label: 'Doc Status', type: 'badge' },
    { key: 'embedding_status', label: 'Embedding', type: 'badge' },
    { key: 'created_at_fmt', label: 'Ingested At' },
    { key: 'actions', label: 'Manage', type: 'action', actionIcon: 'settings' }
  ];

  filterTabs = [
    { label: 'All', value: 'all' },
    { label: 'Pending Review', value: 'pending' },
    { label: 'Approved', value: 'approved' },
    { label: 'Embedding Failed', value: 'failed' }
  ];

  documents = signal<KBDocument[]>([]);
  stats = signal<KBDocumentStats | null>(null);
  isLoading = signal<boolean>(true);
  isDragging = signal<boolean>(false);
  uploadingFile = signal<File | null>(null);

  // Filter state
  selectedTab = signal<string>('all');

  // Modals status
  isDetailsModalOpen = signal(false);
  selectedDoc = signal<KBDocument | null>(null);
  docMarkdownEdit = '';
  isActionRunning = signal<boolean>(false);

  ngOnInit(): void {
    this.loadStats();
    this.loadDocuments();
  }

  loadStats(): void {
    this.docsService.getDocumentStats().subscribe({
      next: (res) => this.stats.set(res),
      error: (err) => this.alertService.showAlert(err?.error?.detail || 'Failed to load stats', 'danger')
    });
  }

  loadDocuments(): void {
    this.isLoading.set(true);
    let filterVal: string | undefined = this.selectedTab();
    if (filterVal === 'all') {
      filterVal = undefined;
    }

    this.docsService.listDocuments({ skip: 0, limit: 100, status_filter: filterVal }).subscribe({
      next: (res) => {
        const list = Array.isArray(res) ? res : (res.items || []);
        this.documents.set(list);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to load documents list', 'danger');
      }
    });
  }

  data() {
    return this.documents().map(doc => {
      const lastDotIndex = doc.original_filename.lastIndexOf('.');
      const displayName = lastDotIndex !== -1 ? doc.original_filename.substring(0, lastDotIndex) : doc.original_filename;
      return {
        ...doc,
        display_name: displayName,
        file_size_fmt: this.formatBytes(doc.file_size),
        created_at_fmt: new Date(doc.created_at).toLocaleDateString(),
        // Custom presentation of embedding status if null
        embedding_status: doc.embedding_status || 'NOT READY'
      };
    });
  }

  onActionClicked(event: { action: string, row: any }): void {
    this.isLoading.set(true);
    this.docsService.getDocument(event.row.id).subscribe({
      next: (doc) => {
        this.selectedDoc.set(doc);
        this.docMarkdownEdit = doc.content_markdown || '';
        this.isDetailsModalOpen.set(true);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to fetch document details', 'danger');
      }
    });
  }

  // --- Drag and Drop Handlers ---
  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
    if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
      this.handleFile(event.dataTransfer.files[0]);
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.handleFile(input.files[0]);
    }
  }

  handleFile(file: File): void {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext !== 'pdf' && ext !== 'txt') {
      this.alertService.showAlert('Invalid file type. Only PDF and TXT are supported.', 'danger');
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      this.alertService.showAlert('File is too large. Max size is 25MB.', 'danger');
      return;
    }

    this.uploadingFile.set(file);
    this.docsService.uploadDocument(file).subscribe({
      next: (res) => {
        this.uploadingFile.set(null);
        this.alertService.showAlert(`"${file.name}" ingested and text extracted successfully!`);
        this.loadStats();
        this.loadDocuments();
      },
      error: (err) => {
        this.uploadingFile.set(null);
        const errMsg = err?.error?.detail || 'Failed to upload document.';
        this.alertService.showAlert(errMsg, 'danger');
      }
    });
  }

  // --- Modal Action Operations ---
  saveDocEdits(): void {
    const doc = this.selectedDoc();
    if (!doc) return;

    this.isActionRunning.set(true);
    this.docsService.editDocument(doc.id, this.docMarkdownEdit).subscribe({
      next: (updatedDoc) => {
        this.selectedDoc.set(updatedDoc);
        this.isActionRunning.set(false);
        this.alertService.showAlert('Markdown content updated successfully!');
        this.loadDocuments();
      },
      error: (err) => {
        this.isActionRunning.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to save edits.', 'danger');
      }
    });
  }

  approveDoc(): void {
    const doc = this.selectedDoc();
    if (!doc) return;

    this.isActionRunning.set(true);
    this.docsService.approveDocument(doc.id).subscribe({
      next: (res) => {
        this.alertService.showAlert('Document approved! Chunking and indexing process completed.');
        // Refresh detail view
        this.docsService.getDocument(doc.id).subscribe({
          next: (updatedDoc) => {
            this.selectedDoc.set(updatedDoc);
            this.isActionRunning.set(false);
          },
          error: (err) => {
            this.isActionRunning.set(false);
            this.alertService.showAlert(err?.error?.detail || 'Failed to refresh document details.', 'danger');
          }
        });
        this.loadStats();
        this.loadDocuments();
      },
      error: (err) => {
        this.isActionRunning.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to approve document.', 'danger');
      }
    });
  }

  retryDocEmbedding(): void {
    const doc = this.selectedDoc();
    if (!doc) return;

    this.isActionRunning.set(true);
    this.docsService.retryEmbedding(doc.id).subscribe({
      next: (updatedDoc) => {
        this.selectedDoc.set(updatedDoc);
        this.isActionRunning.set(false);
        this.alertService.showAlert('Embedding retry triggered successfully!');
        this.loadStats();
        this.loadDocuments();
      },
      error: (err) => {
        this.isActionRunning.set(false);
        this.alertService.showAlert(err?.error?.detail || 'Failed to retry embedding.', 'danger');
      }
    });
  }

  deleteDoc(): void {
    const doc = this.selectedDoc();
    if (!doc) return;

    if (confirm(`Are you sure you want to delete "${doc.original_filename}"? This will also purge its vector chunks from the database.`)) {
      this.isActionRunning.set(true);
      this.docsService.deleteDocument(doc.id).subscribe({
        next: () => {
          this.isActionRunning.set(false);
          this.isDetailsModalOpen.set(false);
          this.alertService.showAlert('Document deleted successfully.');
          this.loadStats();
          this.loadDocuments();
        },
        error: (err) => {
          this.isActionRunning.set(false);
          this.alertService.showAlert(err?.error?.detail || 'Failed to delete document.', 'danger');
        }
      });
    }
  }

  // --- Helper Methods ---
  formatBytes(bytes: number, decimals = 2) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  }

  getBadgeClass(status: string) {
    const s = status?.toLowerCase() || '';
    if (s === 'approved' || s === 'completed' || s === 'active') return 'bg-emerald-50 text-emerald-700 border-emerald-100';
    if (s === 'pending' || s === 'processing') return 'bg-amber-50 text-amber-700 border-amber-100';
    if (s === 'failed' || s === 'disabled') return 'bg-red-50 text-red-700 border-red-100';
    return 'bg-slate-100 text-slate-600 border-slate-200';
  }
}
