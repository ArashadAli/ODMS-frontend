import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, finalize, takeUntil } from 'rxjs/operators';
import { LucideAngularModule } from 'lucide-angular';
import { StoreItem } from 'src/app/core/models/store.model';
import { AuthService } from 'src/app/core/services/auth.service';
import { StoresService } from 'src/app/core/services/stores.service';
import { CustomToastService } from 'src/app/core/services/toast.service';
import { BreadcrumbComponent } from 'src/app/shared/components/breadcrumb/breadcrumb.component';
import { PaginationComponent } from 'src/app/shared/components/pagination/pagination.component';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { SortHeaderComponent } from 'src/app/shared/components/sort-header/sort-header.component';
import { AppDatePipe } from 'src/app/shared/pipes/app-date.pipe';
import { SortState, toggleSort, toOrderByParam } from 'src/app/shared/utils/sort.utils';

@Component({
  selector: 'app-stores',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    LucideAngularModule,
    BreadcrumbComponent,
    PaginationComponent,
    ConfirmationDialogComponent,
    SortHeaderComponent,
    AppDatePipe
  ],
  templateUrl: './stores.component.html',
  styleUrls: ['./stores.component.css']
})
export class StoresComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private searchSubject = new Subject<string>();

  stores: StoreItem[] = [];
  loading = false;

  currentPage = 1;
  pageSize = 10;
  totalStores = 0;
  totalPages = 0;

  statusFilter: 'ALL' | 'ACTIVE' | 'INACTIVE' = 'ALL';
  searchQuery = '';
  sort: SortState = { field: 'created_on', direction: 'desc' };

  statusDialogOpen = false;
  storeToToggle: StoreItem | null = null;
  togglingStatus = false;

  constructor(
    public authService: AuthService,
    private storesService: StoresService,
    private toastService: CustomToastService
  ) {}

  get canCreateStore(): boolean {
    return (
      this.authService.hasPermission('add_store') &&
      this.authService.currentUser?.role?.scope === 'COMPANY'
    );
  }

  ngOnInit(): void {
    this.searchSubject
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe(() => {
        this.currentPage = 1;
        this.loadStores();
      });

    this.loadStores();
  }

  loadStores(): void {
    this.loading = true;
    this.storesService
      .getStores({
        page: this.currentPage,
        limit: this.pageSize,
        status: this.statusFilter,
        search: this.searchQuery,
        orderBy: toOrderByParam(this.sort)
      })
      .pipe(takeUntil(this.destroy$), finalize(() => (this.loading = false)))
      .subscribe({
        next: res => {
          this.stores = res.data || [];
          this.totalStores = res.total || 0;
          this.totalPages = Math.ceil(this.totalStores / this.pageSize) || 1;
        }
      });
  }

  setStatusFilter(status: 'ALL' | 'ACTIVE' | 'INACTIVE'): void {
    this.statusFilter = status;
    this.currentPage = 1;
    this.loadStores();
  }

  onSearchChange(value: string): void {
    this.searchQuery = value;
    this.searchSubject.next(value);
  }

  onSort(field: string): void {
    this.sort = toggleSort(this.sort, field);
    this.currentPage = 1;
    this.loadStores();
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadStores();
  }

  onPageSizeChange(size: number): void {
    this.pageSize = size;
    this.currentPage = 1;
    this.loadStores();
  }

  openStatusToggle(store: StoreItem): void {
    this.storeToToggle = store;
    this.statusDialogOpen = true;
  }

  confirmStatusToggle(): void {
    if (!this.storeToToggle || this.togglingStatus) return;
    const target = this.storeToToggle;
    const nextActive = !target.is_active;

    this.togglingStatus = true;
    this.storesService
      .updateStoreStatus(target.id, nextActive)
      .pipe(takeUntil(this.destroy$), finalize(() => (this.togglingStatus = false)))
      .subscribe({
        next: res => {
          this.toastService.success(res?.message || `${target.name} is now ${nextActive ? 'Active' : 'Inactive'}`);
          this.statusDialogOpen = false;
          this.storeToToggle = null;
          this.loadStores();
        }
      });
  }

  cancelStatusToggle(): void {
    if (!this.togglingStatus) {
      this.statusDialogOpen = false;
      this.storeToToggle = null;
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
