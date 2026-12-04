import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, finalize, takeUntil } from 'rxjs/operators';
import { LucideAngularModule } from 'lucide-angular';
import { AuditLog } from 'src/app/core/models/audit-log.model';
import { AuthService } from 'src/app/core/services/auth.service';
import { AuditLogsService } from 'src/app/core/services/audit-logs.service';
import { BreadcrumbComponent } from 'src/app/shared/components/breadcrumb/breadcrumb.component';
import { PaginationComponent } from 'src/app/shared/components/pagination/pagination.component';
import { AppDatePipe } from 'src/app/shared/pipes/app-date.pipe';
import { SortHeaderComponent } from 'src/app/shared/components/sort-header/sort-header.component';
import { SortState, toggleSort, toOrderByParam } from 'src/app/shared/utils/sort.utils';

@Component({
  selector: 'app-audit-logs',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    LucideAngularModule,
    BreadcrumbComponent,
    PaginationComponent,
    AppDatePipe,
    SortHeaderComponent
  ],
  templateUrl: './audit-logs.component.html'
})
export class AuditLogsComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private searchSubject = new Subject<string>();

  logs: AuditLog[] = [];
  loading = false;
  currentPage = 1;
  pageSize = 10;
  totalLogs = 0;
  totalPages = 0;

  outcomeFilter: 'ALL' | 'SUCCESS' | 'FAILED' = 'ALL';
  searchQuery = '';
  sort: SortState = { field: 'created_on', direction: 'desc' };
  expandedLogId: string | null = null;

  constructor(
    public authService: AuthService,
    private auditLogsService: AuditLogsService
  ) {}

  ngOnInit(): void {
    this.searchSubject
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe(() => {
        this.currentPage = 1;
        this.loadLogs();
      });

    this.loadLogs();
  }

  loadLogs(): void {
    this.loading = true;
    this.auditLogsService
      .getLogs({
        page: this.currentPage,
        limit: this.pageSize,
        outcome: this.outcomeFilter,
        search: this.searchQuery,
        orderBy: toOrderByParam(this.sort)
      })
      .pipe(takeUntil(this.destroy$), finalize(() => (this.loading = false)))
      .subscribe({
        next: res => {
          this.logs = res.data || [];
          this.totalLogs = res.total || 0;
          this.totalPages = Math.ceil(this.totalLogs / this.pageSize) || 1;
        }
      });
  }

  setOutcomeFilter(outcome: 'ALL' | 'SUCCESS' | 'FAILED'): void {
    this.outcomeFilter = outcome;
    this.currentPage = 1;
    this.expandedLogId = null;
    this.loadLogs();
  }

  onSearchChange(value: string): void {
    this.searchQuery = value;
    this.searchSubject.next(value);
  }

  onSort(field: string): void {
    this.sort = toggleSort(this.sort, field);
    this.currentPage = 1;
    this.expandedLogId = null;
    this.loadLogs();
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.expandedLogId = null;
    this.loadLogs();
  }

  onPageSizeChange(size: number): void {
    this.pageSize = size;
    this.currentPage = 1;
    this.expandedLogId = null;
    this.loadLogs();
  }

  toggleExpand(id: string): void {
    this.expandedLogId = this.expandedLogId === id ? null : id;
  }

  getStageBadgeClass(stage: string): string {
    switch (stage) {
      case 'SCHEMA_VALIDATION':
        return 'bg-amber-50 text-amber-700 ring-amber-600/20';
      case 'BUSINESS_RULE':
        return 'bg-violet-50 text-violet-700 ring-violet-600/20';
      case 'AUTH_OR_PERMISSION':
      case 'DATABASE':
        return 'bg-rose-50 text-jred ring-jred/20';
      default:
        return 'bg-slate-100 text-slate-600 ring-slate-500/20';
    }
  }

  prettyPayload(payload: any): string {
    try {
      return JSON.stringify(payload || {}, null, 2);
    } catch {
      return '{}';
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
