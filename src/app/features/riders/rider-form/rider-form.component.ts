import { CommonModule } from '@angular/common';
import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { forkJoin, of, Subject } from 'rxjs';
import { catchError, finalize, takeUntil } from 'rxjs/operators';
import { LucideAngularModule } from 'lucide-angular';
import { RiderAssignedStore, RiderItem } from 'src/app/core/models/rider.model';
import { StoreItem } from 'src/app/core/models/store.model';
import { AuthService } from 'src/app/core/services/auth.service';
import { RidersService } from 'src/app/core/services/riders.service';
import { StoresService } from 'src/app/core/services/stores.service';
import { CustomToastService } from 'src/app/core/services/toast.service';
import { BreadcrumbComponent } from 'src/app/shared/components/breadcrumb/breadcrumb.component';
import { AppDatePipe } from 'src/app/shared/pipes/app-date.pipe';
import { formatApiError } from 'src/app/shared/utils/error.utils';
import { formatLabel } from 'src/app/shared/utils/format.utils';
import { limitMobileNumber } from 'src/app/shared/utils/validation.utils';

@Component({
  selector: 'app-rider-form',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    LucideAngularModule,
    BreadcrumbComponent,
    AppDatePipe
  ],
  templateUrl: './rider-form.component.html',
  styleUrls: ['./rider-form.component.css']
})
export class RiderFormComponent implements OnInit, OnDestroy {
  mode: 'create' | 'edit' | 'view' = 'create';
  riderId: string | null = null;
  rider: RiderItem | null = null;

  readonly vehicleSuggestions = ['Bike', 'Scooter', 'Bicycle', 'Car', 'Van', 'EV'];

  form!: FormGroup;
  loadingData = false;
  saving = false;
  errorMessage = '';
  storeError = '';

  vehicleDropdownOpen = false;
  storeDropdownOpen = false;
  storeSearchText = '';

