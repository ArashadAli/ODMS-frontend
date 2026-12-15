import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { forkJoin, of, Subject } from 'rxjs';
import { catchError, finalize, switchMap, takeUntil } from 'rxjs/operators';
import { LucideAngularModule } from 'lucide-angular';
import { StoreAssignedUser, StoreItem } from 'src/app/core/models/store.model';
import { CompanyUser } from 'src/app/core/models/user.model';
import { AuthService } from 'src/app/core/services/auth.service';
import { StoresService } from 'src/app/core/services/stores.service';
import { UsersService } from 'src/app/core/services/users.service';
import { CustomToastService } from 'src/app/core/services/toast.service';
import { BreadcrumbComponent } from 'src/app/shared/components/breadcrumb/breadcrumb.component';
import { AppDatePipe } from 'src/app/shared/pipes/app-date.pipe';
import { InitialsPipe } from 'src/app/shared/pipes/initials.pipe';
import { formatApiError } from 'src/app/shared/utils/error.utils';
import { limitMobileNumber } from 'src/app/shared/utils/validation.utils';

@Component({
  selector: 'app-store-form',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    LucideAngularModule,
    BreadcrumbComponent,
    AppDatePipe,
    InitialsPipe
  ],
  templateUrl: './store-form.component.html',
  styleUrls: ['./store-form.component.css']
})
export class StoreFormComponent implements OnInit, OnDestroy {
  mode: 'create' | 'edit' | 'view' = 'create';
  storeId: string | null = null;
  store: StoreItem | null = null;

  readonly categorySuggestions = [
    'Grocery',
    'Restaurant',
    'Pharmacy',
    'Bakery',
    'Electronics',
    'Retail',
    'General Store',
    'Cloud Kitchen'
  ];

  form!: FormGroup;
  loadingData = false;
  saving = false;
  errorMessage = '';

