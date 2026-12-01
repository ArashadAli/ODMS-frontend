import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, finalize, takeUntil } from 'rxjs/operators';
import { LucideAngularModule } from 'lucide-angular';
import { Company } from 'src/app/core/models/company.model';
import { AuthService } from 'src/app/core/services/auth.service';
import { CompaniesService } from 'src/app/core/services/companies.service';
import { CustomToastService } from 'src/app/core/services/toast.service';
import { BreadcrumbComponent } from 'src/app/shared/components/breadcrumb/breadcrumb.component';
import { PaginationComponent } from 'src/app/shared/components/pagination/pagination.component';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { CompanyDrawerComponent } from './company-drawer/company-drawer.component';

@Component({
  selector: 'app-companies',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    LucideAngularModule,
    BreadcrumbComponent,
    PaginationComponent,
    ConfirmationDialogComponent,
    CompanyDrawerComponent
  ],
  templateUrl: './companies.component.html'
})
export class CompaniesComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private searchSubject = new Subject<string>();

  companies: Company[] = [];
  loading = false;
  currentPage = 1;
  pageSize = 10;
  totalCompanies = 0;
  totalPages = 0;

  statusFilter: 'ALL' | 'ACTIVE' | 'INACTIVE' = 'ALL';
  searchQuery = '';

  drawerOpen = false;
  drawerMode: 'create' | 'edit' = 'create';
  selectedCompany: Company | null = null;

  viewModalOpen = false;
  viewingCompany: Company | null = null;
  loadingView = false;

  statusDialogOpen = false;
  companyToToggle: Company | null = null;
  togglingStatus = false;

  constructor(
    public authService: AuthService,
    private companiesService: CompaniesService,
    private toastService: CustomToastService
  ) {}

  ngOnInit(): void {
    this.searchSubject
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe(() => {
        this.currentPage = 1;
        this.loadCompanies();
      });

    this.loadCompanies();
  }

  loadCompanies(): void {
    this.loading = true;
    this.companiesService
      .getCompanies({
        page: this.currentPage,
        limit: this.pageSize,
        status: this.statusFilter,
        search: this.searchQuery
      })
      .pipe(takeUntil(this.destroy$), finalize(() => (this.loading = false)))
      .subscribe({
        next: res => {
          this.companies = res.data || [];
          this.totalCompanies = res.total || 0;
          this.totalPages = Math.ceil(this.totalCompanies / this.pageSize) || 1;
        }
      });
  }

  setStatusFilter(status: 'ALL' | 'ACTIVE' | 'INACTIVE'): void {
    this.statusFilter = status;
    this.currentPage = 1;
    this.loadCompanies();
  }

  onSearchChange(value: string): void {
    this.searchQuery = value;
    this.searchSubject.next(value);
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadCompanies();
  }

  onPageSizeChange(size: number): void {
    this.pageSize = size;
    this.currentPage = 1;
    this.loadCompanies();
  }

  openCreateDrawer(): void {
    this.drawerMode = 'create';
    this.selectedCompany = null;
    this.drawerOpen = true;
  }

  openEditDrawer(company: Company): void {
    this.drawerMode = 'edit';
    this.selectedCompany = company;
    this.drawerOpen = true;
  }

  closeDrawer(): void {
    this.drawerOpen = false;
    this.selectedCompany = null;
  }

  onSaved(): void {
    this.loadCompanies();
  }

  openViewModal(company: Company): void {
    this.viewModalOpen = true;
    this.viewingCompany = company;
    this.loadingView = true;
    this.companiesService
      .getCompanyById(company.id)
      .pipe(takeUntil(this.destroy$), finalize(() => (this.loadingView = false)))
      .subscribe({
        next: fresh => {
          this.viewingCompany = fresh;
        }
      });
  }

  closeViewModal(): void {
    this.viewModalOpen = false;
    this.viewingCompany = null;
  }

  openStatusToggle(company: Company): void {
    this.companyToToggle = company;
    this.statusDialogOpen = true;
  }

  confirmStatusToggle(): void {
    if (!this.companyToToggle || this.togglingStatus) return;
    const target = this.companyToToggle;
    const nextStatus = target.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';

    this.togglingStatus = true;
    this.companiesService
      .updateCompanyStatus(target.id, nextStatus)
      .pipe(takeUntil(this.destroy$), finalize(() => (this.togglingStatus = false)))
      .subscribe({
        next: res => {
          this.toastService.success(res.message || `${target.name} is now ${nextStatus}`);
          this.statusDialogOpen = false;
          this.companyToToggle = null;
          this.loadCompanies();
        }
      });
  }

  cancelStatusToggle(): void {
    if (!this.togglingStatus) {
      this.statusDialogOpen = false;
      this.companyToToggle = null;
    }
  }

  formatDate(date?: string): string {
    if (!date) return '—';
    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
