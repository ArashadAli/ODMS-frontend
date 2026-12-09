import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from 'src/app/core/services/auth.service';
import { APP_NAV_ITEMS, NavMenuItem } from 'src/app/core/config/navigation.config';
import { LucideAngularModule } from 'lucide-angular';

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

  readonly menuItems: NavMenuItem[] = APP_NAV_ITEMS;

  constructor(public authService: AuthService) {}

  get visibleMenuItems(): NavMenuItem[] {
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
