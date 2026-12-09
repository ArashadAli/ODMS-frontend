import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { CustomToastService } from 'src/app/core/services/toast.service';

@Component({
  selector: 'login-page',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  loginForm: FormGroup;
  isLoading = false;
  errorMessage = '';
  showPassword = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private toastService: CustomToastService
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]]
    });
  }

  onSubmit(): void {
    this.errorMessage = '';
    if (this.isLoading) {
      return;
    }
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }
    this.isLoading = true;
    this.loginForm.disable();
    const credentials = {
      email: this.loginForm.value.email.trim(),
      password: this.loginForm.value.password
    };
    this.authService.login(credentials).subscribe({
      next: (user) => {
        this.toastService.success(`Welcome back, ${user.name || user.email}`);
        this.router.navigate([this.authService.getDefaultRoute()]);
      },
      error: (error) => {
        this.isLoading = false;
        this.loginForm.enable();
        this.authService.clearUser();
        this.errorMessage = error?.error?.message || 'Invalid email or password.';
      }
    });
  }
  get email() {
    return this.loginForm.get('email');
  }
  get password() {
    return this.loginForm.get('password');
  }
  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }
}