  // Team assignment state
  companyUsers: CompanyUser[] = [];
  assignedUsers: StoreAssignedUser[] = [];
  selectedUserId = '';
  updatingTeam = false;
  removingUserId: string | null = null;

  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    public authService: AuthService,
    private storesService: StoresService,
    private usersService: UsersService,
    private toastService: CustomToastService
  ) {}

  get isReadOnly(): boolean {
    return this.mode === 'view';
  }

  get canAssignUsers(): boolean {
    return !this.isReadOnly && this.authService.hasPermission('assign_store_user');
  }

  get availableUsersToAssign(): CompanyUser[] {
    const assignedIds = new Set(this.assignedUsers.map(u => u.id));
    return this.companyUsers.filter(u => u.active && !assignedIds.has(u.id));
  }

  ngOnInit(): void {
    this.storeId = this.route.snapshot.paramMap.get('id');
    const routeMode = this.route.snapshot.data['mode'] as 'create' | 'edit' | 'view' | undefined;
    this.mode = routeMode || (this.storeId ? 'edit' : 'create');

    this.form = this.fb.group({
      name: [{ value: '', disabled: this.isReadOnly },[Validators.required, Validators.minLength(2), Validators.maxLength(60), Validators.pattern(/\S/)]],
      category: [{ value: '', disabled: this.isReadOnly }, [Validators.required, Validators.minLength(2), Validators.maxLength(60), Validators.pattern(/\S/)]],
      contact_number: [{ value: '', disabled: this.isReadOnly }, [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
      email: [{ value: '', disabled: this.isReadOnly },[Validators.email, Validators.maxLength(127)]],
      full_address: [{ value: '', disabled: this.isReadOnly },[Validators.required, Validators.minLength(2), Validators.pattern(/\S/)]]
    });

    this.loadInitialData();
  }

  private loadInitialData(): void {
    this.loadingData = true;
    const store$ = this.storeId ? this.storesService.getStoreById(this.storeId).pipe(catchError(() => of(null))) : of(null);
    const users$ = this.canAssignUsers ? this.usersService.getUsers({ limit: 100, status: 'ACTIVE', orderBy: 'name' }).pipe(catchError(() => of({ success: true, data: [] as CompanyUser[], total: 0 })))
      : of({ success: true, data: [] as CompanyUser[], total: 0 });

    forkJoin({ store: store$, users: users$ })
      .pipe(takeUntil(this.destroy$), finalize(() => (this.loadingData = false)))
      .subscribe(res => {
        if (this.storeId && !res.store) {
          this.toastService.error('Store not found');
          this.router.navigate(['/stores']);
          return;
        }

        this.store = res.store;
        this.companyUsers = res.users.data || [];

        if (this.store) {
          this.assignedUsers = [...(this.store.users || [])];
          this.form.patchValue({
            name: this.store.name || '',
            category: this.store.category || '',
            contact_number: this.store.contact_number || '',
            email: this.store.email || '',
            full_address: this.store.full_address || ''
          });
        }
      });
  }

  isInvalid(controlName: string): boolean {
    const c = this.form.get(controlName);
    return !!(c && c.invalid && (c.dirty || c.touched));
  }

  onContactInput(event: Event): void {
    limitMobileNumber(event, this.form.get('contact_number'));
  }

  assignSelectedUser(): void {
    if (!this.selectedUserId || this.updatingTeam || !this.canAssignUsers) return;
    const user = this.companyUsers.find(u => u.id === this.selectedUserId);
    if (!user) return;

    if (this.mode === 'create' || !this.storeId) {
      this.assignedUsers = [
        ...this.assignedUsers,
        { id: user.id, name: user.name, email: user.email, active: user.active }
      ];
      this.selectedUserId = '';
      return;
    }

    this.updatingTeam = true;
    this.storesService.assignUserToStore(this.storeId, user.id)
      .pipe(takeUntil(this.destroy$), finalize(() => (this.updatingTeam = false)))
      .subscribe({
        next: () => {
          this.assignedUsers = [
            ...this.assignedUsers,
            { id: user.id, name: user.name, email: user.email, active: user.active }
          ];
          this.selectedUserId = '';
          this.toastService.success(`${user.name} assigned to this store`);
        },
        error: err => {
          this.toastService.error(formatApiError(err, 'Failed to assign user'));
        }
      });
  }

  removeAssignedUser(user: StoreAssignedUser): void {
    if (!this.canAssignUsers || this.removingUserId) return;

    if (this.mode === 'create' || !this.storeId) {
      this.assignedUsers = this.assignedUsers.filter(u => u.id !== user.id);
      return;
    }

    this.removingUserId = user.id;
    this.storesService.removeUserFromStore(this.storeId, user.id)
      .pipe(takeUntil(this.destroy$), finalize(() => (this.removingUserId = null)))
      .subscribe({
        next: () => {
          this.assignedUsers = this.assignedUsers.filter(u => u.id !== user.id);
          this.toastService.success(`${user.name} removed from this store`);
        },
        error: err => {
          this.toastService.error(formatApiError(err, 'Failed to remove user'));
        }
      });
  }

  resetForm(): void {
    this.errorMessage = '';
    this.selectedUserId = '';
    this.assignedUsers = [];
    this.form.reset({
      name: '',
      category: '',
      contact_number: '',
      email: '',
      full_address: ''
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
    const cleanedEmail = raw.email ? raw.email.trim().toLowerCase() : null;
    const payload = {
      name: raw.name.trim(),
      category: raw.category.trim(),
      contact_number: raw.contact_number.trim(),
      email: cleanedEmail,
      full_address: raw.full_address.trim()
    };

    this.saving = true;

    if (this.mode === 'edit' && this.storeId) {
      this.storesService.updateStore(this.storeId, payload)
        .pipe(takeUntil(this.destroy$), finalize(() => (this.saving = false)))
        .subscribe({
          next: res => {
            this.toastService.success(res?.message || 'Store updated successfully');
            this.router.navigate(['/stores']);
          },
          error: err => {
            this.errorMessage = formatApiError(err);
          }
        });
    } else {
      const stagedUserIds = this.assignedUsers.map(u => u.id);
      this.storesService.createStore(payload)
        .pipe(
          switchMap(res => {
            const createdStore = Array.isArray(res?.data) ? res.data[0] : res?.data;
            if (createdStore?.id && stagedUserIds.length > 0 && this.canAssignUsers) {
              return this.storesService.assignUsersToStore(createdStore.id, stagedUserIds).pipe(
                catchError(() => {
                  this.toastService.error('Store created, but assigning some users failed');
                  return of(null);
                }),
                switchMap(() => of(createdStore))
              );
            }
            return of(createdStore);
          }),
          takeUntil(this.destroy$),
          finalize(() => (this.saving = false))
        )
        .subscribe({
          next: createdStore => {
            const name = createdStore?.name || payload.name;
            this.toastService.success(`${name} created successfully`);
            this.router.navigate(['/stores']);
          },
          error: err => {
            this.errorMessage = formatApiError(err);
          }
        });
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
