import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, finalize, takeUntil } from 'rxjs/operators';
import { LucideAngularModule } from 'lucide-angular';
import { CompanyUser } from 'src/app/core/models/user.model';
import { AuthService } from 'src/app/core/services/auth.service';
import { UsersService } from 'src/app/core/services/users.service';
import { CustomToastService } from 'src/app/core/services/toast.service';
import { BreadcrumbComponent } from 'src/app/shared/components/breadcrumb/breadcrumb.component';
import { PaginationComponent } from 'src/app/shared/components/pagination/pagination.component';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { SortHeaderComponent } from 'src/app/shared/components/sort-header/sort-header.component';
import { AppDatePipe } from 'src/app/shared/pipes/app-date.pipe';
import { SortState, toggleSort, toOrderByParam } from 'src/app/shared/utils/sort.utils';

@Component({
  selector: 'app-users',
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
  templateUrl: './users.component.html',
  styleUrls: ['./users.component.css']
})
export class UsersComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private searchSubject = new Subject<string>();

  users: CompanyUser[] = [];
  loading = false;

  currentPage = 1;
  pageSize = 10;
  totalUsers = 0;
  totalPages = 0;

  statusFilter: 'ALL' | 'ACTIVE' | 'INACTIVE' = 'ALL';
  searchQuery = '';
  sort: SortState = { field: 'created_on', direction: 'desc' };

  statusDialogOpen = false;
  userToToggle: CompanyUser | null = null;
  togglingStatus = false;

  constructor(
    public authService: AuthService,
    private usersService: UsersService,
    private toastService: CustomToastService
  ) {}

  ngOnInit(): void {
    this.searchSubject.pipe(debounceTime(350), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe(() => {
        this.currentPage = 1;
        this.loadUsers();
      });

    this.loadUsers();
  }

  loadUsers(): void {
    this.loading = true;
    this.usersService.getUsers({
        page: this.currentPage,
        limit: this.pageSize,
        status: this.statusFilter,
        search: this.searchQuery,
        orderBy: toOrderByParam(this.sort)
      })
      .pipe(takeUntil(this.destroy$), finalize(() => (this.loading = false)))
      .subscribe({
        next: res => {
          this.users = res.data || [];
          this.totalUsers = res.total || 0;
          this.totalPages = Math.ceil(this.totalUsers / this.pageSize) || 1;
        }
      });
  }

  setStatusFilter(status: 'ALL' | 'ACTIVE' | 'INACTIVE'): void {
    this.statusFilter = status;
    this.currentPage = 1;
    this.loadUsers();
  }

  onSearchChange(value: string): void {
    this.searchQuery = value;
    this.searchSubject.next(value);
  }

  onSort(field: string): void {
    this.sort = toggleSort(this.sort, field);
    this.currentPage = 1;
    this.loadUsers();
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadUsers();
  }

  onPageSizeChange(size: number): void {
    this.pageSize = size;
    this.currentPage = 1;
    this.loadUsers();
  }

  isSelf(user: CompanyUser): boolean {
    return user.id === this.authService.currentUser?.id;
  }

  getInitials(name?: string | null): string {
    const src = (name || 'U').trim();
    const parts = src.split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return src.slice(0, 2).toUpperCase();
  }

  formatRoleName(user: CompanyUser): string {
    const role = user.roles?.[0];
    if (!role) return 'Unassigned';
    if (role.is_system) {
      return role.name.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    }
    return role.name;
  }

  getScopeBadgeClass(scope?: string): string {
    switch (scope) {
      case 'GLOBAL':
        return 'bg-purple-50 text-purple-700 ring-purple-600/20';
      case 'STORE':
        return 'bg-amber-50 text-amber-700 ring-amber-600/20';
      default:
        return 'bg-blue-50 text-blue-700 ring-blue-600/20';
    }
  }

  openStatusToggle(user: CompanyUser): void {
    if (this.isSelf(user)) return;
    this.userToToggle = user;
    this.statusDialogOpen = true;
  }

  confirmStatusToggle(): void {
    if (!this.userToToggle || this.togglingStatus) return;
    const target = this.userToToggle;
    const nextActive = !target.active;

    this.togglingStatus = true;
    this.usersService.updateUserStatus(target.id, nextActive)
      .pipe(takeUntil(this.destroy$), finalize(() => (this.togglingStatus = false)))
      .subscribe({
        next: res => {
          this.toastService.success(res?.message || `${target.name} is now ${nextActive ? 'Active' : 'Inactive'}`);
          this.statusDialogOpen = false;
          this.userToToggle = null;
          this.loadUsers();
        }
      });
  }

  cancelStatusToggle(): void {
    if (!this.togglingStatus) {
      this.statusDialogOpen = false;
      this.userToToggle = null;
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
