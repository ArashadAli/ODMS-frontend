import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from 'src/app/core/services/auth.service';
import { LucideAngularModule } from 'lucide-angular';

interface MenuItem {
  label: string;
  route: string;
  icon: string;
  permission: string;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule, LucideAngularModule],
  templateUrl: './sidebar.component.html'
})
export class SidebarComponent {
  @Input() sidebarOpen = false;
  @Input() sidebarExpanded = false;
  @Output() closeSidebar = new EventEmitter<void>();

  showAccessModal = false;

  readonly menuItems: MenuItem[] = [
    { label: 'Dashboard', route: '/dashboard', icon: 'layout-dashboard', permission: 'view_dashboard' },
    { label: 'Companies', route: '/companies', icon: 'building-2', permission: 'view_company' },
    { label: 'Riders', route: '/riders', icon: 'bike', permission: 'view_rider' },
    { label: 'Audit Logs', route: '/logs', icon: 'scroll-text', permission: 'view_log' }
  ];

  constructor(public authService: AuthService) {}

  get visibleMenuItems(): MenuItem[] {
    return this.menuItems.filter(item => this.authService.hasPermission(item.permission));
  }

  get permissions(): string[] {
    return this.authService.currentUser?.permissions || [];
  }

  closeOnMobile(): void {
    if (window.innerWidth < 1024) {
      this.closeSidebar.emit();
    }
  }
}
