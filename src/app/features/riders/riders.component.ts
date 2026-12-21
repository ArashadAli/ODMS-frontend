import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, finalize, takeUntil } from 'rxjs/operators';
import { LucideAngularModule } from 'lucide-angular';
import { RiderItem } from 'src/app/core/models/rider.model';
import { AuthService } from 'src/app/core/services/auth.service';
import { RidersService } from 'src/app/core/services/riders.service';
import { CustomToastService } from 'src/app/core/services/toast.service';
import { BreadcrumbComponent } from 'src/app/shared/components/breadcrumb/breadcrumb.component';
import { PaginationComponent } from 'src/app/shared/components/pagination/pagination.component';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { SortHeaderComponent } from 'src/app/shared/components/sort-header/sort-header.component';
import { AppDatePipe } from 'src/app/shared/pipes/app-date.pipe';
import { InitialsPipe } from 'src/app/shared/pipes/initials.pipe';
import { formatLabel } from 'src/app/shared/utils/format.utils';
import { SortState, toggleSort, toOrderByParam } from 'src/app/shared/utils/sort.utils';

@Component({
  selector: 'app-riders',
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
    AppDatePipe,
    InitialsPipe
  ],
  templateUrl: './riders.component.html',
  styleUrls: ['./riders.component.css']
})
export class RidersComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private searchSubject = new Subject<string>();

  riders: RiderItem[] = [];
  loading = false;

  currentPage = 1;
  pageSize = 10;
  totalRiders = 0;
  totalPages = 0;

  statusFilter: 'ALL' | 'ACTIVE' | 'INACTIVE' = 'ALL';
  searchQuery = '';
  sort: SortState = { field: 'created_on', direction: 'desc' };

  statusDialogOpen = false;
  riderToToggle: RiderItem | null = null;
  togglingStatus = false;

  readonly formatLabel = formatLabel;

  constructor(
    public authService: AuthService,
    private ridersService: RidersService,
    private toastService: CustomToastService
  ) {}

  get isStoreScope(): boolean {
    return this.authService.currentUser?.role?.scope === 'STORE';
  }

  ngOnInit(): void {
    this.searchSubject
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe(() => {
        this.currentPage = 1;
        this.loadRiders();
      });

    this.loadRiders();
  }

  loadRiders(): void {
    this.loading = true;
    this.ridersService
      .getRiders({
        page: this.currentPage,
        limit: this.pageSize,
        status: this.statusFilter,
        search: this.searchQuery,
        orderBy: toOrderByParam(this.sort)
      })
      .pipe(takeUntil(this.destroy$), finalize(() => (this.loading = false)))
      .subscribe({
        next: res => {
          this.riders = res.data || [];
          this.totalRiders = res.total || 0;
          this.totalPages = Math.ceil(this.totalRiders / this.pageSize) || 1;
        }
      });
  }

  setStatusFilter(status: 'ALL' | 'ACTIVE' | 'INACTIVE'): void {
    this.statusFilter = status;
    this.currentPage = 1;
    this.loadRiders();
  }

  onSearchChange(value: string): void {
    this.searchQuery = value;
    this.searchSubject.next(value);
  }

  onSort(field: string): void {
    this.sort = toggleSort(this.sort, field);
    this.currentPage = 1;
    this.loadRiders();
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadRiders();
  }

  onPageSizeChange(size: number): void {
    this.pageSize = size;
    this.currentPage = 1;
    this.loadRiders();
  }

  isOpenRider(rider: RiderItem): boolean {
    return !(rider.stores && rider.stores.length > 0);
  }

  canEditRider(rider: RiderItem): boolean {
    if (!this.authService.hasPermission('change_rider')) return false;
    if (this.isStoreScope && this.isOpenRider(rider)) return false;
    return true;
  }

  canToggleRiderStatus(rider: RiderItem): boolean {
    if (!this.authService.hasPermission('change_rider_status')) return false;
    if (this.isStoreScope && this.isOpenRider(rider)) return false;
    return true;
  }

  openStatusToggle(rider: RiderItem): void {
    if (!this.canToggleRiderStatus(rider)) return;
    this.riderToToggle = rider;
    this.statusDialogOpen = true;
  }

  confirmStatusToggle(): void {
    if (!this.riderToToggle || this.togglingStatus) return;
    const target = this.riderToToggle;
    const nextActive = !target.is_active;

    this.togglingStatus = true;
    this.ridersService
      .updateRiderStatus(target.id, nextActive)
      .pipe(takeUntil(this.destroy$), finalize(() => (this.togglingStatus = false)))
      .subscribe({
        next: res => {
          this.toastService.success(res?.message || `${target.name} is now ${nextActive ? 'Active' : 'Inactive'}`);
          this.statusDialogOpen = false;
          this.riderToToggle = null;
          this.loadRiders();
        }
      });
  }

  cancelStatusToggle(): void {
    if (!this.togglingStatus) {
      this.statusDialogOpen = false;
      this.riderToToggle = null;
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
