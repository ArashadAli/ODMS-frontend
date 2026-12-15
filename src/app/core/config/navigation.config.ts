export interface NavMenuItem {
  label: string;
  route: string;
  icon: string;
  permission: string;
}

export const APP_NAV_ITEMS: NavMenuItem[] = [
  { label: 'Dashboard', route: '/dashboard', icon: 'layout-dashboard', permission: 'view_dashboard' },
  { label: 'Companies', route: '/companies', icon: 'building-2', permission: 'view_company' },
  { label: 'Roles', route: '/roles', icon: 'shield-check', permission: 'view_role' },
  { label: 'Users', route: '/users', icon: 'users', permission: 'view_user' },
  { label: 'Stores', route: '/stores', icon: 'store', permission: 'view_store' },
  { label: 'Riders', route: '/riders', icon: 'bike', permission: 'view_rider' },
  { label: 'Audit Logs', route: '/logs', icon: 'scroll-text', permission: 'view_log' }
];
