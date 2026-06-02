import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service.js';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-brand-dark px-4">
      <div class="w-full max-w-md glass-panel p-8 rounded-2xl shadow-2xl relative overflow-hidden transition-all duration-300 hover:shadow-emerald-950/20">
        
        <!-- Decorative subtle colored blob -->
        <div class="absolute -top-10 -right-10 w-32 h-32 bg-brand-accent/10 rounded-full blur-2xl"></div>
        <div class="absolute -bottom-10 -left-10 w-32 h-32 bg-brand-accent/5 rounded-full blur-2xl"></div>

        <div class="text-center mb-8 relative z-10">
          <div class="w-16 h-16 bg-brand-accent/10 text-brand-accent rounded-2xl flex items-center justify-center mx-auto mb-4 border border-brand-accent/20">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
            </svg>
          </div>
          <h1 class="text-3xl font-bold tracking-tight text-white mb-2 font-sans">College Attendance</h1>
          <p class="text-slate-400 text-sm">Professor Authentication Portal</p>
        </div>

        <form (ngSubmit)="onSubmit()" class="space-y-6 relative z-10">
          <div>
            <label class="block text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2" for="email">Email Address</label>
            <input 
              type="email" 
              id="email" 
              name="email" 
              [(ngModel)]="email" 
              required
              class="w-full px-4 py-3 rounded-xl text-slate-100 font-sans glass-input focus:outline-none transition duration-200"
              placeholder="prof@college.edu">
          </div>

          <div>
            <label class="block text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2" for="password">Password</label>
            <input 
              type="password" 
              id="password" 
              name="password" 
              [(ngModel)]="password" 
              required
              class="w-full px-4 py-3 rounded-xl text-slate-100 font-sans glass-input focus:outline-none transition duration-200"
              placeholder="••••••••">
          </div>

          <!-- Error Alert Banner -->
          <div *ngIf="errorMessage()" class="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-xl text-sm flex items-start space-x-2 animate-pulse">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 shrink-0" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd" />
            </svg>
            <span>{{ errorMessage() }}</span>
          </div>

          <button 
            type="submit" 
            [disabled]="isLoading()"
            class="w-full py-3.5 bg-brand-accent hover:bg-emerald-600 disabled:bg-emerald-800 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition duration-200 shadow-lg shadow-emerald-500/20 flex items-center justify-center space-x-2">
            <span *ngIf="!isLoading()">Sign In</span>
            <span *ngIf="isLoading()" class="flex items-center space-x-2">
              <svg class="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span>Authenticating...</span>
            </span>
          </button>
        </form>

        <div class="mt-6 text-center text-xs text-slate-500 relative z-10">
          <p>Seeded testing account: <code class="text-brand-accent/80 font-mono">admin&#64;college.edu</code> / <code class="text-brand-accent/80 font-mono">password123</code></p>
        </div>

      </div>
    </div>
  `
})
export class LoginComponent {
  private authService = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';
  errorMessage = signal<string | null>(null);
  isLoading = signal<boolean>(false);

  onSubmit() {
    if (!this.email || !this.password) {
      this.errorMessage.set('All fields are required.');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.authService.login(this.email, this.password).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err.error?.error || 'Authentication failed. Please verify credentials.');
      }
    });
  }
}
export default LoginComponent;
