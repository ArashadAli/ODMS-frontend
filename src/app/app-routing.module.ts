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
        loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent)
      },
      {
        path: 'companies',
        data: { breadcrumb: 'Companies' },
        children: [
          {
            path: '',
            canActivate: [permissionGuard('view_company')],
            loadComponent: () => import('./features/companies/companies.component').then(m => m.CompaniesComponent)
          },
          {
            path: 'create',
            canActivate: [permissionGuard('add_company')],
            data: { breadcrumb: 'Onboard Company' },
            loadComponent: () => import('./features/companies/company-form/company-form.component').then(m => m.CompanyFormComponent)
          },
          {
            path: ':id/edit',
            canActivate: [permissionGuard('change_company')],
            data: { breadcrumb: 'Edit Company' },
            loadComponent: () => import('./features/companies/company-form/company-form.component').then(m => m.CompanyFormComponent)
          }
        ]
      },
      {
        path: 'roles',
        data: { breadcrumb: 'Roles & Permissions' },
        children: [
          {
            path: '',
            canActivate: [permissionGuard('view_role')],
            loadComponent: () => import('./features/roles/roles.component').then(m => m.RolesComponent)
          },
          {
            path: 'create',
            canActivate: [permissionGuard('add_role')],
            data: { breadcrumb: 'Create Role', mode: 'create' },
            loadComponent: () => import('./features/roles/role-form/role-form.component').then(m => m.RoleFormComponent)
          },
          {
            path: ':id/edit',
            canActivate: [permissionGuard('change_role')],
            data: { breadcrumb: 'Edit Role', mode: 'edit' },
            loadComponent: () => import('./features/roles/role-form/role-form.component').then(m => m.RoleFormComponent)
          },
          {
            path: ':id',
            canActivate: [permissionGuard('view_role')],
            data: { breadcrumb: 'Role Details', mode: 'view' },
            loadComponent: () => import('./features/roles/role-form/role-form.component').then(m => m.RoleFormComponent)
          }
        ]
      },
      {
        path: 'users',
        data: { breadcrumb: 'Users' },
        children: [
          {
            path: '',
            canActivate: [permissionGuard('view_user')],
            loadComponent: () => import('./features/users/users.component').then(m => m.UsersComponent)
          },
          {
            path: 'create',
            canActivate: [permissionGuard('add_user')],
            data: { breadcrumb: 'Add User', mode: 'create' },
            loadComponent: () => import('./features/users/user-form/user-form.component').then(m => m.UserFormComponent)
          },
          {
            path: ':id/edit',
            canActivate: [permissionGuard('change_user')],
            data: { breadcrumb: 'Edit User', mode: 'edit' },
            loadComponent: () => import('./features/users/user-form/user-form.component').then(m => m.UserFormComponent)
          },
          {
            path: ':id',
            canActivate: [permissionGuard('view_user')],
            data: { breadcrumb: 'User Details', mode: 'view' },
            loadComponent: () => import('./features/users/user-form/user-form.component').then(m => m.UserFormComponent)
          }
        ]
      },
      {
        path: 'stores',
        data: { breadcrumb: 'Stores' },
        children: [
          {
            path: '',
            canActivate: [permissionGuard('view_store')],
            loadComponent: () => import('./features/stores/stores.component').then(m => m.StoresComponent)
          },
          {
            path: 'create',
            canActivate: [permissionGuard('add_store')],
            data: { breadcrumb: 'Add Store', mode: 'create' },
            loadComponent: () => import('./features/stores/store-form/store-form.component').then(m => m.StoreFormComponent)
          },
          {
            path: ':id/edit',
            canActivate: [permissionGuard('change_store')],
            data: { breadcrumb: 'Edit Store', mode: 'edit' },
            loadComponent: () => import('./features/stores/store-form/store-form.component').then(m => m.StoreFormComponent)
          },
          {
            path: ':id',
            canActivate: [permissionGuard('view_store')],
            data: { breadcrumb: 'Store Details', mode: 'view' },
            loadComponent: () => import('./features/stores/store-form/store-form.component').then(m => m.StoreFormComponent)
          }
        ]
      },
      {
        path: 'logs',
        canActivate: [permissionGuard('view_log')],
        data: { breadcrumb: 'Audit Logs' },
        loadComponent: () => import('./features/audit-logs/audit-logs.component').then(m => m.AuditLogsComponent)
      },
      {
        path: 'riders',
        data: { breadcrumb: 'Riders' },
        children: [
          {
            path: '',
            canActivate: [permissionGuard('view_rider')],
            loadComponent: () => import('./features/riders/riders.component').then(m => m.RidersComponent)
          },
          {
            path: 'create',
            canActivate: [permissionGuard('add_rider')],
            data: { breadcrumb: 'Add Rider', mode: 'create' },
            loadComponent: () => import('./features/riders/rider-form/rider-form.component').then(m => m.RiderFormComponent)
          },
          {
            path: ':id/edit',
            canActivate: [permissionGuard('change_rider')],
            data: { breadcrumb: 'Edit Rider', mode: 'edit' },
            loadComponent: () => import('./features/riders/rider-form/rider-form.component').then(m => m.RiderFormComponent)
          },
          {
            path: ':id',
            canActivate: [permissionGuard('view_rider')],
            data: { breadcrumb: 'Rider Details', mode: 'view' },
            loadComponent: () => import('./features/riders/rider-form/rider-form.component').then(m => m.RiderFormComponent)
          }
        ]
      },
      {
        path: 'access-denied',
        loadComponent: () => import('./features/access-denied/access-denied.component').then(m => m.AccessDeniedComponent)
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
