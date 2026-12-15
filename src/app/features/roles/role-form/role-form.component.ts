import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { forkJoin, of, Subject } from 'rxjs';
import { catchError, finalize, takeUntil } from 'rxjs/operators';
import { LucideAngularModule } from 'lucide-angular';
import { PermissionItem, RoleItem } from 'src/app/core/models/role.model';
import { RolesService } from 'src/app/core/services/roles.service';
import { CustomToastService } from 'src/app/core/services/toast.service';
import { BreadcrumbComponent } from 'src/app/shared/components/breadcrumb/breadcrumb.component';
import { RoleNamePipe } from 'src/app/shared/pipes/role-name.pipe';
import { formatApiError } from 'src/app/shared/utils/error.utils';
import { formatLabel } from 'src/app/shared/utils/format.utils';

export type CrudColumnKey = 'create' | 'read' | 'update' | 'deactivate';
export interface CrudColumnDef {
  key: CrudColumnKey;
  label: string;
}

export interface ModulePermissionRow {
  module: string;
  label: string;
  create?: PermissionItem;
  read?: PermissionItem;
  update?: PermissionItem;
  deactivate?: PermissionItem;
  bundled: PermissionItem[];
}

@Component({
  selector: 'app-role-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, LucideAngularModule, BreadcrumbComponent, RoleNamePipe],
  templateUrl: './role-form.component.html',
  styleUrls: ['./role-form.component.css']
})
export class RoleFormComponent implements OnInit, OnDestroy {
  mode: 'create' | 'edit' | 'view' = 'create';
  roleId: string | null = null;
  role: RoleItem | null = null;

  form!: FormGroup;
  loadingData = false;
  saving = false;
  errorMessage = '';
  permissionError = '';

  readonly crudColumns: CrudColumnDef[] = [
    { key: 'create', label: 'Create' },
    { key: 'read', label: 'Read' },
    { key: 'update', label: 'Update' },
    { key: 'deactivate', label: 'Deactivate' }
  ];

