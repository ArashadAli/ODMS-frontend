import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { forkJoin, of, Subject } from 'rxjs';
import { catchError, finalize, takeUntil } from 'rxjs/operators';
import { LucideAngularModule } from 'lucide-angular';
import { RoleItem } from 'src/app/core/models/role.model';
import { CompanyUser } from 'src/app/core/models/user.model';
import { RolesService } from 'src/app/core/services/roles.service';
import { UsersService } from 'src/app/core/services/users.service';
import { CustomToastService } from 'src/app/core/services/toast.service';
import { BreadcrumbComponent } from 'src/app/shared/components/breadcrumb/breadcrumb.component';
import { AppDatePipe } from 'src/app/shared/pipes/app-date.pipe';
import { limitMobileNumber } from 'src/app/shared/utils/validation.utils';

@Component({
  selector: 'app-user-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    LucideAngularModule,
    BreadcrumbComponent,
    AppDatePipe
  ],
  templateUrl: './user-form.component.html',
  styleUrls: ['./user-form.component.css']
})
export class UserFormComponent implements OnInit, OnDestroy {
  mode: 'create' | 'edit' | 'view' = 'create';
  userId: string | null = null;
  user: CompanyUser | null = null;

  roles: RoleItem[] = [];
  managers: CompanyUser[] = [];

  form!: FormGroup;
  loadingData = false;
  saving = false;
  showPassword = false;
  errorMessage = '';

  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private usersService: UsersService,
    private rolesService: RolesService,
    private toastService: CustomToastService
  ) {}

  get isReadOnly(): boolean {
    return this.mode === 'view';
  }

  get assignableRoles(): RoleItem[] {
    return this.roles.filter(r => r.name !== 'super_admin');
  }

  get availableManagers(): CompanyUser[] {
    return this.managers.filter(m => m.active && (!this.userId || m.id !== this.userId));
  }

  ngOnInit(): void {
    this.userId = this.route.snapshot.paramMap.get('id');
    const routeMode = this.route.snapshot.data['mode'] as 'create' | 'edit' | 'view' | undefined;
    this.mode = routeMode || (this.userId ? 'edit' : 'create');

    if (this.mode === 'create') {
      this.form = this.fb.group({
        name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(55), Validators.pattern(/\S/)]],
        email: ['', [Validators.required, Validators.email]],
        mobile_number: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
        password: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(20)]],
        role_id: ['', [Validators.required]],
        manager_id: ['']
      });
    } else {
      this.form = this.fb.group({
        name: [
          { value: '', disabled: this.isReadOnly },
          [Validators.required, Validators.minLength(2), Validators.maxLength(55), Validators.pattern(/\S/)]
        ],
        email: [{ value: '', disabled: this.isReadOnly }, [Validators.required, Validators.email]],
        mobile_number: [
          { value: '', disabled: this.isReadOnly },
          [Validators.required, Validators.pattern(/^[0-9]{10}$/)]
        ],
        role_id: [{ value: '', disabled: this.isReadOnly }, [Validators.required]],
        manager_id: [{ value: '', disabled: this.isReadOnly }]
      });
    }

    this.loadInitialData();
  }

  private loadInitialData(): void {
    this.loadingData = true;
    const user$ = this.userId
      ? this.usersService.getUserById(this.userId).pipe(catchError(() => of(null)))
      : of(null);

    const roles$ = this.isReadOnly
      ? of({ success: true, data: [] as RoleItem[], total: 0 })
      : this.rolesService.getRoles({ limit: 100, orderBy: 'name' }).pipe(
          catchError(() => of({ success: true, data: [] as RoleItem[], total: 0 }))
        );

    const managers$ = this.isReadOnly
      ? of({ success: true, data: [] as CompanyUser[], total: 0 })
      : this.usersService.getUsers({ limit: 100, status: 'ACTIVE', orderBy: 'name' }).pipe(
          catchError(() => of({ success: true, data: [] as CompanyUser[], total: 0 }))
        );

    forkJoin({ user: user$, roles: roles$, managers: managers$ })
      .pipe(takeUntil(this.destroy$), finalize(() => (this.loadingData = false)))
      .subscribe(res => {
        if (this.userId && !res.user) {
          this.toastService.error('User not found');
          this.router.navigate(['/users']);
          return;
        }

        this.user = res.user;
        this.roles = res.roles.data || [];
        this.managers = res.managers.data || [];

        if (this.user) {
          this.form.patchValue({
            name: this.user.name || '',
            email: this.user.email || '',
            mobile_number: this.user.mobile_number || '',
            role_id: this.user.roles?.[0]?.id || '',
            manager_id: this.user.manager_id || ''
          });
        }
      });
  }

  isInvalid(controlName: string): boolean {
    const c = this.form.get(controlName);
    return !!(c && c.invalid && (c.dirty || c.touched));
  }

  onMobileInput(event: Event): void {
    limitMobileNumber(event, this.form.get('mobile_number'));
  }

  formatRoleLabel(role: RoleItem): string {
    const formatted = role.is_system
      ? role.name
          .split('_')
          .map(w => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ')
      : role.name;
    return `${formatted} (${role.scope})`;
  }

  formatUserRoleDisplay(): string {
    const role = this.user?.roles?.[0];
    if (!role) return 'Unassigned';
    const name = role.is_system
      ? role.name
          .split('_')
          .map(w => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ')
      : role.name;
    return `${name} (${role.scope})`;
  }

  resetForm(): void {
    this.errorMessage = '';
    this.showPassword = false;
    this.form.reset({
      name: '',
      email: '',
      mobile_number: '',
      password: '',
      role_id: '',
      manager_id: ''
    });
  }

  submit(): void {
    if (this.isReadOnly || this.saving || this.loadingData) return;

    this.errorMessage = '';
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    this.saving = true;

    if (this.mode === 'edit' && this.userId) {
      this.usersService
        .updateUser(this.userId, {
          name: raw.name.trim(),
          email: raw.email.trim().toLowerCase(),
          mobile_number: raw.mobile_number.trim(),
          role_id: raw.role_id,
          manager_id: raw.manager_id ? raw.manager_id : null
        })
        .pipe(takeUntil(this.destroy$), finalize(() => (this.saving = false)))
        .subscribe({
          next: res => {
            this.toastService.success(res?.message || 'User updated successfully');
            this.router.navigate(['/users']);
          },
          error: err => {
            this.errorMessage = this.formatError(err);
          }
        });
    } else {
      this.usersService
        .createUser({
          name: raw.name.trim(),
          email: raw.email.trim().toLowerCase(),
          mobile_number: raw.mobile_number.trim(),
          password: raw.password,
          role_id: raw.role_id,
          manager_id: raw.manager_id ? raw.manager_id : null
        })
        .pipe(takeUntil(this.destroy$), finalize(() => (this.saving = false)))
        .subscribe({
          next: res => {
            const createdName = Array.isArray(res?.data) ? res.data[0]?.name : raw.name.trim();
            this.toastService.success(`${createdName || raw.name.trim()} created successfully`);
            this.router.navigate(['/users']);
          },
          error: err => {
            this.errorMessage = this.formatError(err);
          }
        });
    }
  }

  private formatError(err: any): string {
    const msg = err?.error?.message;
    if (!msg) return 'Request failed. Please check your inputs.';
    return typeof msg === 'string' ? msg : JSON.stringify(msg);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
