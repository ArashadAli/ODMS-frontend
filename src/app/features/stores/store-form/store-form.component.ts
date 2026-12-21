import { CommonModule } from '@angular/common';
import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { forkJoin, of, Subject } from 'rxjs';
import { catchError, debounceTime, distinctUntilChanged, finalize, switchMap, takeUntil, tap } from 'rxjs/operators';
import { LucideAngularModule } from 'lucide-angular';
import { AddressSuggestion, StoreAssignedUser, StoreItem } from 'src/app/core/models/store.model';
import { CompanyUser } from 'src/app/core/models/user.model';
import { ApiService } from 'src/app/core/services/api.service';
import { AuthService } from 'src/app/core/services/auth.service';
import { StoresService } from 'src/app/core/services/stores.service';
import { UsersService } from 'src/app/core/services/users.service';
import { CustomToastService } from 'src/app/core/services/toast.service';
import { BreadcrumbComponent } from 'src/app/shared/components/breadcrumb/breadcrumb.component';
import { AppDatePipe } from 'src/app/shared/pipes/app-date.pipe';
import { InitialsPipe } from 'src/app/shared/pipes/initials.pipe';
import { formatApiError } from 'src/app/shared/utils/error.utils';
import { limitDigitsInput, limitMobileNumber } from 'src/app/shared/utils/validation.utils';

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

  // Address autocomplete state
  addressSuggestions: AddressSuggestion[] = [];
  searchingAddress = false;
  showAddressSuggestions = false;

  // Category & Store User dropdown state
  categoryDropdownOpen = false;
  userDropdownOpen = false;
  userSearchText = '';

  // Team assignment state
  companyUsers: CompanyUser[] = [];
  assignedUsers: StoreAssignedUser[] = [];
  selectedUserId = '';
  updatingTeam = false;
  removingUserId: string | null = null;

  private destroy$ = new Subject<void>();
  private addressSearch$ = new Subject<string>();

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    public authService: AuthService,
    private apiService: ApiService,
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

  get filteredCategories(): string[] {
    const q = (this.form?.get('category')?.value || '').trim().toLowerCase();
    if (!q) return this.categorySuggestions;
    return this.categorySuggestions.filter(c => c.toLowerCase().includes(q));
  }

  get filteredAvailableUsers(): CompanyUser[] {
    const q = (this.userSearchText || '').trim().toLowerCase();
    if (!q) return this.availableUsersToAssign;
    return this.availableUsersToAssign.filter(
      u => u.name.toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q)
    );
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement | null;
    if (!target?.closest('[data-dropdown="category"]')) {
      this.categoryDropdownOpen = false;
    }
    if (!target?.closest('[data-dropdown="user"]')) {
      this.userDropdownOpen = false;
    }
  }

  ngOnInit(): void {
    this.storeId = this.route.snapshot.paramMap.get('id');
    const routeMode = this.route.snapshot.data['mode'] as 'create' | 'edit' | 'view' | undefined;
    this.mode = routeMode || (this.storeId ? 'edit' : 'create');

    this.form = this.fb.group({
      name: [{ value: '', disabled: this.isReadOnly }, [Validators.required, Validators.minLength(2), Validators.maxLength(60), Validators.pattern(/\S/)]],
      category: [{ value: '', disabled: this.isReadOnly }, [Validators.maxLength(60)]],
      contact_number: [{ value: '', disabled: this.isReadOnly }, [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
      email: [{ value: '', disabled: this.isReadOnly }, [Validators.email, Validators.maxLength(127)]],
      city: [{ value: '', disabled: this.isReadOnly }, [Validators.required, Validators.minLength(2), Validators.maxLength(60), Validators.pattern(/\S/)]],
      pincode: [{ value: '', disabled: this.isReadOnly }, [Validators.required, Validators.pattern(/^[0-9]{6}$/)]],
      full_address: [{ value: '', disabled: this.isReadOnly }, [Validators.required, Validators.minLength(2), Validators.pattern(/\S/)]]
    });

    this.addressSearch$
      .pipe(
        debounceTime(350),
        distinctUntilChanged(),
        tap(q => {
          if ((q || '').trim().length < 3) {
            this.addressSuggestions = [];
            this.showAddressSuggestions = false;
            this.searchingAddress = false;
          } else {
            this.searchingAddress = true;
          }
        }),
        switchMap(q => {
          if ((q || '').trim().length < 3) {
            return of([] as AddressSuggestion[]);
          }
          return this.apiService
            .getAddressSuggestions(q)
            .pipe(finalize(() => (this.searchingAddress = false)));
        }),
        takeUntil(this.destroy$)
      )
      .subscribe(list => {
        this.addressSuggestions = list;
        this.showAddressSuggestions = list.length > 0;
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
            city: this.store.city || '',
            pincode: this.store.pincode || '',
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

  onPincodeInput(event: Event): void {
    limitDigitsInput(event, this.form.get('pincode'), 6);
  }

  onAddressInput(event: Event): void {
    if (this.isReadOnly) return;
    const value = (event.target as HTMLInputElement)?.value || '';
    this.addressSearch$.next(value);
  }

  selectAddressSuggestion(item: AddressSuggestion): void {
    this.form.patchValue({
      full_address: item.full_address,
      city: item.city || this.form.get('city')?.value || '',
      pincode: item.pincode ? item.pincode.replace(/\D/g, '').slice(0, 6) : (this.form.get('pincode')?.value || '')
    });
    this.form.get('full_address')?.markAsDirty();
    if (item.city) this.form.get('city')?.markAsDirty();
    if (item.pincode) this.form.get('pincode')?.markAsDirty();
    this.addressSuggestions = [];
    this.showAddressSuggestions = false;
  }

  closeAddressSuggestions(): void {
    this.showAddressSuggestions = false;
  }

  openCategoryDropdown(): void {
    if (this.isReadOnly) return;
    this.categoryDropdownOpen = true;
    this.userDropdownOpen = false;
  }

  toggleCategoryDropdown(event: MouseEvent): void {
    event.stopPropagation();
    if (this.isReadOnly) return;
    this.categoryDropdownOpen = !this.categoryDropdownOpen;
    this.userDropdownOpen = false;
  }

  selectCategory(cat: string): void {
    this.form.get('category')?.setValue(cat);
    this.form.get('category')?.markAsDirty();
    this.categoryDropdownOpen = false;
  }

  clearCategory(event: MouseEvent): void {
    event.stopPropagation();
    if (this.isReadOnly) return;
    this.form.get('category')?.setValue('');
    this.form.get('category')?.markAsDirty();
    this.categoryDropdownOpen = false;
  }

  openUserDropdown(): void {
    if (!this.canAssignUsers || this.updatingTeam || this.availableUsersToAssign.length === 0) return;
    this.userDropdownOpen = true;
    this.categoryDropdownOpen = false;
  }

  toggleUserDropdown(event: MouseEvent): void {
    event.stopPropagation();
    if (!this.canAssignUsers || this.updatingTeam || this.availableUsersToAssign.length === 0) return;
    this.userDropdownOpen = !this.userDropdownOpen;
    this.categoryDropdownOpen = false;
  }

  onUserSearchInput(value: string): void {
    this.userSearchText = value;
    this.selectedUserId = '';
    this.userDropdownOpen = true;
  }

  selectUserOption(user: CompanyUser): void {
    this.selectedUserId = user.id;
    this.userSearchText = user.name;
    this.userDropdownOpen = false;
  }

  clearSelectedUser(event: MouseEvent): void {
    event.stopPropagation();
    this.selectedUserId = '';
    this.userSearchText = '';
    this.userDropdownOpen = false;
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
      this.userSearchText = '';
      this.userDropdownOpen = false;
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
          this.userSearchText = '';
          this.userDropdownOpen = false;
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
    this.userSearchText = '';
    this.assignedUsers = [];
    this.addressSuggestions = [];
    this.showAddressSuggestions = false;
    this.categoryDropdownOpen = false;
    this.userDropdownOpen = false;
    this.form.reset({
      name: '',
      category: '',
      contact_number: '',
      email: '',
      city: '',
      pincode: '',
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
    const cleanedCategory = raw.category ? raw.category.trim() : null;
    const cleanedEmail = raw.email ? raw.email.trim().toLowerCase() : null;
    const payload = {
      name: raw.name.trim(),
      category: cleanedCategory,
      contact_number: raw.contact_number.trim(),
      email: cleanedEmail,
      city: raw.city.trim(),
      pincode: raw.pincode.trim(),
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
