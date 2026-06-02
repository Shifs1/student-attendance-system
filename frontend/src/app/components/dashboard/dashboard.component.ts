import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service.js';
import { ApiService } from '../../services/api.service.js';
import { CsvParserService, ParsedStudent } from '../../services/csv-parser.service.js';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="min-h-screen bg-brand-dark pb-12">
      <!-- Nav Header -->
      <header class="border-b border-slate-800 bg-slate-900/60 backdrop-blur-md sticky top-0 z-40">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div class="flex items-center space-x-3">
            <div class="w-10 h-10 bg-brand-accent/10 text-brand-accent rounded-xl flex items-center justify-center border border-brand-accent/15">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <span class="text-xl font-bold tracking-tight text-white">CAS Dashboard</span>
          </div>

          <div class="flex items-center space-x-4">
            <div class="text-right hidden sm:block">
              <p class="text-slate-100 font-semibold text-sm">{{ authService.currentUser()?.name }}</p>
              <p class="text-slate-400 text-xs">{{ authService.currentUser()?.email }}</p>
            </div>
            <button 
              (click)="authService.logout()"
              class="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 transition duration-150 rounded-xl border border-slate-700/50">
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        <!-- Top Title & Quick Actions -->
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8 gap-4">
          <div>
            <h1 class="text-4xl font-extrabold text-white tracking-tight">Active Courses</h1>
            <p class="text-slate-400 text-sm mt-1">Manage classes, import rosters, and track manual attendance logs.</p>
          </div>
          <button 
            (click)="showCreateModal.set(true)"
            class="px-5 py-3 bg-brand-accent hover:bg-emerald-600 text-white font-semibold rounded-xl shadow-lg shadow-emerald-500/10 transition duration-150 flex items-center justify-center space-x-2 self-start sm:self-center">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            <span>Create Course</span>
          </button>
        </div>

        <!-- Analytical Stats Cards -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-10">
          <div class="glass-panel p-6 rounded-2xl relative overflow-hidden">
            <div class="absolute -right-6 -bottom-6 text-slate-800/10 shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-24 w-24" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
            </div>
            <p class="text-slate-400 text-xs font-semibold uppercase tracking-wider">Courses Taught</p>
            <h2 class="text-4xl font-extrabold text-white mt-2">{{ courses().length }}</h2>
          </div>

          <div class="glass-panel p-6 rounded-2xl relative overflow-hidden">
            <div class="absolute -right-6 -bottom-6 text-slate-800/10 shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-24 w-24" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
            </div>
            <p class="text-slate-400 text-xs font-semibold uppercase tracking-wider">Total Enrolled Students</p>
            <h2 class="text-4xl font-extrabold text-white mt-2">{{ getTotalStudents() }}</h2>
          </div>

          <div class="glass-panel p-6 rounded-2xl relative overflow-hidden">
            <div class="absolute -right-6 -bottom-6 text-slate-800/10 shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-24 w-24" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            </div>
            <p class="text-slate-400 text-xs font-semibold uppercase tracking-wider">Sessions Tracked</p>
            <h2 class="text-4xl font-extrabold text-white mt-2">{{ getTotalSessions() }}</h2>
          </div>
        </div>

        <!-- Empty State vs Course Grid -->
        <div *ngIf="isLoading()" class="flex justify-center py-16">
          <svg class="animate-spin h-8 w-8 text-brand-accent" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>

        <div *ngIf="!isLoading() && courses().length === 0" class="glass-panel p-12 text-center rounded-2xl max-w-xl mx-auto mt-8 border-dashed border-2 border-slate-700/50">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-16 w-16 mx-auto mb-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
          </svg>
          <h3 class="text-xl font-bold text-white mb-2">No Active Courses Taught</h3>
          <p class="text-slate-400 text-sm mb-6">Create your first class and upload a CSV student roster to start tracking attendance.</p>
          <button 
            (click)="showCreateModal.set(true)"
            class="px-4 py-2.5 bg-brand-accent hover:bg-emerald-600 text-white font-medium rounded-xl transition duration-150 inline-flex items-center space-x-2 shadow-lg shadow-emerald-500/10">
            <span>Add Course</span>
          </button>
        </div>

        <div *ngIf="!isLoading() && courses().length > 0" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div 
            *ngFor="let course of courses()"
            [routerLink]="['/courses', course.id]"
            class="glass-panel p-6 rounded-2xl cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:border-brand-accent/30 hover:shadow-emerald-950/10 hover:shadow-xl group flex flex-col justify-between h-48 relative overflow-hidden">
            
            <div class="absolute -top-10 -right-10 w-24 h-24 bg-brand-accent/5 rounded-full blur-xl group-hover:bg-brand-accent/10 transition-colors"></div>

            <div>
              <div class="flex items-center justify-between mb-2">
                <span class="px-2.5 py-1 bg-brand-accent/15 text-brand-accent border border-brand-accent/20 rounded-lg text-xs font-mono font-semibold uppercase">{{ course.courseCode }}</span>
                <span class="text-slate-500 text-xs flex items-center space-x-1">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" /></svg>
                  <span>{{ course.sessionCount }} sessions</span>
                </span>
              </div>
              <h3 class="text-lg font-bold text-white tracking-tight group-hover:text-brand-accent transition-colors line-clamp-1">{{ course.name }}</h3>
            </div>

            <div class="border-t border-slate-800/80 pt-4 flex items-center justify-between text-xs text-slate-400 mt-auto">
              <span class="flex items-center space-x-1.5">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                <span>{{ course.studentCount }} Students enrolled</span>
              </span>
              <span class="text-brand-accent font-semibold flex items-center space-x-1">
                <span>View</span>
                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 5l7 7-7 7" /></svg>
              </span>
            </div>
          </div>
        </div>
      </main>

      <!-- MODAL: COURSE CREATION + CSV ROSTER INGESTION -->
      <div *ngIf="showCreateModal()" class="fixed inset-0 z-50 overflow-y-auto bg-brand-dark/85 backdrop-blur-md flex items-center justify-center p-4">
        <div class="w-full max-w-2xl bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
          
          <button 
            (click)="closeModal()"
            class="absolute top-6 right-6 text-slate-400 hover:text-white p-1.5 bg-slate-800 hover:bg-slate-700 rounded-xl transition">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd" />
            </svg>
          </button>

          <h2 class="text-2xl font-bold text-white mb-2">Create New Course</h2>
          <p class="text-slate-400 text-sm mb-6">Enter class details and upload your student roster list formatted as a CSV.</p>

          <form (ngSubmit)="onCreateCourse()" class="space-y-6">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">Course Code</label>
                <input 
                  type="text" 
                  name="modalCode" 
                  [(ngModel)]="newCourseCode"
                  required
                  placeholder="e.g. CS-301"
                  class="w-full px-4 py-3 rounded-xl text-slate-100 font-sans glass-input focus:outline-none transition">
              </div>
              <div>
                <label class="block text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">Course Name</label>
                <input 
                  type="text" 
                  name="modalName" 
                  [(ngModel)]="newCourseName"
                  required
                  placeholder="e.g. Software Engineering"
                  class="w-full px-4 py-3 rounded-xl text-slate-100 font-sans glass-input focus:outline-none transition">
              </div>
            </div>

            <!-- CSV UPLOADER ZONE -->
            <div>
              <label class="block text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">Student Roster CSV</label>
              
              <div 
                (dragover)="onDragOver($event)"
                (dragleave)="onDragLeave($event)"
                (drop)="onDrop($event)"
                [class.border-brand-accent]="isDragOver()"
                class="border-2 border-dashed border-slate-700 hover:border-brand-accent p-8 rounded-xl text-center bg-slate-950/20 cursor-pointer transition flex flex-col items-center justify-center relative">
                
                <input 
                  type="file" 
                  id="csvFile" 
                  (change)="onFileSelected($event)" 
                  accept=".csv"
                  class="absolute inset-0 opacity-0 cursor-pointer">

                <svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10 text-slate-500 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                
                <p class="text-slate-300 text-sm font-semibold mb-1">Click to upload or drag & drop CSV file</p>
                <p class="text-slate-500 text-xs">Headers required: <code class="text-brand-accent font-mono font-bold">student_id, name, email</code></p>
              </div>

              <!-- CSV Parse Errors -->
              <div *ngIf="csvError()" class="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-xl text-xs flex items-center space-x-2 mt-3 animate-shake">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                <span>{{ csvError() }}</span>
              </div>

              <!-- CSV Parsed Students Preview Grid -->
              <div *ngIf="parsedStudents().length > 0" class="mt-4">
                <div class="flex items-center justify-between mb-2">
                  <span class="text-slate-300 text-xs font-semibold uppercase tracking-wider">Parsed Roster Preview ({{ parsedStudents().length }} students)</span>
                  <span class="text-brand-accent text-xs font-semibold flex items-center space-x-1">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7" /></svg>
                    <span>CSV Validated</span>
                  </span>
                </div>
                
                <div class="max-h-48 overflow-y-auto border border-slate-800 rounded-xl bg-slate-950/40">
                  <table class="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr class="bg-slate-900 border-b border-slate-800 sticky top-0 text-slate-400 font-semibold uppercase tracking-wider">
                        <th class="px-4 py-2">ID</th>
                        <th class="px-4 py-2">Full Name</th>
                        <th class="px-4 py-2">Email</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr *ngFor="let stud of parsedStudents()" class="border-b border-slate-800/50 hover:bg-slate-800/30 text-slate-300">
                        <td class="px-4 py-2 font-mono text-brand-accent">{{ stud.studentIdCode }}</td>
                        <td class="px-4 py-2 font-semibold text-slate-100">{{ stud.name }}</td>
                        <td class="px-4 py-2 text-slate-400">{{ stud.email }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <!-- Error Banner -->
            <div *ngIf="createError()" class="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-xl text-sm flex items-center space-x-2 animate-shake">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
              <span>{{ createError() }}</span>
            </div>

            <div class="border-t border-slate-800 pt-6 flex items-center justify-end space-x-3 mt-8">
              <button 
                type="button" 
                (click)="closeModal()"
                class="px-5 py-2.5 text-sm font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 transition duration-150 rounded-xl">
                Cancel
              </button>
              <button 
                type="submit" 
                [disabled]="isCreating() || parsedStudents().length === 0 || !newCourseCode || !newCourseName"
                class="px-5 py-2.5 bg-brand-accent hover:bg-emerald-600 disabled:bg-emerald-950 disabled:cursor-not-allowed disabled:text-slate-500 text-white font-semibold rounded-xl shadow-lg shadow-emerald-500/10 transition duration-150 flex items-center space-x-2">
                <span *ngIf="!isCreating()">Create & Import</span>
                <span *ngIf="isCreating()" class="flex items-center space-x-2">
                  <svg class="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>Saving Course...</span>
                </span>
              </button>
            </div>

          </form>
        </div>
      </div>

    </div>
  `
})
export class DashboardComponent implements OnInit {
  authService = inject(AuthService);
  private apiService = inject(ApiService);
  private csvParser = inject(CsvParserService);

  courses = signal<any[]>([]);
  isLoading = signal<boolean>(true);

  // Modal creation states
  showCreateModal = signal<boolean>(false);
  isDragOver = signal<boolean>(false);
  newCourseCode = '';
  newCourseName = '';
  parsedStudents = signal<ParsedStudent[]>([]);
  csvError = signal<string | null>(null);
  createError = signal<string | null>(null);
  isCreating = signal<boolean>(false);

  ngOnInit() {
    this.fetchCourses();
  }

  fetchCourses() {
    this.apiService.getCourses().subscribe({
      next: (data) => {
        this.courses.set(data);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  getTotalStudents(): number {
    return this.courses().reduce((sum, course) => sum + course.studentCount, 0);
  }

  getTotalSessions(): number {
    return this.courses().reduce((sum, course) => sum + course.sessionCount, 0);
  }

  // Drag Drop Handlers
  onDragOver(event: DragEvent) {
    event.preventDefault();
    this.isDragOver.set(true);
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    this.isDragOver.set(false);
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    this.isDragOver.set(false);
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.processFile(files[0]);
    }
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.processFile(input.files[0]);
    }
  }

  processFile(file: File) {
    if (!file.name.endsWith('.csv')) {
      this.csvError.set('Only CSV files are supported.');
      this.parsedStudents.set([]);
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      try {
        const list = this.csvParser.parseRoster(text);
        this.parsedStudents.set(list);
        this.csvError.set(null);
      } catch (err: any) {
        this.csvError.set(err.message || 'Error parsing CSV file.');
        this.parsedStudents.set([]);
      }
    };
    reader.readAsText(file);
  }

  closeModal() {
    this.showCreateModal.set(false);
    this.newCourseCode = '';
    this.newCourseName = '';
    this.parsedStudents.set([]);
    this.csvError.set(null);
    this.createError.set(null);
  }

  onCreateCourse() {
    if (!this.newCourseCode || !this.newCourseName || this.parsedStudents().length === 0) {
      this.createError.set('Please fill out all fields and verify roster CSV upload.');
      return;
    }

    this.isCreating.set(true);
    this.createError.set(null);

    this.apiService.createCourse(
      this.newCourseCode.trim(),
      this.newCourseName.trim(),
      this.parsedStudents()
    ).subscribe({
      next: () => {
        this.isCreating.set(false);
        this.closeModal();
        this.fetchCourses(); // reload courses
      },
      error: (err) => {
        this.isCreating.set(false);
        this.createError.set(err.error?.error || 'Failed to create course. A course with this code may already exist.');
      }
    });
  }
}
export default DashboardComponent;
