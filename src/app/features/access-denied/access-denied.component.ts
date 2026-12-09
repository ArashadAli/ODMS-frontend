import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from 'src/app/core/services/auth.service';

@Component({
  selector: 'app-access-denied',
  standalone: true,
  imports: [CommonModule, RouterModule, LucideAngularModule],
  templateUrl: './access-denied.component.html'
})
export class AccessDeniedComponent {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  get fallbackRoute(): string {
    return this.authService.getDefaultRoute();
  }

  get hasAllowedPage(): boolean {
    return this.fallbackRoute !== '/access-denied';
  }

  logout(): void {
    this.authService.logout().subscribe({
      next: () => {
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
