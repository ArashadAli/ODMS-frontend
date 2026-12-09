import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LoginComponent } from './features/auth/login/login.component';
import { PageNotFoundComponent } from './not-found/not-found.component';
import { authGuard } from './core/guards/auth.guard';
import { permissionGuard } from './core/guards/permission.guard';
import { defaultRedirectGuard } from './core/guards/default-redirect.guard';

const routes: Routes = [
  {
    path: 'login',
    component: LoginComponent
  },
  {
    path: '',
    loadComponent: () => import('./layout/layout.component').then(m => m.LayoutComponent),
    canActivate: [authGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        canActivate: [defaultRedirectGuard],
        children: []
      },
      {
        path: 'dashboard',
        canActivate: [permissionGuard('view_dashboard')],
        data: { breadcrumb: 'Dashboard' },
        loadComponent: () =>
          import('./features/dashboard/dashboard.component')
            .then(m => m.DashboardComponent)
      },
      {
        path: 'companies',
        canActivate: [permissionGuard('view_company')],
        data: { breadcrumb: 'Companies' },
        loadComponent: () =>
          import('./features/companies/companies.component')
            .then(m => m.CompaniesComponent)
      },
      {
        path: 'roles',
        canActivate: [permissionGuard('view_role')],
        data: { breadcrumb: 'Roles & Permissions' },
        loadComponent: () =>
          import('./features/roles/roles.component')
            .then(m => m.RolesComponent)
      },
      {
        path: 'logs',
        canActivate: [permissionGuard('view_log')],
        data: { breadcrumb: 'Audit Logs' },
        loadComponent: () =>
          import('./features/audit-logs/audit-logs.component')
            .then(m => m.AuditLogsComponent)
      },
      {
        path: 'riders',
        canActivate: [permissionGuard('view_rider')],
        data: { breadcrumb: 'Riders' },
        loadComponent: () =>
          import('./features/riders/riders.component')
            .then(m => m.RidersComponent)
      },
      {
        path: 'access-denied',
        loadComponent: () =>
          import('./features/access-denied/access-denied.component')
            .then(m => m.AccessDeniedComponent)
      }
    ]
  },
  {
    path: '**',
    component: PageNotFoundComponent
  }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
