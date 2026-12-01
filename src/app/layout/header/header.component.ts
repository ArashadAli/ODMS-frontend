import { CommonModule } from '@angular/common';
import { Component, EventEmitter, HostListener, Output } from '@angular/core';
import { Router } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from 'src/app/core/services/auth.service';
import { CustomToastService } from 'src/app/core/services/toast.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './header.component.html'
})
export class HeaderComponent {
  @Output() menuToggle = new EventEmitter<void>();
  user$ = this.authService.user$;
  isDropdownOpen = false;

  constructor(
    public authService: AuthService,
    private router: Router,
    private toastService: CustomToastService
  ) {}

  toggleSidebar(): void {
    this.menuToggle.emit();
  }

  toggleDropdown(): void {
    this.isDropdownOpen = !this.isDropdownOpen;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.relative')) {
      this.isDropdownOpen = false;
    }
  }

  getInitials(name?: string | null, email?: string | null): string {
    const src = (name || email || 'U').trim();
    const parts = src.split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return src.slice(0, 2).toUpperCase();
  }

  logoutUser(): void {
    this.isDropdownOpen = false;
    this.authService.logout().subscribe({
      next: () => {
        this.toastService.success('Logged out successfully');
        this.authService.clearUser();
        this.router.navigate(['/login']);
      },
      error: () => {
        this.authService.clearUser();
        this.router.navigate(['/login']);
      }
    });
  }
}
