import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnDestroy, OnInit, Output, Renderer2 } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';
import { LucideAngularModule } from 'lucide-angular';
import { PermissionItem, RoleItem } from 'src/app/core/models/role.model';
import { RolesService } from 'src/app/core/services/roles.service';
import { CustomToastService } from 'src/app/core/services/toast.service';

export interface PermissionModuleGroup {
  module: string;
  label: string;
  permissions: PermissionItem[];
}

@Component({
  selector: 'app-role-drawer',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, LucideAngularModule],
  templateUrl: './role-drawer.component.html',
  styleUrls: ['./role-drawer.component.css']
})
export class RoleDrawerComponent implements OnInit, OnDestroy {
  @Input() mode: 'create' | 'edit' | 'view' = 'create';
  @Input() role: RoleItem | null = null;
  @Input() availablePermissions: PermissionItem[] = [];

  @Output() close = new EventEmitter<void>();
  @Output() saved = new EventEmitter<void>();

  form!: FormGroup;
  saving = false;
  isExpanded = false;
  errorMessage = '';
  permissionError = '';

  moduleGroups: PermissionModuleGroup[] = [];
  selectedPermissionIds = new Set<string>();

  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private rolesService: RolesService,
    private toastService: CustomToastService,
    private renderer: Renderer2
  ) {}

  get isReadOnly(): boolean {
    return this.mode === 'view' || !!this.role?.is_system;
  }

  get allPermissionsCount(): number {
    return this.moduleGroups.reduce((sum, g) => sum + g.permissions.length, 0);
  }

  get isAllSelected(): boolean {
    return this.allPermissionsCount > 0 && this.selectedPermissionIds.size === this.allPermissionsCount;
  }

  ngOnInit(): void {
    this.renderer.addClass(document.body, 'overflow-hidden');
    const initialScope = this.role?.scope === 'STORE' ? 'STORE' : 'COMPANY';
    this.form = this.fb.group({
      name: [
        { value: this.role?.name || '', disabled: this.isReadOnly },
        [Validators.required, Validators.minLength(2), Validators.maxLength(80), Validators.pattern(/\S/)]
      ],
      description: [
        { value: this.role?.description || '', disabled: this.isReadOnly },
        [Validators.maxLength(255)]
      ],
      scope: [
        { value: initialScope, disabled: this.isReadOnly },
        [Validators.required]
      ]
    });

    if (this.role?.permissions?.length) {
      this.role.permissions.forEach(p => this.selectedPermissionIds.add(p.id));
    }

    this.buildModuleGroups();
  }

  private buildModuleGroups(): void {
    const source = this.availablePermissions.length ? this.availablePermissions : (this.role?.permissions || []);
    const map = new Map<string, PermissionItem[]>();
    for (const perm of source) {
      const mod = (perm.module || 'general').toLowerCase();
      if (!map.has(mod)) {
        map.set(mod, []);
      }
      map.get(mod)!.push(perm);
    }

    const order = ['dashboard', 'role', 'user', 'store', 'rider', 'order', 'log', 'company'];
    this.moduleGroups = Array.from(map.entries())
      .sort(([a], [b]) => {
        const ia = order.indexOf(a);
        const ib = order.indexOf(b);
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      })
      .map(([mod, permissions]) => ({
        module: mod,
        label: this.formatLabel(mod),
        permissions
      }));
  }

  formatLabel(text: string): string {
    return (text || '').split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  }

  toggleExpand(): void {
    this.isExpanded = !this.isExpanded;
  }

  isInvalid(controlName: string): boolean {
    const c = this.form.get(controlName);
    return !!(c && c.invalid && (c.dirty || c.touched));
  }

  isPermissionSelected(id: string): boolean {
    return this.selectedPermissionIds.has(id);
  }

  togglePermission(id: string): void {
    if (this.isReadOnly) return;
    if (this.selectedPermissionIds.has(id)) {
      this.selectedPermissionIds.delete(id);
    } else {
      this.selectedPermissionIds.add(id);
    }
    this.permissionError = '';
  }

  isModuleAllSelected(group: PermissionModuleGroup): boolean {
    return (
      group.permissions.length > 0 &&
      group.permissions.every(p => this.selectedPermissionIds.has(p.id))
    );
  }

  isModulePartiallySelected(group: PermissionModuleGroup): boolean {
    const selectedCount = group.permissions.filter(p => this.selectedPermissionIds.has(p.id)).length;
    return selectedCount > 0 && selectedCount < group.permissions.length;
  }

  toggleModuleAll(group: PermissionModuleGroup): void {
    if (this.isReadOnly) return;
    const selectAll = !this.isModuleAllSelected(group);
    for (const perm of group.permissions) {
      if (selectAll) {
        this.selectedPermissionIds.add(perm.id);
      } else {
        this.selectedPermissionIds.delete(perm.id);
      }
    }
    this.permissionError = '';
  }

  toggleAllPermissions(): void {
    if (this.isReadOnly) return;
    if (this.isAllSelected) {
      this.selectedPermissionIds.clear();
    } else {
      for (const group of this.moduleGroups) {
        for (const perm of group.permissions) {
          this.selectedPermissionIds.add(perm.id);
        }
      }
    }
    this.permissionError = '';
  }

  resetForm(): void {
    this.errorMessage = '';
    this.permissionError = '';
    this.selectedPermissionIds.clear();
    this.form.reset({
      name: '',
      description: '',
      scope: 'COMPANY'
    });
  }

  submit(): void {
    if (this.isReadOnly || this.saving) return;
    this.errorMessage = '';
    this.permissionError = '';
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (this.selectedPermissionIds.size === 0) {
      this.permissionError = 'Select at least one permission for this role.';
      return;
    }
    const raw = this.form.getRawValue();
    const payload = {
      name: raw.name.trim(),
      description: raw.description ? raw.description.trim() : '',
      scope: raw.scope as 'COMPANY' | 'STORE',
      permission_ids: Array.from(this.selectedPermissionIds)
    };

    this.saving = true;
    const req$ = this.mode === 'edit' && this.role ? this.rolesService.updateRole(this.role.id, payload) : this.rolesService.createRole(payload);
    req$
      .pipe(takeUntil(this.destroy$), finalize(() => (this.saving = false)))
      .subscribe({
        next: res => {
          this.toastService.success(res?.message || (this.mode === 'edit' ? 'Role updated successfully' : 'Role created successfully'));
          this.saved.emit();
          this.close.emit();
        },
        error: err => {
          this.errorMessage = this.formatError(err);
        }
      });
  }

  private formatError(err: any): string {
    const msg = err?.error?.message;
    if (!msg) return 'Request failed. Please check your inputs.';
    return typeof msg === 'string' ? msg : JSON.stringify(msg);
  }

  ngOnDestroy(): void {
    this.renderer.removeClass(document.body, 'overflow-hidden');
    this.destroy$.next();
    this.destroy$.complete();
  }
}