  rows: ModulePermissionRow[] = [];
  selectedIds = new Set<string>();

  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private rolesService: RolesService,
    private toastService: CustomToastService
  ) {}

  get isReadOnly(): boolean {
    return this.mode === 'view' || !!this.role?.is_system;
  }

  get totalCrudSlots(): number {
    return this.rows.reduce((sum, row) => sum + this.getRowPermissions(row).length, 0);
  }

  get selectedCrudCount(): number {
    return this.rows.reduce((sum, row) => sum + this.getRowPermissions(row).filter(p => this.selectedIds.has(p.id)).length,0);
  }

  ngOnInit(): void {
    this.roleId = this.route.snapshot.paramMap.get('id');
    const routeMode = this.route.snapshot.data['mode'] as 'create' | 'edit' | 'view' | undefined;
    this.mode = routeMode || (this.roleId ? 'edit' : 'create');

    this.form = this.fb.group({
      name: [{ value: '', disabled: this.mode === 'view' },[Validators.required, Validators.minLength(2), Validators.maxLength(80), Validators.pattern(/\S/)]],
      description: [{ value: '', disabled: this.mode === 'view' },[Validators.maxLength(255)]],
      scope: [{ value: 'COMPANY', disabled: this.mode === 'view' },[Validators.required]]
    });
    this.loadInitialData();
  }

  private loadInitialData(): void {
    this.loadingData = true;
    const role$ = this.roleId ? this.rolesService.getRoleById(this.roleId).pipe(catchError(() => of(null))) : of(null);
    forkJoin({
      permissions: this.rolesService.getPermissions().pipe(
        catchError(() => of({ success: true, data: [], total: 0 }))
      ),
      role: role$
    })
      .pipe(takeUntil(this.destroy$), finalize(() => (this.loadingData = false)))
      .subscribe(res => {
        if (this.roleId && !res.role) {
          this.toastService.error('Role not found');
          this.router.navigate(['/roles']);
          return;
        }

        this.role = res.role;
        const availablePermissions = res.permissions.data || [];
        const source = availablePermissions.length ? availablePermissions : (this.role?.permissions || []);
        this.buildMatrixRows(source);
        if (this.role) {
          const initialScope = this.role.scope === 'STORE' ? 'STORE' : 'COMPANY';
          this.form.patchValue({
            name: this.role.name || '',
            description: this.role.description || '',
            scope: initialScope
          });
          if (this.isReadOnly) {
            this.form.disable();
          }
          (this.role.permissions || []).forEach(p => this.selectedIds.add(p.id));
        }
      });
  }

  private buildMatrixRows(permissions: PermissionItem[]): void {
    const map = new Map<string, ModulePermissionRow>();

    for (const perm of permissions) {
      const mod = (perm.module || 'general').toLowerCase();
      if (!map.has(mod)) {
        map.set(mod, {
          module: mod,
          label: formatLabel(mod),
          bundled: []
        });
      }
      const row = map.get(mod)!;
      switch (perm.action) {
        case 'add':
          row.create = perm;
          break;
        case 'view':
          row.read = perm;
          break;
        case 'change':
          row.update = perm;
          break;
        case 'change_status':
          row.deactivate = perm;
          break;
        default:
          row.bundled.push(perm);
          break;
      }
    }

    const order = ['dashboard', 'role', 'user', 'store', 'rider', 'order', 'log', 'company'];
    this.rows = Array.from(map.values()).sort((a, b) => {
      const ia = order.indexOf(a.module);
      const ib = order.indexOf(b.module);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  }

  isInvalid(controlName: string): boolean {
    const c = this.form.get(controlName);
    return !!(c && c.invalid && (c.dirty || c.touched));
  }

  getRowPermissions(row: ModulePermissionRow): PermissionItem[] {
    return [row.create, row.read, row.update, row.deactivate].filter((p): p is PermissionItem => !!p);
  }

  getColumnPermissions(col: CrudColumnKey): PermissionItem[] {
    return this.rows.map(row => row[col]).filter((p): p is PermissionItem => !!p);
  }

  isSelected(perm?: PermissionItem): boolean {
    return !!(perm && this.selectedIds.has(perm.id));
  }

  toggleCell(perm?: PermissionItem): void {
    if (this.isReadOnly || !perm) return;
    if (this.selectedIds.has(perm.id)) {
      this.selectedIds.delete(perm.id);
    } else {
      this.selectedIds.add(perm.id);
    }
    this.permissionError = '';
  }

  isColumnAllSelected(col: CrudColumnKey): boolean {
    const perms = this.getColumnPermissions(col);
    return perms.length > 0 && perms.every(p => this.selectedIds.has(p.id));
  }

  isColumnPartiallySelected(col: CrudColumnKey): boolean {
    const perms = this.getColumnPermissions(col);
    const count = perms.filter(p => this.selectedIds.has(p.id)).length;
    return count > 0 && count < perms.length;
  }

  toggleColumn(col: CrudColumnKey): void {
    if (this.isReadOnly) return;
    const perms = this.getColumnPermissions(col);
    const selectAll = !this.isColumnAllSelected(col);
    for (const p of perms) {
      if (selectAll) {
        this.selectedIds.add(p.id);
      } else {
        this.selectedIds.delete(p.id);
      }
    }
    this.permissionError = '';
  }

  isRowAllSelected(row: ModulePermissionRow): boolean {
    const perms = this.getRowPermissions(row);
    return perms.length > 0 && perms.every(p => this.selectedIds.has(p.id));
  }

  isRowPartiallySelected(row: ModulePermissionRow): boolean {
    const perms = this.getRowPermissions(row);
    const count = perms.filter(p => this.selectedIds.has(p.id)).length;
    return count > 0 && count < perms.length;
  }

  toggleRow(row: ModulePermissionRow): void {
    if (this.isReadOnly) return;
    const perms = this.getRowPermissions(row);
    const selectAll = !this.isRowAllSelected(row);
    for (const p of perms) {
      if (selectAll) {
        this.selectedIds.add(p.id);
      } else {
        this.selectedIds.delete(p.id);
      }
    }
    this.permissionError = '';
  }

  private buildFinalPermissionIds(): string[] {
    const finalIds = new Set<string>();
    for (const row of this.rows) {
      for (const perm of this.getRowPermissions(row)) {
        if (this.selectedIds.has(perm.id)) {
          finalIds.add(perm.id);
        }
      }
      // Auto-bundle assign/map permissions when Create or Update is granted on that module
      const hasCreateOrUpdate = (row.create && this.selectedIds.has(row.create.id)) || (row.update && this.selectedIds.has(row.update.id));
      if (hasCreateOrUpdate) {
        for (const bundledPerm of row.bundled) {
          finalIds.add(bundledPerm.id);
        }
      }
    }
    return Array.from(finalIds);
  }

  resetForm(): void {
    this.errorMessage = '';
    this.permissionError = '';
    this.selectedIds.clear();
    this.form.reset({
      name: '',
      description: '',
      scope: 'COMPANY'
    });
  }

  submit(): void {
    if (this.isReadOnly || this.saving || this.loadingData) return;
    this.errorMessage = '';
    this.permissionError = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const permissionIds = this.buildFinalPermissionIds();
    if (permissionIds.length === 0) {
      this.permissionError = 'Select at least one permission for this role.';
      return;
    }

    const raw = this.form.getRawValue();
    const payload = {
      name: raw.name.trim(),
      description: raw.description ? raw.description.trim() : '',
      scope: raw.scope as 'COMPANY' | 'STORE',
      permission_ids: permissionIds
    };

    this.saving = true;
    const req$ = (this.mode === 'edit' && this.roleId) ? this.rolesService.updateRole(this.roleId, payload) : this.rolesService.createRole(payload);
    req$.pipe(takeUntil(this.destroy$), finalize(() => (this.saving = false)))
      .subscribe({
        next: res => {
          this.toastService.success(res?.message || (this.mode === 'edit' ? 'Role updated successfully' : 'Role created successfully'));
          this.router.navigate(['/roles']);
        },
        error: err => {
          this.errorMessage = formatApiError(err);
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
