import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-access-denied',
  standalone: true,
  imports: [CommonModule, RouterModule, LucideAngularModule],
  template: `
    <div class="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-24 text-center shadow-sm">
      <div class="flex h-16 w-16 items-center justify-center rounded-full bg-rose-50 text-jred">
        <i-lucide name="shield-alert" [size]="32"></i-lucide>
      </div>
      <h2 class="mt-4 font-heading text-xl font-bold text-jblue">403 &middot; Access Denied</h2>
      <p class="mt-1.5 max-w-md text-sm text-slate-500">
        Your role does not have permission to view this page.
      </p>
      <a routerLink="/dashboard"
        class="mt-6 inline-flex items-center gap-2 rounded-xl bg-jred px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-jred/30 transition hover:bg-[#c2193e]">
        <i-lucide name="arrow-left" [size]="16"></i-lucide>
        Back to Dashboard
      </a>
    </div>
  `
})
export class AccessDeniedComponent {}
