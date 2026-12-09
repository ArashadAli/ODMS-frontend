import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin, of, Subject } from 'rxjs';
import { catchError, debounceTime, distinctUntilChanged, finalize, takeUntil } from 'rxjs/operators';
import { LucideAngularModule } from 'lucide-angular';
import { PermissionItem, RoleItem } from 'src/app/core/models/role.model';
import { AuthService } from 'src/app/core/services/auth.service';
import { RolesService } from 'src/app/core/services/roles.service';
import { CustomToastService } from 'src/app/core/services/toast.service';
import { BreadcrumbComponent } from 'src/app/shared/components/breadcrumb/breadcrumb.component';
import { PaginationComponent } from 'src/app/shared/components/pagination/pagination.component';
import { ConfirmationDialogComponent } from 'src/app/shared/components/confirmation-dialog/confirmation-dialog.component';
import { RoleDrawerComponent } from './role-drawer/role-drawer.component';

@Component({
  selector: 'app-roles',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    LucideAngularModule,
    BreadcrumbComponent,
    PaginationComponent,
    ConfirmationDialogComponent,
    RoleDrawerComponent
  ],
  templateUrl: './roles.component.html',
  styleUrls: ['./roles.component.css']
})
export class RolesComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private searchSubject = new Subject<string>();

  roles: RoleItem[] = [];
  availablePermissions: PermissionItem[] = [];
  roleUserCounts: Record<string, number> = {};
  loading = false;

  currentPage = 1;
  pageSize = 10;
  totalRoles = 0;
  totalPages = 0;

  scopeFilter: 'ALL' | 'COMPANY' | 'STORE' = 'ALL';
  searchQuery = '';

  drawerOpen = false;
  drawerMode: 'create' | 'edit' | 'view' = 'create';
  selectedRole: RoleItem | null = null;

  deleteDialogOpen = false;
  roleToDelete: RoleItem | null = null;
  deleting = false;

  constructor(
    public authService: AuthService,
    private rolesService: RolesService,
    private toastService: CustomToastService
  ) {}

  get isCompanyAdmin(): boolean {
    return this.authService.currentUser?.role?.name === 'company_admin';
  }

  ngOnInit(): void {
    this.searchSubject
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe(() => {
        this.currentPage = 1;
        this.loadRoles();
      });

    this.loadInitialData();
  }

  loadInitialData(): void {
    this.loading = true;
    forkJoin({
      roles: this.rolesService
        .getRoles({
          page: this.currentPage,
          limit: this.pageSize,
          scope: this.scopeFilter,
          search: this.searchQuery,
          orderBy: 'name'
        })
        .pipe(catchError(() => of({ success: true, data: [], total: 0 }))),
      permissions: this.rolesService
        .getPermissions()
        .pipe(catchError(() => of({ success: true, data: [], total: 0 }))),
      counts: this.rolesService.getRoleUserCounts()
    })
      .pipe(takeUntil(this.destroy$), finalize(() => (this.loading = false)))
      .subscribe(res => {
        this.roles = res.roles.data || [];
        this.totalRoles = res.roles.total || 0;
        this.totalPages = Math.ceil(this.totalRoles / this.pageSize) || 1;
        this.availablePermissions = res.permissions.data || [];
        this.roleUserCounts = res.counts.data || {};
      });
  }

  loadRoles(): void {
    this.loading = true;
    forkJoin({
      roles: this.rolesService
        .getRoles({
          page: this.currentPage,
          limit: this.pageSize,
          scope: this.scopeFilter,
          search: this.searchQuery,
          orderBy: 'name'
        })
        .pipe(catchError(() => of({ success: true, data: [], total: 0 }))),
      counts: this.rolesService.getRoleUserCounts()
    })
      .pipe(takeUntil(this.destroy$), finalize(() => (this.loading = false)))
      .subscribe(res => {
        this.roles = res.roles.data || [];
        this.totalRoles = res.roles.total || 0;
        this.totalPages = Math.ceil(this.totalRoles / this.pageSize) || 1;
        this.roleUserCounts = res.counts.data || {};
      });
  }

  setScopeFilter(scope: 'ALL' | 'COMPANY' | 'STORE'): void {
    this.scopeFilter = scope;
    this.currentPage = 1;
    this.loadRoles();
  }

  onSearchChange(value: string): void {
    this.searchQuery = value;
    this.searchSubject.next(value);
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadRoles();
  }

  onPageSizeChange(size: number): void {
    this.pageSize = size;
    this.currentPage = 1;
    this.loadRoles();
  }

  getUserCount(roleId: string): number {
    return this.roleUserCounts[roleId] || 0;
  }

  openCreateDrawer(): void {
    this.drawerMode = 'create';
    this.selectedRole = null;
    this.drawerOpen = true;
  }

  openEditDrawer(role: RoleItem): void {
    this.drawerMode = 'edit';
    this.selectedRole = role;
    this.drawerOpen = true;
  }

  openViewDrawer(role: RoleItem): void {
    this.drawerMode = 'view';
    this.selectedRole = role;
    this.drawerOpen = true;
  }

  closeDrawer(): void {
    this.drawerOpen = false;
    this.selectedRole = null;
  }

  onSaved(): void {
    this.loadRoles();
  }

  openDeleteDialog(role: RoleItem): void {
    this.roleToDelete = role;
    this.deleteDialogOpen = true;
  }

  confirmDelete(): void {
    if (!this.roleToDelete || this.deleting) return;
    const target = this.roleToDelete;
    this.deleting = true;

    this.rolesService
      .deleteRole(target.id)
      .pipe(takeUntil(this.destroy$), finalize(() => (this.deleting = false)))
      .subscribe({
        next: res => {
          this.toastService.success(res?.message || `Role "${target.name}" deleted`);
          this.deleteDialogOpen = false;
          this.roleToDelete = null;
          this.loadRoles();
        },
        error: err => {
          // console.error("error in delete role : ", err)
        }
      });
  }

  cancelDelete(): void {
    if (!this.deleting) {
      this.deleteDialogOpen = false;
      this.roleToDelete = null;
    }
  }

  formatRoleName(name: string): string {
    return (name || '').split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  }

  getScopeBadgeClass(scope: string): string {
    switch (scope) {
      case 'GLOBAL':
        return 'bg-purple-50 text-purple-700 ring-purple-600/20';
      case 'STORE':
        return 'bg-amber-50 text-amber-700 ring-amber-600/20';
      default:
        return 'bg-blue-50 text-blue-700 ring-blue-600/20';
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
