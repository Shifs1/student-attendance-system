import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service.js';
import { ApiService } from '../../services/api.service.js';
import { CsvParserService, ParsedStudent, ParsedHoliday } from '../../services/csv-parser.service.js';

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
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
          <div>
            <h1 class="text-4xl font-extrabold text-white tracking-tight">Dashboard Overview</h1>
            <p class="text-slate-400 text-sm mt-1">Manage academic terms, class schedules, and student rosters.</p>
          </div>
          <div class="flex items-center space-x-3">
            <button 
              (click)="showTermModal.set(true)"
              class="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 font-semibold rounded-xl transition duration-150 flex items-center justify-center space-x-2">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>Create Term</span>
            </button>
            <button 
              (click)="showCreateModal.set(true)"
              class="px-5 py-2.5 bg-brand-accent hover:bg-emerald-600 text-white font-semibold rounded-xl shadow-lg shadow-emerald-500/10 transition duration-150 flex items-center justify-center space-x-2">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              <span>Create Course</span>
            </button>
          </div>
        </div>

        <!-- TAB SWITCHER NAV -->
        <div class="flex border-b border-slate-800 gap-2 pb-px mb-8 overflow-x-auto">
          <button 
            (click)="dashboardTab.set('courses')"
            [class]="dashboardTab() === 'courses' ? 'border-brand-accent text-white font-bold' : 'border-transparent text-slate-400 hover:text-slate-200'"
            class="px-5 py-3 border-b-2 text-sm transition duration-150 shrink-0">
            Active Courses ({{ courses().length }})
          </button>
          <button 
            (click)="dashboardTab.set('terms')"
            [class]="dashboardTab() === 'terms' ? 'border-brand-accent text-white font-bold' : 'border-transparent text-slate-400 hover:text-slate-200'"
            class="px-5 py-3 border-b-2 text-sm transition duration-150 shrink-0">
            Academic Terms ({{ terms().length }})
          </button>
        </div>

        <!-- Spinner Loading Page -->
        <div *ngIf="isLoading()" class="flex justify-center py-16">
          <svg class="animate-spin h-8 w-8 text-brand-accent" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>

        <!-- TAB CONTENT: COURSES -->
        <div *ngIf="!isLoading() && dashboardTab() === 'courses'" class="space-y-6 animate-in fade-in duration-200">
          <!-- Analytical Stats Cards -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-4">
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

          <div *ngIf="courses().length === 0" class="glass-panel p-12 text-center rounded-2xl max-w-xl mx-auto mt-8 border-dashed border-2 border-slate-700/50">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-16 w-16 mx-auto mb-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
            </svg>
            <h3 class="text-xl font-bold text-white mb-2">No Active Courses Taught</h3>
            <p class="text-slate-400 text-sm mb-6">Create an academic term, then create your first class and upload a CSV student roster to start tracking attendance.</p>
            <div class="flex items-center justify-center space-x-3">
              <button 
                (click)="showTermModal.set(true)"
                class="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-medium rounded-xl border border-slate-700 transition">
                Create Term
              </button>
              <button 
                (click)="showCreateModal.set(true)"
                class="px-4 py-2.5 bg-brand-accent hover:bg-emerald-600 text-white font-medium rounded-xl transition shadow-lg shadow-emerald-500/10">
                Add Course
              </button>
            </div>
          </div>

          <div *ngIf="courses().length > 0" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div 
              *ngFor="let course of courses()"
              class="glass-panel rounded-2xl transition-all duration-300 hover:-translate-y-1 hover:border-brand-accent/30 hover:shadow-emerald-950/10 hover:shadow-xl group relative overflow-hidden">

              <!-- Delete Button (appears on hover) -->
              <button
                (click)="confirmDeleteCourse(course.id)"
                class="absolute top-3 right-3 z-10 p-1.5 bg-red-500/10 hover:bg-red-500/25 border border-red-500/20 hover:border-red-500/50 text-red-400 hover:text-red-300 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                title="Delete Course">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>

              <div [routerLink]="['/courses', course.id]" class="p-6 cursor-pointer flex flex-col justify-between h-52 relative overflow-hidden">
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

                <!-- Course-wide average attendance display -->
                <div class="mt-2 flex items-center space-x-2">
                  <span class="text-xs text-slate-400">Avg Attendance:</span>
                  <span 
                    [ngClass]="{
                      'text-brand-rose': course.averageAttendance < 75,
                      'text-brand-accent': course.averageAttendance >= 75
                    }"
                    class="text-sm font-bold font-mono">
                    {{ course.averageAttendance }}%
                  </span>
                </div>

                <div class="border-t border-slate-800/80 pt-4 flex items-center justify-between text-xs text-slate-400 mt-auto">
                  <span class="flex items-center space-x-1.5">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                    <span>{{ course.studentCount }} Students</span>
                  </span>
                  <span class="text-brand-accent font-semibold flex items-center space-x-1">
                    <span>View Detail</span>
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 5l7 7-7 7" /></svg>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- TAB CONTENT: TERMS -->
        <div *ngIf="!isLoading() && dashboardTab() === 'terms'" class="space-y-4 animate-in fade-in duration-200">
          <!-- Empty State -->
          <div *ngIf="terms().length === 0" class="glass-panel p-12 text-center rounded-2xl max-w-xl mx-auto border-dashed border-2 border-slate-700/50">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-16 w-16 mx-auto mb-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <h3 class="text-xl font-bold text-white mb-2">No Academic Terms Created</h3>
            <p class="text-slate-400 text-sm mb-6">Create an academic term and upload its holiday list to start scheduling courses.</p>
            <button 
              (click)="showTermModal.set(true)"
              class="px-4 py-2.5 bg-brand-accent hover:bg-emerald-600 text-white font-medium rounded-xl transition shadow-lg shadow-emerald-500/10">
              Create Academic Term
            </button>
          </div>

          <!-- Accordion: one expandable card per term -->
          <div *ngFor="let term of terms()" class="glass-panel rounded-2xl overflow-hidden">

            <!-- Term Header: click to expand / collapse -->
            <div
              (click)="toggleExpandTerm(term.id)"
              class="p-5 flex items-center justify-between cursor-pointer hover:bg-slate-800/30 transition duration-200 group">
              <div class="flex items-center space-x-4">
                <div class="w-10 h-10 bg-brand-accent/10 border border-brand-accent/20 rounded-xl flex items-center justify-center shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-brand-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <div>
                  <div class="flex items-center gap-2 mb-0.5">
                    <span class="px-2 py-0.5 bg-slate-800 text-slate-300 border border-slate-700 rounded text-[10px] font-mono font-bold uppercase">{{ term.name.includes('ODD') ? 'ODD Term' : term.name.includes('EVEN') ? 'EVEN Term' : 'Academic Term' }}</span>
                    <span class="text-slate-500 text-[10px] font-mono">{{ term.holidays.length }} holidays</span>
                  </div>
                  <h3 class="text-base font-bold text-white group-hover:text-brand-accent transition-colors">{{ term.name }}</h3>
                </div>
              </div>
              <div class="flex items-center space-x-3">
                <span class="text-xs text-slate-400 font-mono hidden sm:block">
                  <strong class="text-white">{{ (term.courses || []).length }}</strong> course{{ (term.courses || []).length !== 1 ? 's' : '' }}
                </span>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  class="h-5 w-5 text-slate-400 transition-transform duration-300"
                  [class.rotate-180]="expandedTermId() === term.id"
                  fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>

            <!-- Expanded Body -->
            <div *ngIf="expandedTermId() === term.id" class="border-t border-slate-800 animate-in fade-in slide-in-from-top-2 duration-200">

              <!-- Courses Section -->
              <div class="p-5">
                <div class="flex items-center justify-between mb-4">
                  <h4 class="text-xs font-bold uppercase tracking-wider text-brand-accent">Courses in this Term</h4>
                  <button
                    (click)="openCreateCourseForTerm(term.id)"
                    class="px-3 py-1.5 text-xs bg-brand-accent/10 hover:bg-brand-accent/20 text-brand-accent border border-brand-accent/20 rounded-lg transition flex items-center space-x-1">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
                    </svg>
                    <span>Add Course</span>
                  </button>
                </div>

                <!-- No Courses in this Term -->
                <div *ngIf="(term.courses || []).length === 0" class="text-center py-8 rounded-xl border border-dashed border-slate-700">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10 mx-auto mb-3 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                  </svg>
                  <p class="text-slate-500 text-sm">No courses assigned to this term yet.</p>
                  <p class="text-slate-600 text-xs mt-1">Click "Add Course" above to create one.</p>
                </div>

                <!-- Courses Grid -->
                <div *ngIf="(term.courses || []).length > 0" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div
                    *ngFor="let course of term.courses"
                    class="bg-slate-900/60 border border-slate-800 rounded-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-accent/30 hover:shadow-lg group relative overflow-hidden">

                    <!-- Delete Button -->
                    <button
                      (click)="confirmDeleteCourse(course.id)"
                      class="absolute top-2.5 right-2.5 z-10 p-1.5 bg-red-500/10 hover:bg-red-500/25 border border-red-500/20 hover:border-red-500/50 text-red-400 hover:text-red-300 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                      title="Delete Course">
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>

                    <div [routerLink]="['/courses', course.id]" class="p-4 cursor-pointer flex flex-col gap-3">
                      <div>
                        <div class="flex items-center justify-between mb-1.5">
                          <span class="px-2 py-0.5 bg-brand-accent/15 text-brand-accent border border-brand-accent/20 rounded text-[10px] font-mono font-bold uppercase">{{ course.courseCode }}</span>
                          <span class="text-slate-500 text-[10px] flex items-center space-x-1">
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" /></svg>
                            <span>{{ course.sessionCount }} sessions</span>
                          </span>
                        </div>
                        <h4 class="text-sm font-bold text-white group-hover:text-brand-accent transition-colors line-clamp-1">{{ course.name }}</h4>
                      </div>

                      <div class="flex items-center space-x-2">
                        <span class="text-[10px] text-slate-500">Avg Attendance:</span>
                        <span
                          [ngClass]="{
                            'text-brand-rose': course.averageAttendance < 75,
                            'text-brand-accent': course.averageAttendance >= 75
                          }"
                          class="text-xs font-bold font-mono">
                          {{ course.averageAttendance }}%
                        </span>
                      </div>

                      <div class="border-t border-slate-800/80 pt-2.5 flex items-center justify-between text-[10px] text-slate-400">
                        <span class="flex items-center space-x-1">
                          <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                          <span>{{ course.studentCount }} Students</span>
                        </span>
                        <span class="text-brand-accent font-semibold flex items-center space-x-0.5">
                          <span>View Detail</span>
                          <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 5l7 7-7 7" /></svg>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Holidays Section -->
              <div class="border-t border-slate-800/60 px-5 py-4">
                <span class="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-3">Holidays ({{ term.holidays.length }})</span>
                <div class="max-h-32 overflow-y-auto space-y-1.5 pr-1 text-xs text-slate-400 font-mono">
                  <div *ngFor="let hol of term.holidays" class="flex justify-between bg-slate-800/30 rounded-lg px-3 py-1.5">
                    <span class="text-brand-accent">{{ hol.date.split('T')[0] }}</span>
                    <span class="text-slate-300 font-semibold text-right max-w-[160px] truncate">{{ hol.name }}</span>
                  </div>
                  <div *ngIf="term.holidays.length === 0" class="text-slate-600 text-center py-2">No holidays recorded</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      

      <!-- MODAL: ACADEMIC TERM CREATION -->
      <div *ngIf="showTermModal()" class="fixed inset-0 z-50 overflow-y-auto bg-brand-dark/85 backdrop-blur-md flex items-center justify-center p-4">
        <div class="w-full max-w-2xl bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
          
          <button 
            (click)="closeTermModal()"
            class="absolute top-6 right-6 text-slate-400 hover:text-white p-1.5 bg-slate-800 hover:bg-slate-700 rounded-xl transition">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd" />
            </svg>
          </button>

          <h2 class="text-2xl font-bold text-white mb-2">Create Academic Term</h2>
          <p class="text-slate-400 text-sm mb-6">Enter term name and upload the official holiday list as a CSV file.</p>

          <form (ngSubmit)="onCreateTerm()" class="space-y-6">
            <div>
              <label class="block text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">Academic Term Name</label>
              <input 
                type="text" 
                name="termName" 
                [(ngModel)]="newTermName"
                required
                placeholder="e.g. 2026-27 (ODD) or 2026-27 (EVEN)"
                class="w-full px-4 py-3 rounded-xl text-slate-100 font-sans glass-input focus:outline-none transition">
            </div>

            <!-- HOLIDAY CSV UPLOADER ZONE -->
            <div>
              <label class="block text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">Holidays CSV File</label>
              
              <div 
                (dragover)="onHolidayDragOver($event)"
                (dragleave)="onHolidayDragLeave($event)"
                (drop)="onHolidayDrop($event)"
                [class.border-brand-accent]="isHolidayDragOver()"
                class="border-2 border-dashed border-slate-700 hover:border-brand-accent p-6 rounded-xl text-center bg-slate-950/20 cursor-pointer transition flex flex-col items-center justify-center relative">
                
                <input 
                  type="file" 
                  id="holidayCsvFile" 
                  (change)="onHolidayFileSelected($event)" 
                  accept=".csv"
                  class="absolute inset-0 opacity-0 cursor-pointer">

                <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 text-slate-500 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                
                <p class="text-slate-300 text-xs font-semibold mb-1">Click to upload or drag & drop CSV file</p>
                <p class="text-slate-500 text-[10px]">Headers required: <code class="text-brand-accent font-mono font-bold">Date, name</code></p>
              </div>

              <!-- CSV Parse Errors -->
              <div *ngIf="holidayCsvError()" class="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-xl text-xs flex items-center space-x-2 mt-3 animate-shake">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                <span>{{ holidayCsvError() }}</span>
              </div>

              <!-- CSV Parsed Holidays Preview Grid -->
              <div *ngIf="parsedHolidays().length > 0" class="mt-4 animate-in fade-in duration-200">
                <div class="flex items-center justify-between mb-2">
                  <span class="text-slate-300 text-xs font-semibold uppercase tracking-wider">Parsed Holidays Preview ({{ parsedHolidays().length }} days)</span>
                  <span class="text-brand-accent text-xs font-semibold flex items-center space-x-1">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7" /></svg>
                    <span>CSV Validated</span>
                  </span>
                </div>
                
                <div class="max-h-40 overflow-y-auto border border-slate-800 rounded-xl bg-slate-950/40">
                  <table class="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr class="bg-slate-900 border-b border-slate-800 sticky top-0 text-slate-400 font-semibold uppercase tracking-wider">
                        <th class="px-4 py-2">Date</th>
                        <th class="px-4 py-2">Holiday Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr *ngFor="let hol of parsedHolidays()" class="border-b border-slate-800/50 hover:bg-slate-800/30 text-slate-300">
                        <td class="px-4 py-2 font-mono text-brand-accent">{{ hol.date }}</td>
                        <td class="px-4 py-2 font-semibold text-slate-100">{{ hol.name }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <!-- Error Banner -->
            <div *ngIf="termCreateError()" class="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-xl text-sm flex items-center space-x-2 animate-shake">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
              <span>{{ termCreateError() }}</span>
            </div>

            <div class="border-t border-slate-800 pt-6 flex items-center justify-end space-x-3 mt-8">
              <button 
                type="button" 
                (click)="closeTermModal()"
                class="px-5 py-2.5 text-sm font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 transition rounded-xl">
                Cancel
              </button>
              <button 
                type="submit" 
                [disabled]="isCreatingTerm() || parsedHolidays().length === 0 || !newTermName"
                class="px-5 py-2.5 bg-brand-accent hover:bg-emerald-600 disabled:bg-emerald-950 disabled:cursor-not-allowed disabled:text-slate-500 text-white font-semibold rounded-xl transition shadow-lg shadow-emerald-500/10 flex items-center space-x-2">
                <span *ngIf="!isCreatingTerm()">Save Term</span>
                <span *ngIf="isCreatingTerm()" class="flex items-center space-x-2 animate-spin">
                  <svg class="h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                </span>
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- MODAL: COURSE CREATION + SCHEDULE DATA + ROSTER CSV -->
      <div *ngIf="showCreateModal()" class="fixed inset-0 z-50 overflow-y-auto bg-brand-dark/85 backdrop-blur-md flex items-center justify-center p-4">
        <div class="w-full max-w-3xl bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
          
          <button 
            (click)="closeModal()"
            class="absolute top-6 right-6 text-slate-400 hover:text-white p-1.5 bg-slate-800 hover:bg-slate-700 rounded-xl transition">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd" />
            </svg>
          </button>

          <h2 class="text-2xl font-bold text-white mb-2">Create New Course</h2>
          <p class="text-slate-400 text-sm mb-6">Link the course to an academic term, configure dates, and upload your student roster list.</p>

          <form (ngSubmit)="onCreateCourse()" class="space-y-6">
            <!-- Term & Semester Selectors -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">Academic Term</label>
                <select 
                  name="selectedTermId" 
                  [(ngModel)]="selectedTermId"
                  (change)="onTermChange()"
                  required
                  class="w-full px-4 py-3 rounded-xl text-slate-100 font-sans glass-input focus:outline-none transition">
                  <option value="" disabled class="bg-slate-900">Select Academic Term</option>
                  <option *ngFor="let term of terms()" [value]="term.id" class="bg-slate-900">{{ term.name }}</option>
                </select>
              </div>
              <div>
                <label class="block text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">Semester</label>
                <select 
                  name="selectedSemester" 
                  [(ngModel)]="selectedSemester"
                  [disabled]="!selectedTermId"
                  required
                  class="w-full px-4 py-3 rounded-xl text-slate-100 font-sans glass-input focus:outline-none transition disabled:opacity-50">
                  <option value="" disabled class="bg-slate-900">Select Semester</option>
                  <option *ngFor="let sem of getAvailableSemesters()" [value]="sem" class="bg-slate-900">Semester {{ sem }}</option>
                </select>
              </div>
            </div>

            <!-- Course Info -->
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

            <!-- Important Dates Block -->
            <div class="glass-panel p-4 rounded-xl space-y-4">
              <h3 class="text-xs font-bold uppercase tracking-wider text-brand-accent">Course Schedule & Term Dates</h3>
              
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-slate-400 text-[10px] font-semibold uppercase mb-1">Semester Start Date</label>
                  <input type="date" name="startDate" [(ngModel)]="startDate" class="w-full px-3 py-2 rounded-lg text-slate-200 text-xs glass-input focus:outline-none">
                </div>
                <div>
                  <label class="block text-slate-400 text-[10px] font-semibold uppercase mb-1">Semester End Date</label>
                  <input type="date" name="endDate" [(ngModel)]="endDate" class="w-full px-3 py-2 rounded-lg text-slate-200 text-xs glass-input focus:outline-none">
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-slate-400 text-[10px] font-semibold uppercase mb-1">Mid-Sem Exam Start</label>
                  <input type="date" name="midExamStartDate" [(ngModel)]="midExamStartDate" class="w-full px-3 py-2 rounded-lg text-slate-200 text-xs glass-input focus:outline-none">
                </div>
                <div>
                  <label class="block text-slate-400 text-[10px] font-semibold uppercase mb-1">Mid-Sem Exam End</label>
                  <input type="date" name="midExamEndDate" [(ngModel)]="midExamEndDate" class="w-full px-3 py-2 rounded-lg text-slate-200 text-xs glass-input focus:outline-none">
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-slate-400 text-[10px] font-semibold uppercase mb-1">Re-Mid Exam Start</label>
                  <input type="date" name="reMidExamStartDate" [(ngModel)]="reMidExamStartDate" class="w-full px-3 py-2 rounded-lg text-slate-200 text-xs glass-input focus:outline-none">
                </div>
                <div>
                  <label class="block text-slate-400 text-[10px] font-semibold uppercase mb-1">Re-Mid Exam End</label>
                  <input type="date" name="reMidExamEndDate" [(ngModel)]="reMidExamEndDate" class="w-full px-3 py-2 rounded-lg text-slate-200 text-xs glass-input focus:outline-none">
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-slate-400 text-[10px] font-semibold uppercase mb-1">Term Work Submission Start</label>
                  <input type="date" name="termWorkStartDate" [(ngModel)]="termWorkStartDate" class="w-full px-3 py-2 rounded-lg text-slate-200 text-xs glass-input focus:outline-none">
                </div>
                <div>
                  <label class="block text-slate-400 text-[10px] font-semibold uppercase mb-1">Term Work Submission End</label>
                  <input type="date" name="termWorkEndDate" [(ngModel)]="termWorkEndDate" class="w-full px-3 py-2 rounded-lg text-slate-200 text-xs glass-input focus:outline-none">
                </div>
              </div>
            </div>

            <!-- CSV ROSTER UPLOADER ZONE -->
            <div>
              <label class="block text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">Student Roster CSV</label>
              
              <div 
                (dragover)="onDragOver($event)"
                (dragleave)="onDragLeave($event)"
                (drop)="onDrop($event)"
                [class.border-brand-accent]="isDragOver()"
                class="border-2 border-dashed border-slate-700 hover:border-brand-accent p-6 rounded-xl text-center bg-slate-950/20 cursor-pointer transition flex flex-col items-center justify-center relative">
                
                <input 
                  type="file" 
                  id="csvFile" 
                  (change)="onFileSelected($event)" 
                  accept=".csv"
                  class="absolute inset-0 opacity-0 cursor-pointer">

                <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 text-slate-500 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                
                <p class="text-slate-300 text-xs font-semibold mb-1">Click to upload or drag & drop CSV file</p>
                <p class="text-slate-500 text-[10px]">Headers required: <code class="text-brand-accent font-mono font-bold">Enrollment_number, name, email, Contact, Batch</code></p>
              </div>

              <!-- CSV Parse Errors -->
              <div *ngIf="csvError()" class="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-xl text-xs flex items-center space-x-2 mt-3 animate-shake">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                <span>{{ csvError() }}</span>
              </div>

              <!-- CSV Parsed Students Preview Grid -->
              <div *ngIf="parsedStudents().length > 0" class="mt-4 animate-in fade-in duration-200">
                <div class="flex items-center justify-between mb-2">
                  <span class="text-slate-300 text-xs font-semibold uppercase tracking-wider">Parsed Roster Preview ({{ parsedStudents().length }} students)</span>
                  <span class="text-brand-accent text-xs font-semibold flex items-center space-x-1">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7" /></svg>
                    <span>CSV Validated</span>
                  </span>
                </div>
                
                <div class="max-h-44 overflow-y-auto border border-slate-800 rounded-xl bg-slate-950/40">
                  <table class="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr class="bg-slate-900 border-b border-slate-800 sticky top-0 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                        <th class="px-3 py-2">Enrollment</th>
                        <th class="px-3 py-2">Full Name</th>
                        <th class="px-3 py-2">Email</th>
                        <th class="px-3 py-2">Contact</th>
                        <th class="px-3 py-2">Batch</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr *ngFor="let stud of parsedStudents()" class="border-b border-slate-800/50 hover:bg-slate-800/30 text-slate-300">
                        <td class="px-3 py-2 font-mono text-brand-accent">{{ stud.studentIdCode }}</td>
                        <td class="px-3 py-2 font-semibold text-slate-100">{{ stud.name }}</td>
                        <td class="px-3 py-2 text-slate-400">{{ stud.email }}</td>
                        <td class="px-3 py-2 text-slate-400 font-mono">{{ stud.contact }}</td>
                        <td class="px-3 py-2 text-slate-300 font-bold font-mono">{{ stud.batch }}</td>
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
                [disabled]="isCreating() || parsedStudents().length === 0 || !newCourseCode || !newCourseName || !selectedTermId || !selectedSemester"
                class="px-5 py-2.5 bg-brand-accent hover:bg-emerald-600 disabled:bg-emerald-950 disabled:cursor-not-allowed disabled:text-slate-500 text-white font-semibold rounded-xl shadow-lg shadow-emerald-500/10 transition duration-150 flex items-center space-x-2">
                <span *ngIf="!isCreating()">Create Course & Roster</span>
                <span *ngIf="isCreating()" class="flex items-center space-x-2">
                  <svg class="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>Saving...</span>
                </span>
              </button>
            </div>

          </form>
        </div>
      </div>

      <!-- DELETE COURSE CONFIRMATION MODAL -->
      <div *ngIf="confirmDeleteCourseId()" class="fixed inset-0 z-[60] overflow-y-auto bg-brand-dark/90 backdrop-blur-md flex items-center justify-center p-4">
        <div class="w-full max-w-md bg-slate-900 border border-red-500/20 p-8 rounded-2xl shadow-2xl animate-in fade-in zoom-in-95 duration-200">
          <div class="flex items-center space-x-3 mb-4">
            <div class="w-10 h-10 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center justify-center shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div>
              <h3 class="text-lg font-bold text-white">Delete Course</h3>
              <p class="text-slate-400 text-xs">This action cannot be undone.</p>
            </div>
          </div>
          <p class="text-slate-300 text-sm mb-6">Are you sure you want to delete this course? All sessions, attendance records, and student enrollments will be permanently removed.</p>
          <div class="flex items-center justify-end space-x-3">
            <button
              (click)="confirmDeleteCourseId.set(null)"
              [disabled]="isDeletingCourse()"
              class="px-5 py-2.5 text-sm font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 transition rounded-xl disabled:opacity-50">
              Cancel
            </button>
            <button
              (click)="deleteCourse()"
              [disabled]="isDeletingCourse()"
              class="px-5 py-2.5 bg-red-600 hover:bg-red-700 disabled:bg-red-950 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition flex items-center space-x-2">
              <svg *ngIf="isDeletingCourse()" class="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span>{{ isDeletingCourse() ? 'Deleting...' : 'Delete Course' }}</span>
            </button>
          </div>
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
  terms = signal<any[]>([]);
  dashboardTab = signal<'courses' | 'terms'>('courses');
  isLoading = signal<boolean>(true);

  // Term creation states
  showTermModal = signal<boolean>(false);
  isHolidayDragOver = signal<boolean>(false);
  newTermName = '';
  parsedHolidays = signal<ParsedHoliday[]>([]);
  holidayCsvError = signal<string | null>(null);
  termCreateError = signal<string | null>(null);
  isCreatingTerm = signal<boolean>(false);

  // Course creation states
  showCreateModal = signal<boolean>(false);
  isDragOver = signal<boolean>(false);
  
  selectedTermId = '';
  selectedSemester = '';
  
  newCourseCode = '';
  newCourseName = '';
  
  startDate = '';
  endDate = '';
  midExamStartDate = '';
  midExamEndDate = '';
  reMidExamStartDate = '';
  reMidExamEndDate = '';
  termWorkStartDate = '';
  termWorkEndDate = '';

  parsedStudents = signal<ParsedStudent[]>([]);
  csvError = signal<string | null>(null);
  createError = signal<string | null>(null);
  isCreating = signal<boolean>(false);

  // Delete & expand state
  expandedTermId = signal<string | null>(null);
  confirmDeleteCourseId = signal<string | null>(null);
  isDeletingCourse = signal<boolean>(false);

  ngOnInit() {
    this.fetchData();
  }

  fetchData() {
    this.isLoading.set(true);
    this.apiService.getCourses().subscribe({
      next: (coursesData) => {
        this.courses.set(coursesData);
        this.apiService.getAcademicTerms().subscribe({
          next: (termsData) => {
            this.terms.set(termsData);
            this.isLoading.set(false);
          },
          error: () => {
            this.isLoading.set(false);
          }
        });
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

  // SEMESTER SELECTOR LOGIC (FR-1.2)
  getAvailableSemesters(): number[] {
    const selectedTerm = this.terms().find(t => t.id === this.selectedTermId);
    if (!selectedTerm) return [];
    const termNameUpper = selectedTerm.name.toUpperCase();
    if (termNameUpper.includes('ODD')) {
      return [1, 3, 5, 7];
    } else if (termNameUpper.includes('EVEN')) {
      return [2, 4, 6, 8];
    }
    return [];
  }

  onTermChange() {
    this.selectedSemester = '';
  }

  // Drag Drop Handlers for Course Roster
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

  // Holiday CSV Upload Drag Drop Handlers (FR-1.6)
  onHolidayDragOver(event: DragEvent) {
    event.preventDefault();
    this.isHolidayDragOver.set(true);
  }

  onHolidayDragLeave(event: DragEvent) {
    event.preventDefault();
    this.isHolidayDragOver.set(false);
  }

  onHolidayDrop(event: DragEvent) {
    event.preventDefault();
    this.isHolidayDragOver.set(false);
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.processHolidayFile(files[0]);
    }
  }

  onHolidayFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.processHolidayFile(input.files[0]);
    }
  }

  processHolidayFile(file: File) {
    if (!file.name.endsWith('.csv')) {
      this.holidayCsvError.set('Only CSV files are supported.');
      this.parsedHolidays.set([]);
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      try {
        const list = this.csvParser.parseHolidays(text);
        this.parsedHolidays.set(list);
        this.holidayCsvError.set(null);
      } catch (err: any) {
        this.holidayCsvError.set(err.message || 'Error parsing holidays CSV.');
        this.parsedHolidays.set([]);
      }
    };
    reader.readAsText(file);
  }

  closeModal() {
    this.showCreateModal.set(false);
    this.newCourseCode = '';
    this.newCourseName = '';
    this.selectedTermId = '';
    this.selectedSemester = '';
    this.startDate = '';
    this.endDate = '';
    this.midExamStartDate = '';
    this.midExamEndDate = '';
    this.reMidExamStartDate = '';
    this.reMidExamEndDate = '';
    this.termWorkStartDate = '';
    this.termWorkEndDate = '';
    this.parsedStudents.set([]);
    this.csvError.set(null);
    this.createError.set(null);
  }

  closeTermModal() {
    this.showTermModal.set(false);
    this.newTermName = '';
    this.parsedHolidays.set([]);
    this.holidayCsvError.set(null);
    this.termCreateError.set(null);
  }

  onCreateTerm() {
    if (!this.newTermName || this.parsedHolidays().length === 0) {
      this.termCreateError.set('Please fill out all fields and upload holiday CSV file.');
      return;
    }

    this.isCreatingTerm.set(true);
    this.termCreateError.set(null);

    this.apiService.createAcademicTerm(
      this.newTermName.trim(),
      this.parsedHolidays()
    ).subscribe({
      next: () => {
        this.isCreatingTerm.set(false);
        this.closeTermModal();
        this.dashboardTab.set('terms');
        this.fetchData(); // reload
      },
      error: (err) => {
        this.isCreatingTerm.set(false);
        this.termCreateError.set(err.error?.error || 'Failed to create academic term.');
      }
    });
  }

  onCreateCourse() {
    if (!this.newCourseCode || !this.newCourseName || !this.selectedTermId || !this.selectedSemester || this.parsedStudents().length === 0) {
      this.createError.set('Please fill out all fields and verify roster CSV upload.');
      return;
    }

    this.isCreating.set(true);
    this.createError.set(null);

    const payload = {
      courseCode: this.newCourseCode.trim(),
      name: this.newCourseName.trim(),
      termId: this.selectedTermId,
      semester: this.selectedSemester,
      startDate: this.startDate || null,
      endDate: this.endDate || null,
      midExamStartDate: this.midExamStartDate || null,
      midExamEndDate: this.midExamEndDate || null,
      reMidExamStartDate: this.reMidExamStartDate || null,
      reMidExamEndDate: this.reMidExamEndDate || null,
      termWorkStartDate: this.termWorkStartDate || null,
      termWorkEndDate: this.termWorkEndDate || null,
      students: this.parsedStudents()
    };

    this.apiService.createCourse(payload).subscribe({
      next: () => {
        this.isCreating.set(false);
        this.closeModal();
        this.fetchData(); // reload
      },
      error: (err) => {
        this.isCreating.set(false);
        this.createError.set(err.error?.error || 'Failed to create course. A course with this code may already exist.');
      }
    });
  }

  toggleExpandTerm(termId: string) {
    this.expandedTermId.set(this.expandedTermId() === termId ? null : termId);
  }

  openCreateCourseForTerm(termId: string) {
    this.selectedTermId = termId;
    this.showCreateModal.set(true);
  }

  confirmDeleteCourse(courseId: string) {
    this.confirmDeleteCourseId.set(courseId);
  }

  deleteCourse() {
    const courseId = this.confirmDeleteCourseId();
    if (!courseId) return;
    this.isDeletingCourse.set(true);
    this.apiService.deleteCourse(courseId).subscribe({
      next: () => {
        this.isDeletingCourse.set(false);
        this.confirmDeleteCourseId.set(null);
        this.fetchData();
      },
      error: (err) => {
        this.isDeletingCourse.set(false);
        console.error('Delete course error:', err);
      }
    });
  }
}
export default DashboardComponent;
