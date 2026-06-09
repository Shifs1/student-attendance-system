import { Component, OnInit, inject, signal, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { ApiService } from '../../services/api.service.js';

@Component({
  selector: 'app-course-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="min-h-screen bg-brand-dark pb-12">
      <!-- Nav Header -->
      <header class="border-b border-slate-800 bg-slate-900/60 backdrop-blur-md sticky top-0 z-40">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div class="flex items-center space-x-4">
            <a 
              routerLink="/dashboard"
              class="p-2 hover:bg-slate-800 rounded-xl text-slate-400 hover:text-white transition flex items-center justify-center border border-transparent hover:border-slate-700/50">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </a>
            <div>
              <span class="px-2 py-0.5 bg-slate-800 text-slate-300 border border-slate-700 rounded-md text-[10px] font-mono font-semibold uppercase tracking-wider">{{ courseInfo()?.courseCode }}</span>
              <h1 class="text-lg font-bold text-white tracking-tight line-clamp-1 mt-0.5">{{ courseInfo()?.name }}</h1>
            </div>
          </div>

          <span class="text-xs text-slate-500 hidden sm:inline-flex items-center space-x-1.5 px-3 py-1 bg-slate-800/40 rounded-full border border-slate-800">
            <span class="w-1.5 h-1.5 rounded-full bg-brand-accent animate-pulse"></span>
            <span>Connected Database</span>
          </span>
        </div>
      </header>

      <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        <!-- Spinner Loading Page -->
        <div *ngIf="isLoading()" class="flex justify-center py-24">
          <svg class="animate-spin h-8 w-8 text-brand-accent" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>

        <div *ngIf="!isLoading()" class="space-y-6">
          
          <!-- TAB SWITCHER NAV -->
          <div class="flex border-b border-slate-800 gap-2 pb-px overflow-x-auto">
            <button 
              (click)="currentTab.set('take')"
              [class]="currentTab() === 'take' ? 'border-brand-accent text-white font-bold' : 'border-transparent text-slate-400 hover:text-slate-200'"
              class="px-5 py-3 border-b-2 text-sm transition duration-150 shrink-0">
              Take Attendance
            </button>
            <button 
              (click)="currentTab.set('grid')"
              [class]="currentTab() === 'grid' ? 'border-brand-accent text-white font-bold' : 'border-transparent text-slate-400 hover:text-slate-200'"
              class="px-5 py-3 border-b-2 text-sm transition duration-150 shrink-0">
              Interactive Grid Matrix
            </button>
            <button 
              (click)="currentTab.set('export')"
              [class]="currentTab() === 'export' ? 'border-brand-accent text-white font-bold' : 'border-transparent text-slate-400 hover:text-slate-200'"
              class="px-5 py-3 border-b-2 text-sm transition duration-150 shrink-0">
              Analytics & Reports
            </button>
          </div>

          <!-- ========================================================= -->
          <!-- TAB 1: TAKE ATTENDANCE CHECKLIST -->
          <!-- ========================================================= -->
          <div *ngIf="currentTab() === 'take'" class="space-y-6 animate-in fade-in duration-200">
            <div class="glass-panel p-6 rounded-2xl space-y-4">
              <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <h2 class="text-xl font-bold text-white">Record New Session</h2>
                  <p class="text-slate-400 text-xs mt-1">Configure session details and mark student attendance.</p>
                </div>
                
                <!-- Date picker & Session Type Selector -->
                <div class="flex flex-wrap items-center gap-3">
                  <div class="flex flex-col">
                    <label class="text-[10px] text-slate-500 font-semibold uppercase mb-1">Session Date</label>
                    <input 
                      type="date" 
                      [(ngModel)]="sessionDate"
                      class="px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-brand-accent">
                  </div>
                  
                  <div class="flex flex-col">
                    <label class="text-[10px] text-slate-500 font-semibold uppercase mb-1">Session Type</label>
                    <select 
                      [(ngModel)]="sessionType"
                      (change)="onSessionTypeChange()"
                      class="px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-brand-accent">
                      <option value="LECTURE">Lecture Session</option>
                      <option value="LAB">Lab Session</option>
                    </select>
                  </div>

                  <div *ngIf="sessionType === 'LAB'" class="flex flex-col animate-in fade-in slide-in-from-left-2 duration-200">
                    <label class="text-[10px] text-slate-500 font-semibold uppercase mb-1">Select Batch</label>
                    <select 
                      [(ngModel)]="selectedBatch"
                      (change)="onBatchChange()"
                      class="px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-brand-accent">
                      <option value="" disabled>Select Batch</option>
                      <option value="A1">Batch A1</option>
                      <option value="A2">Batch A2</option>
                      <option value="A3">Batch A3</option>
                      <option value="A4">Batch A4</option>
                      <option value="A5">Batch A5</option>
                    </select>
                  </div>
                </div>
              </div>

              <!-- Quick action bulk markers -->
              <div class="flex items-center space-x-2 pt-2 border-t border-slate-800/60">
                <span class="text-xs text-slate-400 mr-2">Quick Actions:</span>
                <button 
                  (click)="bulkMark('PRESENT')"
                  class="px-3 py-1.5 text-xs font-semibold bg-emerald-500/10 border border-emerald-500/20 text-brand-accent hover:bg-emerald-500/20 rounded-lg transition duration-150">
                  Mark All Present
                </button>
                <button 
                  (click)="bulkMark('ABSENT')"
                  class="px-3 py-1.5 text-xs font-semibold bg-red-500/10 border border-red-500/20 text-brand-rose hover:bg-red-500/20 rounded-lg transition duration-150">
                  Mark All Absent
                </button>
              </div>
            </div>

            <!-- Student Checklist table -->
            <div class="glass-panel rounded-2xl overflow-hidden">
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="bg-slate-900/80 border-b border-slate-800 text-xs text-slate-400 font-semibold uppercase tracking-wider">
                    <th class="px-6 py-4">Enrollment Number</th>
                    <th class="px-6 py-4">Full Name</th>
                    <th class="px-6 py-4">Contact & Batch</th>
                    <th class="px-6 py-4 text-right">Attendance Status</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-800/60">
                  <tr *ngFor="let stud of getFilteredStudents()" class="hover:bg-slate-800/20 text-slate-300 transition-colors">
                    <td class="px-6 py-4 font-mono text-slate-400 text-sm">{{ stud.studentIdCode }}</td>
                    <td class="px-6 py-4">
                      <div class="font-semibold text-slate-100">{{ stud.name }}</div>
                      <div class="text-xs text-slate-500">{{ stud.email }}</div>
                    </td>
                    <td class="px-6 py-4">
                      <div class="text-xs text-slate-300 font-mono">{{ stud.contact || 'N/A' }}</div>
                      <span class="inline-block px-2 py-0.5 bg-slate-800 text-slate-300 border border-slate-700 rounded-md text-[10px] font-mono font-bold mt-1 uppercase">{{ stud.batch || 'N/A' }}</span>
                    </td>
                    <td class="px-6 py-4 text-right">
                      <!-- Segmented Present / Absent Control (FR-3.4) -->
                      <div class="inline-flex rounded-xl bg-slate-950 p-1 border border-slate-800">
                        <button 
                          (click)="setChecklistStatus(stud.id, 'PRESENT')"
                          [class]="checklistMap[stud.id] === 'PRESENT' ? 'bg-brand-accent text-slate-950 font-bold shadow-md shadow-emerald-500/10' : 'text-slate-400 hover:text-white'"
                          class="px-4 py-2 rounded-lg text-xs font-semibold transition duration-150">
                          Present
                        </button>
                        <button 
                          (click)="setChecklistStatus(stud.id, 'ABSENT')"
                          [class]="checklistMap[stud.id] === 'ABSENT' ? 'bg-brand-rose text-white font-bold shadow-md shadow-red-500/10' : 'text-slate-400 hover:text-white'"
                          class="px-4 py-2 rounded-lg text-xs font-semibold transition duration-150">
                          Absent
                        </button>
                      </div>
                    </td>
                  </tr>
                  <tr *ngIf="getFilteredStudents().length === 0">
                    <td colspan="4" class="px-6 py-12 text-center text-slate-500 italic text-sm">
                      No students found for this batch/selection.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Submit Attendance Footer with Progress Tracker -->
            <div class="flex flex-col sm:flex-row items-center justify-between gap-4 glass-panel p-6 rounded-2xl">
              <div class="w-full sm:w-1/2 space-y-2">
                <div class="flex items-center justify-between text-xs sm:text-sm text-slate-400">
                  <span>Progress Tracker:</span>
                  <span class="text-white font-bold font-mono">{{ getMarkedCount() }} / {{ getFilteredStudents().length }} marked ({{ getMarkedProgress() }}%)</span>
                </div>
                <!-- Premium Progress Bar (FR-3.6) -->
                <div class="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
                  <div 
                    class="bg-brand-accent h-full rounded-full transition-all duration-300 shadow-md shadow-emerald-500/30"
                    [style.width.%]="getMarkedProgress()">
                  </div>
                </div>
              </div>

              <button 
                (click)="onSubmitAttendance()"
                [disabled]="isSubmitting() || getFilteredStudents().length === 0"
                class="w-full sm:w-auto px-6 py-3 bg-brand-accent hover:bg-emerald-600 disabled:bg-emerald-950 disabled:cursor-not-allowed disabled:text-slate-500 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/10 transition duration-150 flex items-center justify-center space-x-2">
                <span *ngIf="!isSubmitting()">Submit Attendance</span>
                <span *ngIf="isSubmitting()" class="flex items-center space-x-2">
                  <svg class="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>Saving Session...</span>
                </span>
              </button>
            </div>
          </div>

          <!-- ========================================================= -->
          <!-- TAB 2: INTERACTIVE GRID MATRIX -->
          <!-- ========================================================= -->
          <div *ngIf="currentTab() === 'grid'" class="space-y-4 animate-in fade-in duration-200">
            <!-- Institutional Grid Header (FR-4.1) -->
            <div class="glass-panel p-6 rounded-2xl space-y-2 border border-slate-800">
              <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-800/80 pb-3 gap-2">
                <div>
                  <h3 class="text-xs font-semibold tracking-wider text-brand-accent uppercase">College</h3>
                  <h2 class="text-lg font-bold text-white">Government Engineering College Bharuch</h2>
                </div>
                <div class="sm:text-right">
                  <h3 class="text-xs font-semibold tracking-wider text-brand-accent uppercase">Department</h3>
                  <h2 class="text-sm font-bold text-slate-200">Computer Engineering</h2>
                </div>
              </div>
              <div class="grid grid-cols-2 gap-4 pt-1 text-xs">
                <div>
                  <span class="text-slate-500 uppercase tracking-wider font-semibold">Course:</span>
                  <span class="text-slate-100 font-bold ml-1">{{ courseInfo()?.name }}</span>
                </div>
                <div class="text-right">
                  <span class="text-slate-500 uppercase tracking-wider font-semibold">Semester:</span>
                  <span class="text-slate-100 font-bold ml-1">Sem {{ courseInfo()?.semester }}</span>
                </div>
              </div>
            </div>

            <!-- Spreadsheet Horizontal Scroller -->
            <div class="glass-panel rounded-2xl overflow-hidden border border-slate-800">
              <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr class="bg-slate-900 border-b border-slate-800 text-slate-300 font-semibold uppercase tracking-wider text-xs select-none">
                      <th class="px-6 py-4 min-w-[220px] border-r border-slate-800/80 sticky left-0 bg-slate-900 z-10">Student</th>
                      <th class="px-6 py-4 text-center min-w-[100px] border-r border-slate-800/80">Rate</th>
                      
                      <!-- Dates columns -->
                      <th 
                        *ngFor="let session of sessions" 
                        class="px-4 py-4 text-center min-w-[100px] border-r border-slate-800/60">
                        <div class="font-bold text-slate-200">{{ formatDate(session.date) }}</div>
                        <div class="text-[9px] text-slate-500 mt-0.5 tracking-wider font-mono">
                          {{ session.sessionType }} {{ session.batch ? '(' + session.batch + ')' : '' }}
                        </div>
                      </th>

                      <th *ngIf="sessions.length === 0" class="px-6 py-4 text-center text-slate-500 italic">No Sessions Held</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-800/80">
                    <tr *ngFor="let stud of students" class="hover:bg-slate-800/10 text-slate-300">
                      
                      <!-- Student sticky column (conditional soft red highlighting under 75% - FR-4.3) -->
                      <td 
                        [ngClass]="{
                          'bg-red-500/5 text-brand-rose': calculateAttendanceRate(stud.id) < 75,
                          'bg-slate-900/90': calculateAttendanceRate(stud.id) >= 75
                        }"
                        class="px-6 py-3.5 border-r border-slate-800/80 sticky left-0 backdrop-blur-sm z-10 font-medium">
                        <div class="font-bold tracking-tight line-clamp-1" [class.text-brand-rose]="calculateAttendanceRate(stud.id) < 75" [class.text-white]="calculateAttendanceRate(stud.id) >= 75">{{ stud.name }}</div>
                        <div class="text-[10px] text-slate-500 font-mono mt-0.5">{{ stud.studentIdCode }} | Batch {{ stud.batch || 'N/A' }}</div>
                      </td>

                      <!-- Calculated Rate -->
                      <td 
                        [ngClass]="{
                          'bg-red-500/10 text-brand-rose': calculateAttendanceRate(stud.id) < 75,
                          'text-brand-accent': calculateAttendanceRate(stud.id) >= 75
                        }"
                        class="px-6 py-3.5 border-r border-slate-800/80 text-center font-mono font-bold">
                        {{ calculateAttendanceRate(stud.id) }}%
                      </td>

                      <!-- Attendance status cells with cycle interaction (FR-4.4) -->
                      <td 
                        *ngFor="let session of sessions"
                        (click)="cycleCellStatus(session.id, stud.id)"
                        [ngClass]="{ 'bg-slate-950/20': !savingCells[session.id + '-' + stud.id] }"
                        class="p-1 border-r border-slate-800/50 text-center cursor-pointer transition select-none hover:bg-slate-800/40 relative">
                        
                        <div class="flex items-center justify-center h-8 w-full rounded-lg font-mono font-bold text-xs">
                          <!-- Status indicators -->
                          <span 
                            *ngIf="attendanceMap[session.id]?.[stud.id] === 'PRESENT'"
                            class="text-brand-accent shrink-0">P</span>
                          <span 
                            *ngIf="attendanceMap[session.id]?.[stud.id] === 'ABSENT'"
                            class="text-brand-rose shrink-0">A</span>
                          <span 
                            *ngIf="attendanceMap[session.id]?.[stud.id] === 'LATE'"
                            class="text-brand-amber shrink-0">L</span>
                          <span 
                            *ngIf="!attendanceMap[session.id]?.[stud.id]"
                            class="text-slate-600 shrink-0 italic">-</span>
                          
                          <!-- Inline mini saver animation (FR-4.5) -->
                          <div 
                            *ngIf="savingCells[session.id + '-' + stud.id]"
                            class="absolute inset-0 bg-brand-dark/40 flex items-center justify-center rounded-lg">
                            <svg class="animate-spin h-4.5 w-4.5 text-brand-accent" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3"></circle>
                              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                          </div>
                        </div>

                      </td>

                      <td *ngIf="sessions.length === 0" class="px-6 py-4 text-center text-slate-600 italic">Held no classes yet.</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- ========================================================= -->
          <!-- TAB 3: REPORTING & CSV EXPORT -->
          <!-- ========================================================= -->
          <div *ngIf="currentTab() === 'export'" class="space-y-6 animate-in fade-in duration-200">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              <!-- Left: Statistics Card -->
              <div class="glass-panel p-6 rounded-2xl flex flex-col justify-between border border-slate-800">
                <div>
                  <h3 class="text-lg font-bold text-white mb-2 font-sans">Attendance Insights</h3>
                  <p class="text-slate-400 text-xs mb-6">High-level aggregations and averages based on active term sessions.</p>
                  
                  <div class="space-y-4">
                    <div class="flex items-center justify-between border-b border-slate-800 pb-3">
                      <span class="text-slate-400 text-sm">Course Average Attendance</span>
                      <span class="text-white font-mono font-bold text-lg">{{ getCourseAverage() }}%</span>
                    </div>
                    <div class="flex items-center justify-between border-b border-slate-800 pb-3">
                      <span class="text-slate-400 text-sm">Total Class Sessions Held</span>
                      <span class="text-white font-mono font-bold text-lg">{{ sessions.length }}</span>
                    </div>
                    <div class="flex items-center justify-between pb-1">
                      <span class="text-slate-400 text-sm">Students Below Threshold (75%)</span>
                      <span class="text-brand-rose font-mono font-bold text-lg">{{ getLowAttendanceCount() }}</span>
                    </div>
                  </div>
                </div>

                <button 
                  (click)="exportRosterCSV()"
                  [disabled]="sessions.length === 0"
                  class="mt-8 w-full py-3.5 bg-brand-accent hover:bg-emerald-600 disabled:bg-emerald-950 disabled:cursor-not-allowed disabled:text-slate-500 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/10 transition duration-150 flex items-center justify-center space-x-2">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  <span>Export Course Report</span>
                </button>
              </div>

              <!-- Right: Warning List -->
              <div class="glass-panel p-6 rounded-2xl flex flex-col border border-slate-800">
                <h3 class="text-lg font-bold text-brand-rose mb-1 font-sans">Low Attendance Warnings</h3>
                <p class="text-slate-400 text-xs mb-6">Students marked below the 75% baseline requirement.</p>

                <div class="flex-1 max-h-64 overflow-y-auto divide-y divide-slate-800/80 pr-1">
                  <div 
                    *ngFor="let stud of getLowAttendanceStudents()" 
                    class="py-3 flex items-center justify-between">
                    <div>
                      <div class="text-sm font-semibold text-slate-100">{{ stud.name }}</div>
                      <div class="text-xs text-slate-500 font-mono">{{ stud.studentIdCode }} | {{ stud.email }}</div>
                    </div>
                    <span class="px-2.5 py-1 bg-red-500/10 text-brand-rose border border-red-500/15 rounded-lg text-xs font-mono font-bold">{{ calculateAttendanceRate(stud.id) }}%</span>
                  </div>

                  <div *ngIf="getLowAttendanceCount() === 0" class="text-center py-12 text-slate-500 text-sm italic">
                    All students are exceeding the 75% baseline! Excellent.
                  </div>
                </div>
              </div>

            </div>
          </div>

        </div>
      </main>
    </div>
  `
})
export class CourseDetailComponent implements OnInit {
  @Input() id!: string; // Bound automatically from URL

  private apiService = inject(ApiService);
  private router = inject(Router);

  isLoading = signal<boolean>(true);
  currentTab = signal<'take' | 'grid' | 'export'>('take');

  courseInfo = signal<any | null>(null);
  students: any[] = [];
  sessions: any[] = [];
  attendanceMap: Record<string, Record<string, string>> = {}; // sessionId -> studentId -> status
  savingCells: Record<string, boolean> = {}; // "sessId-studId" -> loadingFlag

  // Take Attendance tab models
  sessionDate = '';
  sessionType = 'LECTURE';
  selectedBatch = 'A1';
  checklistMap: Record<string, string> = {}; // studentId -> status
  isSubmitting = signal<boolean>(false);

  ngOnInit() {
    // Default today date in yyyy-mm-dd
    const today = new Date();
    this.sessionDate = today.toISOString().split('T')[0];
    this.loadDetails();
  }

  loadDetails() {
    this.apiService.getCourseDetail(this.id).subscribe({
      next: (data) => {
        this.courseInfo.set(data.course);
        this.students = data.students;
        this.sessions = data.sessions;
        
        // Build attendance status matrix mapping
        this.attendanceMap = {};
        data.records.forEach((rec: any) => {
          if (!this.attendanceMap[rec.sessionId]) {
            this.attendanceMap[rec.sessionId] = {};
          }
          this.attendanceMap[rec.sessionId][rec.studentId] = rec.status;
        });

        // Initialize checklist mapping (default all to PRESENT - FR-3.4)
        this.resetChecklist();
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.router.navigate(['/dashboard']);
      }
    });
  }

  // Filter students based on lecture or lab batch selection (FR-3.2)
  getFilteredStudents(): any[] {
    if (this.sessionType === 'LECTURE') {
      return this.students;
    }
    if (this.sessionType === 'LAB') {
      return this.students.filter(stud => stud.batch === this.selectedBatch);
    }
    return this.students;
  }

  onSessionTypeChange() {
    if (this.sessionType === 'LAB') {
      this.selectedBatch = 'A1';
    }
    this.resetChecklist();
  }

  onBatchChange() {
    this.resetChecklist();
  }

  resetChecklist() {
    this.checklistMap = {};
    const visible = this.getFilteredStudents();
    visible.forEach(stud => {
      this.checklistMap[stud.id] = 'PRESENT';
    });
  }

  // TAB 1: Checklist methods
  setChecklistStatus(studentId: string, status: string) {
    this.checklistMap[studentId] = status;
  }

  bulkMark(status: string) {
    const visible = this.getFilteredStudents();
    visible.forEach(stud => {
      this.checklistMap[stud.id] = status;
    });
  }

  getMarkedCount(): number {
    return Object.keys(this.checklistMap).length;
  }

  getMarkedProgress(): number {
    const visibleCount = this.getFilteredStudents().length;
    if (visibleCount === 0) return 0;
    return Math.round((this.getMarkedCount() / visibleCount) * 100);
  }

  onSubmitAttendance() {
    const visible = this.getFilteredStudents();
    if (visible.length === 0 || !this.sessionDate) return;

    this.isSubmitting.set(true);

    const records = visible.map(stud => ({
      studentId: stud.id,
      status: this.checklistMap[stud.id] || 'PRESENT'
    }));

    this.apiService.recordSessionAttendance(
      this.id, 
      this.sessionDate, 
      this.sessionType, 
      this.sessionType === 'LAB' ? this.selectedBatch : null, 
      records
    ).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        // Reload all data matrixes
        this.isLoading.set(true);
        this.loadDetails();
        // Go to interactive Grid tab
        this.currentTab.set('grid');
      },
      error: () => {
        this.isSubmitting.set(false);
        alert('Failed to save attendance logs. Verify inputs.');
      }
    });
  }

  // TAB 2: Grid methods
  formatDate(isoString: string): string {
    const d = new Date(isoString);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${d.getDate()} ${months[d.getMonth()]}`;
  }

  cycleCellStatus(sessionId: string, studentId: string) {
    const current = this.attendanceMap[sessionId]?.[studentId] || 'ABSENT';
    let next = 'PRESENT';
    if (current === 'PRESENT') next = 'ABSENT';
    else if (current === 'ABSENT') next = 'LATE';

    // 1. Optimistic local state update
    if (!this.attendanceMap[sessionId]) {
      this.attendanceMap[sessionId] = {};
    }
    const previousStatus = this.attendanceMap[sessionId][studentId];
    this.attendanceMap[sessionId][studentId] = next;

    // Loading overlay trigger
    const cellKey = `${sessionId}-${studentId}`;
    this.savingCells[cellKey] = true;

    // 2. Network Sync PUT (FR-4.5)
    this.apiService.updateRecord(this.id, sessionId, studentId, next).subscribe({
      next: () => {
        this.savingCells[cellKey] = false;
      },
      error: () => {
        this.savingCells[cellKey] = false;
        // Rollback state on error
        this.attendanceMap[sessionId][studentId] = previousStatus;
        alert('Failed to update cell. Network error.');
      }
    });
  }

  calculateAttendanceRate(studentId: string): number {
    let total = 0;
    let weight = 0;
    this.sessions.forEach(sess => {
      const status = this.attendanceMap[sess.id]?.[studentId];
      if (status) {
        total++;
        if (status === 'PRESENT') weight += 1;
        else if (status === 'LATE') weight += 0.5;
      }
    });
    return total === 0 ? 100 : Math.round((weight / total) * 100);
  }

  // TAB 3: Export & Analytics methods
  getCourseAverage(): number {
    if (this.students.length === 0) return 0;
    const totalSum = this.students.reduce((sum, stud) => sum + this.calculateAttendanceRate(stud.id), 0);
    return Math.round(totalSum / this.students.length);
  }

  getLowAttendanceStudents(): any[] {
    return this.students.filter(stud => this.calculateAttendanceRate(stud.id) < 75);
  }

  getLowAttendanceCount(): number {
    return this.getLowAttendanceStudents().length;
  }

  // CLIENT-SIDE CSV EXPORT GENERATOR (FR-5.3)
  exportRosterCSV() {
    if (this.sessions.length === 0) return;

    // Header strings
    const colHeader1 = 'College name "Government Engineering College Bharuch"';
    const colHeader2 = 'Department Name "Computer Engineering"';
    const colHeader3 = `Course Name "${this.courseInfo()?.name}"`;
    const colHeader4 = `Semester "Sem ${this.courseInfo()?.semester}"`;
    const row1 = `${colHeader1},${colHeader2},${colHeader3},${colHeader4}`;

    // Dates headers
    const dateHeaders = this.sessions.map(s => {
      const d = new Date(s.date);
      return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    });

    const headers = ['Enrollment_number', 'Student Name', ...dateHeaders, 'Attendance %'];
    
    const csvRows = [row1, headers.join(',')];

    // Build student rows
    this.students.forEach(stud => {
      const datesStatuses = this.sessions.map(sess => {
        const status = this.attendanceMap[sess.id]?.[stud.id];
        if (status === 'PRESENT') return 'P';
        if (status === 'ABSENT') return 'A';
        if (status === 'LATE') return 'L';
        return '-';
      });
      const rate = `${this.calculateAttendanceRate(stud.id)}%`;
      
      const row = [
        `"${stud.studentIdCode}"`,
        `"${stud.name}"`,
        ...datesStatuses,
        `"${rate}"`
      ];
      csvRows.push(row.join(','));
    });

    // Create blob download
    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    link.setAttribute('href', url);
    link.setAttribute('download', `${this.courseInfo()?.courseCode || 'Course'}_Attendance_Matrix.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
export default CourseDetailComponent;