  companyStores: StoreItem[] = [];
  assignedStores: RiderAssignedStore[] = [];
  selectedStoreId = '';

  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    public authService: AuthService,
    private ridersService: RidersService,
    private storesService: StoresService,
    private toastService: CustomToastService
  ) {}

  get isReadOnly(): boolean {
    return this.mode === 'view';
  }

  get isStoreScope(): boolean {
    return this.authService.currentUser?.role?.scope === 'STORE';
  }

  get canManageStores(): boolean {
    return !this.isReadOnly && this.authService.hasPermission('view_store');
  }

  get filteredVehicleTypes(): string[] {
    const q = (this.form?.get('vehicle_type')?.value || '').trim().toLowerCase();
    if (!q) return this.vehicleSuggestions;
    return this.vehicleSuggestions.filter(v => v.toLowerCase().includes(q));
  }

  get availableStoresToAssign(): StoreItem[] {
    const assignedIds = new Set(this.assignedStores.map(s => s.id));
    return this.companyStores.filter(s => s.is_active && !assignedIds.has(s.id));
  }

  get filteredAvailableStores(): StoreItem[] {
    const q = (this.storeSearchText || '').trim().toLowerCase();
    if (!q) return this.availableStoresToAssign;
    return this.availableStoresToAssign.filter(
      s => s.name.toLowerCase().includes(q) || (s.code || '').toLowerCase().includes(q)
    );
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement | null;
    if (!target?.closest('[data-dropdown="vehicle"]')) {
      this.vehicleDropdownOpen = false;
    }
    if (!target?.closest('[data-dropdown="store"]')) {
      this.storeDropdownOpen = false;
    }
  }

  ngOnInit(): void {
    this.riderId = this.route.snapshot.paramMap.get('id');
    const routeMode = this.route.snapshot.data['mode'] as 'create' | 'edit' | 'view' | undefined;
    this.mode = routeMode || (this.riderId ? 'edit' : 'create');

    this.form = this.fb.group({
      name: [{ value: '', disabled: this.isReadOnly },[Validators.required, Validators.minLength(2), Validators.maxLength(80), Validators.pattern(/\S/)]],
      mobile_number: [{ value: '', disabled: this.isReadOnly },[Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
      email: [{ value: '', disabled: this.isReadOnly },[Validators.email, Validators.maxLength(127)]],
      vehicle_type: [{ value: '', disabled: this.isReadOnly },[Validators.required, Validators.minLength(2), Validators.maxLength(30), Validators.pattern(/\S/)]],
      vehicle_number: [{ value: '', disabled: this.isReadOnly },[Validators.required, Validators.minLength(2), Validators.maxLength(30), Validators.pattern(/\S/)]]
    });

    this.loadInitialData();
  }

  private loadInitialData(): void {
    this.loadingData = true;
    const rider$ = this.riderId ? this.ridersService.getRiderById(this.riderId).pipe(catchError(() => of(null))) : of(null);

    const stores$ = this.canManageStores
      ? this.storesService.getStores({ limit: 100, status: 'ACTIVE', orderBy: 'name' }).pipe(catchError(() => of({ success: true, data: [] as StoreItem[], total: 0 })))
      : of({ success: true, data: [] as StoreItem[], total: 0 });

    forkJoin({ rider: rider$, stores: stores$ })
      .pipe(takeUntil(this.destroy$), finalize(() => (this.loadingData = false)))
      .subscribe(res => {
        if (this.riderId && !res.rider) {
          this.toastService.error('Rider not found');
          this.router.navigate(['/riders']);
          return;
        }

        this.rider = res.rider;
        this.companyStores = res.stores.data || [];

        if (this.rider) {
          this.assignedStores = [...(this.rider.stores || [])];
          this.form.patchValue({
            name: this.rider.name || '',
            mobile_number: this.rider.mobile_number || '',
            email: this.rider.email || '',
            vehicle_type: this.rider.vehicle_type ? formatLabel(this.rider.vehicle_type) : '',
            vehicle_number: this.rider.vehicle_number || ''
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

  openVehicleDropdown(): void {
    if (this.isReadOnly) return;
    this.vehicleDropdownOpen = true;
    this.storeDropdownOpen = false;
  }

  toggleVehicleDropdown(event: MouseEvent): void {
    event.stopPropagation();
    if (this.isReadOnly) return;
    this.vehicleDropdownOpen = !this.vehicleDropdownOpen;
    this.storeDropdownOpen = false;
  }

  selectVehicleType(vehicle: string): void {
    this.form.get('vehicle_type')?.setValue(vehicle);
    this.form.get('vehicle_type')?.markAsDirty();
    this.vehicleDropdownOpen = false;
  }

  clearVehicleType(event: MouseEvent): void {
    event.stopPropagation();
    if (this.isReadOnly) return;
    this.form.get('vehicle_type')?.setValue('');
    this.form.get('vehicle_type')?.markAsDirty();
    this.vehicleDropdownOpen = false;
  }

  openStoreDropdown(): void {
    if (!this.canManageStores || this.availableStoresToAssign.length === 0) return;
    this.storeDropdownOpen = true;
    this.vehicleDropdownOpen = false;
  }

  toggleStoreDropdown(event: MouseEvent): void {
    event.stopPropagation();
    if (!this.canManageStores || this.availableStoresToAssign.length === 0) return;
    this.storeDropdownOpen = !this.storeDropdownOpen;
    this.vehicleDropdownOpen = false;
  }

  onStoreSearchInput(value: string): void {
    this.storeSearchText = value;
    this.selectedStoreId = '';
    this.storeDropdownOpen = true;
  }

  selectStoreOption(store: StoreItem): void {
    this.selectedStoreId = store.id;
    this.storeSearchText = store.name;
    this.storeDropdownOpen = false;
  }

  clearSelectedStore(event: MouseEvent): void {
    event.stopPropagation();
    this.selectedStoreId = '';
    this.storeSearchText = '';
    this.storeDropdownOpen = false;
  }

  addSelectedStore(): void {
    if (!this.selectedStoreId || !this.canManageStores) return;
    const store = this.companyStores.find(s => s.id === this.selectedStoreId);
    if (!store) return;

    this.assignedStores = [
      ...this.assignedStores,
      { id: store.id, name: store.name, code: store.code, is_active: store.is_active }
    ];
    this.selectedStoreId = '';
    this.storeSearchText = '';
    this.storeDropdownOpen = false;
    this.storeError = '';
  }

  removeAssignedStore(store: RiderAssignedStore): void {
    if (!this.canManageStores) return;
    if (this.isStoreScope && this.assignedStores.length <= 1) {
      this.storeError = 'Store-scoped users must keep at least one store assigned.';
      return;
    }
    this.assignedStores = this.assignedStores.filter(s => s.id !== store.id);
    this.storeError = '';
  }

  resetForm(): void {
    this.errorMessage = '';
    this.storeError = '';
    this.selectedStoreId = '';
    this.storeSearchText = '';
    this.assignedStores = [];
    this.vehicleDropdownOpen = false;
    this.storeDropdownOpen = false;
    this.form.reset({
      name: '',
      mobile_number: '',
      email: '',
      vehicle_type: '',
      vehicle_number: ''
    });
  }

  submit(): void {
    if (this.isReadOnly || this.saving || this.loadingData) return;
    this.errorMessage = '';
    this.storeError = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.isStoreScope && this.assignedStores.length === 0) {
      this.storeError = 'Please assign at least one store to this rider.';
      return;
    }

    const raw = this.form.getRawValue();
    const payload = {
      name: raw.name.trim(),
      mobile_number: raw.mobile_number.trim(),
      email: raw.email ? raw.email.trim().toLowerCase() : null,
      vehicle_type: raw.vehicle_type.trim(),
      vehicle_number: raw.vehicle_number.trim().toUpperCase(),
      ...(this.canManageStores ? { store_ids: this.assignedStores.map(s => s.id) } : {})
    };

    this.saving = true;

    if (this.mode === 'edit' && this.riderId) {
      this.ridersService
        .updateRider(this.riderId, payload)
        .pipe(takeUntil(this.destroy$), finalize(() => (this.saving = false)))
        .subscribe({
          next: res => {
            this.toastService.success(res?.message || 'Rider updated successfully');
            this.router.navigate(['/riders']);
          },
          error: err => {
            this.errorMessage = formatApiError(err);
          }
        });
    } else {
      this.ridersService
        .createRider(payload)
        .pipe(takeUntil(this.destroy$), finalize(() => (this.saving = false)))
        .subscribe({
          next: res => {
            const created = Array.isArray(res?.data) ? res.data[0] : res?.data;
            this.toastService.success(`${created?.name || payload.name} created successfully`);
            this.router.navigate(['/riders']);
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
