import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { of, Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, finalize, switchMap, takeUntil, tap } from 'rxjs/operators';
import { LucideAngularModule } from 'lucide-angular';
import { Company } from 'src/app/core/models/company.model';
import { AddressSuggestion } from 'src/app/core/models/store.model';
import { ApiService } from 'src/app/core/services/api.service';
import { CompaniesService } from 'src/app/core/services/companies.service';
import { CustomToastService } from 'src/app/core/services/toast.service';
import { BreadcrumbComponent } from 'src/app/shared/components/breadcrumb/breadcrumb.component';
import { formatApiError } from 'src/app/shared/utils/error.utils';
import { limitDigitsInput, limitMobileNumber, STRONG_PASSWORD_ERROR, STRONG_PASSWORD_PATTERN } from 'src/app/shared/utils/validation.utils';

@Component({
  selector: 'app-company-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, LucideAngularModule, BreadcrumbComponent],
  templateUrl: './company-form.component.html',
  styleUrls: ['./company-form.component.css']
})
export class CompanyFormComponent implements OnInit, OnDestroy {
  mode: 'create' | 'edit' = 'create';
  companyId: string | null = null;
  company: Company | null = null;

  form!: FormGroup;
  loadingCompany = false;
  readonly passwordError = STRONG_PASSWORD_ERROR;
  saving = false;
  errorMessage = '';
  showPassword = false;

  addressSuggestions: AddressSuggestion[] = [];
  searchingAddress = false;
  showAddressSuggestions = false;

  private destroy$ = new Subject<void>();
  private addressSearch$ = new Subject<string>();

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private apiService: ApiService,
    private companiesService: CompaniesService,
    private toastService: CustomToastService
  ) {}

  ngOnInit(): void {
    this.companyId = this.route.snapshot.paramMap.get('id');
    this.mode = this.companyId ? 'edit' : 'create';

    if (this.mode === 'edit' && this.companyId) {
      this.form = this.fb.group({
        name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
        address: ['', [Validators.required, Validators.minLength(2), Validators.pattern(/\S/)]],
        city: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100), Validators.pattern(/\S/)]],
        pincode: ['', [Validators.required, Validators.pattern(/^[0-9]{6}$/)]]
      });
      this.loadCompany(this.companyId);
    } else {
      this.form = this.fb.group({
        name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
        address: ['', [Validators.required, Validators.minLength(2), Validators.pattern(/\S/)]],
        city: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100), Validators.pattern(/\S/)]],
        pincode: ['', [Validators.required, Validators.pattern(/^[0-9]{6}$/)]],
        admin_name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(55)]],
        admin_email: ['', [Validators.required, Validators.email]],
        admin_mobile: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
        admin_password: ['', [Validators.required, Validators.pattern(STRONG_PASSWORD_PATTERN)]]
      });
    }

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
  }

  private loadCompany(id: string): void {
    this.loadingCompany = true;
    this.companiesService
      .getCompanyById(id)
      .pipe(takeUntil(this.destroy$), finalize(() => (this.loadingCompany = false)))
      .subscribe({
        next: company => {
          this.company = company;
          this.form.patchValue({
            name: company.name || '',
            address: company.address || '',
            city: company.city || '',
            pincode: company.pincode || ''
          });
        },
        error: () => {
          this.toastService.error('Company not found');
          this.router.navigate(['/companies']);
        }
      });
  }

  isInvalid(controlName: string): boolean {
    const c = this.form.get(controlName);
    return !!(c && c.invalid && (c.dirty || c.touched));
  }

  onMobileInput(event: Event): void {
    limitMobileNumber(event, this.form.get('admin_mobile'));
  }

  onPincodeInput(event: Event): void {
    limitDigitsInput(event, this.form.get('pincode'), 6);
  }

  onAddressInput(event: Event): void {
    const value = (event.target as HTMLInputElement)?.value || '';
    this.addressSearch$.next(value);
  }

  selectAddressSuggestion(item: AddressSuggestion): void {
    this.form.patchValue({
      address: item.full_address,
      city: item.city || '',
      pincode: item.pincode || ''
    });
    this.form.get('address')?.markAsDirty();
    if (item.city) this.form.get('city')?.markAsDirty();
    if (item.pincode) this.form.get('pincode')?.markAsDirty();
    this.addressSuggestions = [];
    this.showAddressSuggestions = false;
  }

  closeAddressSuggestions(): void {
    this.showAddressSuggestions = false;
  }

  resetForm(): void {
    this.errorMessage = '';
    this.showPassword = false;
    this.addressSuggestions = [];
    this.showAddressSuggestions = false;
    this.form.reset({
      name: '',
      address: '',
      city: '',
      pincode: '',
      admin_name: '',
      admin_email: '',
      admin_mobile: '',
      admin_password: ''
    });
  }

  submit(): void {
    this.errorMessage = '';
    if (this.saving || this.loadingCompany) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving = true;
    const raw = this.form.getRawValue();

    if (this.mode === 'edit' && this.companyId) {
      this.companiesService
        .updateCompany(this.companyId, {
          name: raw.name.trim(),
          address: raw.address.trim(),
          city: raw.city.trim(),
          pincode: raw.pincode.trim()
        })
        .pipe(takeUntil(this.destroy$), finalize(() => (this.saving = false)))
        .subscribe({
          next: res => {
            this.toastService.success(res.message || 'Company updated successfully');
            this.router.navigate(['/companies']);
          },
          error: err => {
            this.errorMessage = formatApiError(err);
          }
        });
    } else {
      this.companiesService
        .createCompany({
          name: raw.name.trim(),
          address: raw.address.trim(),
          city: raw.city.trim(),
          pincode: raw.pincode.trim(),
          users: [
            {
              name: raw.admin_name.trim(),
              email: raw.admin_email.trim().toLowerCase(),
              mobile_number: raw.admin_mobile.trim(),
              password: raw.admin_password
            }
          ]
        })
        .pipe(takeUntil(this.destroy$), finalize(() => (this.saving = false)))
        .subscribe({
          next: res => {
            const createdName = Array.isArray(res.data) ? res.data[0]?.name : raw.name.trim();
            this.toastService.success(`${createdName || raw.name.trim()} onboarded successfully`);
            this.router.navigate(['/companies']);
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
