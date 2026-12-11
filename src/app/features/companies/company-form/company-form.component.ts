import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Subject } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';
import { LucideAngularModule } from 'lucide-angular';
import { Company } from 'src/app/core/models/company.model';
import { CompaniesService } from 'src/app/core/services/companies.service';
import { CustomToastService } from 'src/app/core/services/toast.service';
import { BreadcrumbComponent } from 'src/app/shared/components/breadcrumb/breadcrumb.component';
import { limitMobileNumber } from 'src/app/shared/utils/validation.utils';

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
  saving = false;
  errorMessage = '';
  showPassword = false;

  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private companiesService: CompaniesService,
    private toastService: CustomToastService
  ) {}

  ngOnInit(): void {
    this.companyId = this.route.snapshot.paramMap.get('id');
    this.mode = this.companyId ? 'edit' : 'create';

    if (this.mode === 'edit' && this.companyId) {
      this.form = this.fb.group({
        name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
        address: ['', [Validators.required, Validators.minLength(2), Validators.pattern(/\S/)]]
      });
      this.loadCompany(this.companyId);
    } else {
      this.form = this.fb.group({
        name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
        address: ['', [Validators.required, Validators.minLength(2), Validators.pattern(/\S/)]],
        admin_name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(55)]],
        admin_email: ['', [Validators.required, Validators.email]],
        admin_mobile: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
        admin_password: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(128)]]
      });
    }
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
            address: company.address || ''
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

  resetForm(): void {
    this.errorMessage = '';
    this.showPassword = false;
    this.form.reset({
      name: '',
      address: '',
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
          address: raw.address.trim()
        })
        .pipe(takeUntil(this.destroy$), finalize(() => (this.saving = false)))
        .subscribe({
          next: res => {
            this.toastService.success(res.message || 'Company updated successfully');
            this.router.navigate(['/companies']);
          },
          error: err => {
            this.errorMessage = this.formatError(err);
          }
        });
    } else {
      this.companiesService
        .createCompany({
          name: raw.name.trim(),
          address: raw.address.trim(),
          admin_name: raw.admin_name.trim(),
          admin_email: raw.admin_email.trim().toLowerCase(),
          admin_mobile: raw.admin_mobile.trim(),
          admin_password: raw.admin_password
        })
        .pipe(takeUntil(this.destroy$), finalize(() => (this.saving = false)))
        .subscribe({
          next: res => {
            const createdName = Array.isArray(res.data) ? res.data[0]?.name : raw.name.trim();
            this.toastService.success(`${createdName || raw.name.trim()} onboarded successfully`);
            this.router.navigate(['/companies']);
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
