import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { forkJoin, of, Subject } from 'rxjs';
import { catchError, finalize, takeUntil } from 'rxjs/operators';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from 'src/app/core/services/auth.service';
import { CompaniesService } from 'src/app/core/services/companies.service';
import { AuditLogsService } from 'src/app/core/services/audit-logs.service';
import { Company, MonthlyTrendPoint } from 'src/app/core/models/company.model';
import { AuditLog } from 'src/app/core/models/audit-log.model';
import { CompanyDrawerComponent } from '../companies/company-drawer/company-drawer.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, LucideAngularModule, CompanyDrawerComponent],
  templateUrl: './dashboard.component.html'
})
export class DashboardComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  loading = false;
  loadingTrend = false;

  totalCompanies = 0;
  activeCompanies = 0;
  inactiveCompanies = 0;

  currentMonthLabel = new Date().toLocaleString('en-US', { month: 'short' });
  currentMonthNumber = new Date().getMonth() + 1;
  currentYear = new Date().getFullYear();
  currentMonthCount = 0;

  selectedYear = new Date().getFullYear();
  availableYears: number[] = [new Date().getFullYear()];
  monthlyTrend: MonthlyTrendPoint[] = [];

  recentCompanies: Company[] = [];
  recentLogs: AuditLog[] = [];

  onboardDrawerOpen = false;

  constructor(
    public authService: AuthService,
    private companiesService: CompaniesService,
    private auditLogsService: AuditLogsService
  ) {}

  ngOnInit(): void {
    this.loadDashboard();
  }

  get firstName(): string {
    const name = this.authService.currentUser?.name || 'Admin';
    return name.split(' ')[0];
  }

  get maxMonthlyCount(): number {
    const max = Math.max(...this.monthlyTrend.map(m => m.count), 0);
    return max > 0 ? max : 1;
  }

  getBarHeight(count: number): number {
    if (count <= 0) return 6;
    return Math.max(14, Math.round((count / this.maxMonthlyCount) * 140));
  }

  isCurrentMonthBar(point: MonthlyTrendPoint): boolean {
    return this.selectedYear === this.currentYear && point.month === this.currentMonthNumber;
  }

  loadDashboard(): void {
    this.loading = true;
    if (this.authService.isSuperAdmin) {
      forkJoin({
        stats: this.companiesService.getCompanyStats(this.selectedYear).pipe(catchError(() => of(null))),
        recentCompanies: this.companiesService.getCompanies({ page: 1, limit: 5 }).pipe(catchError(() => of({ success: true, data: [], total: 0 }))),
        recentLogs: this.auditLogsService.getLogs({ page: 1, limit: 5 }).pipe(catchError(() => of({ success: true, data: [], total: 0 })))
      })
        .pipe(takeUntil(this.destroy$), finalize(() => (this.loading = false)))
        .subscribe(res => {
          if (res.stats?.data) {
            this.applyStats(res.stats.data);
          }
          this.recentCompanies = res.recentCompanies.data || [];
          this.recentLogs = res.recentLogs.data || [];
        });
    } else {
      this.auditLogsService
        .getLogs({ page: 1, limit: 5 })
        .pipe(
          catchError(() => of({ success: true, data: [], total: 0 })),
          takeUntil(this.destroy$),
          finalize(() => (this.loading = false))
        )
        .subscribe(res => {
          this.recentLogs = res.data || [];
        });
    }
  }

  onYearChange(year: number | string): void {
    this.selectedYear = Number(year);
    this.loadingTrend = true;
    this.companiesService
      .getCompanyStats(this.selectedYear)
      .pipe(takeUntil(this.destroy$), finalize(() => (this.loadingTrend = false)))
      .subscribe({
        next: res => {
          if (res?.data) {
            this.applyStats(res.data);
          }
        }
      });
  }

  private applyStats(data: any): void {
    this.totalCompanies = data.total ?? 0;
    this.activeCompanies = data.active ?? 0;
    this.inactiveCompanies = data.inactive ?? 0;
    if (data.current_month) {
      this.currentMonthLabel = data.current_month.label;
      this.currentMonthNumber = data.current_month.month;
      this.currentYear = data.current_month.year;
      this.currentMonthCount = data.current_month.count ?? 0;
    }
    this.selectedYear = data.selected_year ?? this.currentYear;
    this.availableYears = data.available_years?.length ? data.available_years : [this.currentYear];
    this.monthlyTrend = data.monthly_trend || [];
  }

  formatDate(date?: string): string {
    if (!date) return '—';
    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  formatDateTime(date?: string): string {
    if (!date) return '—';
    return new Date(date).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
