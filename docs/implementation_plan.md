# College Attendance System - Technical Implementation Plan

This technical plan describes the physical architecture, database design, directory layouts, API endpoints, and frontend configurations required to construct the standalone College Attendance System.

---

## 1. Technical Stack Architecture

* **Frontend:** Angular 17+ (Standalone Components, Routing, signals-based state management, Tailwind CSS v3 for responsive UI layouts).
* **Backend API:** Node.js, Express.js, TypeScript (for robust type safety).
* **Database Layer:** SQLite powered by Prisma ORM for seamless model management, migrations, and type-safe query generation.
* **Authentication:** JWT (JSON Web Tokens) for stateless HTTP requests combined with local state persistence.

---

## 2. Directory Layout & Structure

We propose a unified, clean monorepo layout containing isolated frontend and backend folders:

```text
student-attendance-system/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma       # SQLite Schema Configuration
│   │   └── dev.db              # SQLite Database File
│   ├── src/
│   │   ├── controllers/        # Auth, Course, Session controllers
│   │   ├── middleware/         # JWT Auth guards
│   │   ├── routes/             # Express routes definition
│   │   ├── index.ts            # Entrypoint
│   │   └── types.ts            # Shared TS interfaces
│   ├── tsconfig.json
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── components/     # Standalone: Login, Dashboard, Grid, Take Attendance
│   │   │   ├── guards/         # Route access guards
│   │   │   ├── services/       # Api, Auth, CSV-Parser Services
│   │   │   ├── app.routes.ts   # Angular routing map
│   │   │   └── app.config.ts   # Standalone bootstrap configuration
│   │   ├── styles.css          # Tailwind directives & theme configurations
│   │   └── main.ts
│   ├── tailwind.config.js      # Tailwind v3 config
│   ├── angular.json
│   └── package.json
└── docs/
    ├── requirement_specification_plan.md
    └── implementation_plan.md
```

---

## 3. Database Schema (Prisma / SQLite)

Define the `schema.prisma` file to represent our persistent database:

```prisma
datasource db {
  provider = "sqlite"
  url      = "file:./dev.db"
}

generator client {
  provider = "prisma-client-js"
}

model Professor {
  id            String   @id @default(uuid())
  email         String   @unique
  passwordHash  String
  name          String
  courses       Course[]
  createdAt     DateTime @default(now())
}

model Course {
  id           String          @id @default(uuid())
  courseCode   String          @unique
  name         String
  professorId  String
  professor    Professor       @relation(fields: [professorId], references: [id], onDelete: Cascade)
  students     CourseStudent[]
  sessions     ClassSession[]
  createdAt    DateTime        @default(now())
}

model Student {
  id            String          @id @default(uuid())
  studentIdCode String          @unique // e.g. "CS2026-045"
  name          String
  email         String
  courses       CourseStudent[]
  attendance    AttendanceRecord[]
  createdAt     DateTime        @default(now())
}

model CourseStudent {
  courseId  String
  studentId String
  course    Course  @relation(fields: [courseId], references: [id], onDelete: Cascade)
  student   Student @relation(fields: [studentId], references: [id], onDelete: Cascade)

  @@id([courseId, studentId])
}

model ClassSession {
  id         String             @id @default(uuid())
  courseId   String
  course     Course             @relation(fields: [courseId], references: [id], onDelete: Cascade)
  date       DateTime           // Date of the class session
  records    AttendanceRecord[]
  createdAt  DateTime           @default(now())
}

model AttendanceRecord {
  id        String       @id @default(uuid())
  sessionId String
  studentId String
  status    String       // "PRESENT", "ABSENT", "LATE"
  session   ClassSession @relation(fields: [sessionId], references: [id], onDelete: Cascade)
  student   Student      @relation(fields: [studentId], references: [id], onDelete: Cascade)

  @@unique([sessionId, studentId]) // Ensure one status per student per session
}
```

---

## 4. REST API Endpoint Specification

All paths are relative to the root URL `/api`. Authorized requests require the header: `Authorization: Bearer <JWT_TOKEN>`.

### 4.1 Auth Endpoints
* **`POST /auth/login`**
  - **Description:** Authenticates the professor.
  - **Payload:**
    ```json
    { "email": "prof@college.edu", "password": "password123" }
    ```
  - **Success Response (200 OK):**
    ```json
    {
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "professor": { "id": "uuid-1", "name": "Dr. Sarah Jenkins", "email": "prof@college.edu" }
    }
    ```
  - **Errors:** `401 Unauthorized` (Invalid credentials), `400 Bad Request` (Missing fields).

---

### 4.2 Course & CSV Upload Endpoints
* **`GET /courses`**
  - **Description:** Returns all courses belonging to the authenticated professor.
  - **Success Response (200 OK):**
    ```json
    [
      {
        "id": "course-uuid-1",
        "courseCode": "CS-301",
        "name": "Software Engineering",
        "_count": { "students": 45, "sessions": 12 }
      }
    ]
    ```

* **`POST /courses`**
  - **Description:** Creates a course and bulk imports the student roster parsed from a CSV file.
  - **Payload:**
    ```json
    {
      "courseCode": "CS-301",
      "name": "Software Engineering",
      "students": [
        { "studentIdCode": "CS-2026-001", "name": "Alice Johnson", "email": "alice@college.edu" },
        { "studentIdCode": "CS-2026-002", "name": "Bob Smith", "email": "bob@college.edu" }
      ]
    }
    ```
  - **Process Flow:**
    1. Validate unique `courseCode`.
    2. Insert or update standard `Student` models based on unique `studentIdCode` (upsert).
    3. Link students to the course in `CourseStudent` junction table.
  - **Success Response (201 Created):**
    ```json
    { "message": "Course created successfully", "courseId": "course-uuid-1" }
    ```

---

### 4.3 Attendance & Session Endpoints
* **`GET /courses/:courseId/detail`**
  - **Description:** Fetches all student rosters, session lists, and raw attendance matrices for mapping the Excel Grid.
  - **Success Response (200 OK):**
    ```json
    {
      "course": { "id": "c-1", "name": "Software Engineering", "courseCode": "CS-301" },
      "students": [
        { "id": "s-1", "studentIdCode": "CS-2026-001", "name": "Alice Johnson", "email": "alice@college.edu" }
      ],
      "sessions": [
        { "id": "sess-1", "date": "2026-06-01T00:00:00.000Z" }
      ],
      "records": [
        { "sessionId": "sess-1", "studentId": "s-1", "status": "PRESENT" }
      ]
    }
    ```

* **`POST /courses/:courseId/sessions`**
  - **Description:** Creates an attendance checklist session (e.g. today's lecture).
  - **Payload:**
    ```json
    {
      "date": "2026-06-02T10:00:00.000Z",
      "records": [
        { "studentId": "s-1", "status": "PRESENT" },
        { "studentId": "s-2", "status": "ABSENT" }
      ]
    }
    ```
  - **Success Response (201 Created):**
    ```json
    { "message": "Attendance recorded", "sessionId": "sess-uuid" }
    ```

* **`PUT /courses/:courseId/records`**
  - **Description:** Updates or overrides a single cell status (for the Interactive Grid inline updates).
  - **Payload:**
    ```json
    {
      "sessionId": "sess-1",
      "studentId": "s-1",
      "status": "LATE"
    }
    ```
  - **Success Response (200 OK):**
    ```json
    { "message": "Record successfully updated" }
    ```

---

## 5. Angular Architecture (Tailwind v3)

### 5.1 Routing Configuration (`app.routes.ts`)
```typescript
import { Routes } from '@angular/router';
import { LoginComponent } from './components/login/login.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { CourseDetailComponent } from './components/course-detail/course-detail.component';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },
  { path: 'courses/:id', component: CourseDetailComponent, canActivate: [authGuard] },
  { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
  { path: '**', redirectTo: '/dashboard' }
];
```

### 5.2 Responsive Spreadsheet Grid Logic (`attendance-grid.component.ts`)

A key functional criteria is the grid cell clicking logic:
- Cells cycle states: `PRESENT` $\rightarrow$ `ABSENT` $\rightarrow$ `LATE` $\rightarrow$ `PRESENT`.
- Changes fire immediately to the backend, displaying a subtle visual change using loading indicators.

```typescript
import { Component, Input, OnInit, inject } from '@angular/core';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-attendance-grid',
  templateUrl: './attendance-grid.component.html',
  styleUrls: ['./attendance-grid.component.css']
})
export class AttendanceGridComponent implements OnInit {
  @Input() courseId!: string;
  private apiService = inject(ApiService);

  students: any[] = [];
  sessions: any[] = [];
  attendanceMap: Record<string, Record<string, string>> = {}; // sessionId -> studentId -> status
  savingCells: Record<string, boolean> = {}; // "sessId-studId" -> savingState

  ngOnInit() {
    this.loadGridData();
  }

  loadGridData() {
    this.apiService.getCourseDetail(this.courseId).subscribe(data => {
      this.students = data.students;
      this.sessions = data.sessions;
      
      // Parse record list into dictionary map
      data.records.forEach((rec: any) => {
        if (!this.attendanceMap[rec.sessionId]) {
          this.attendanceMap[rec.sessionId] = {};
        }
        this.attendanceMap[rec.sessionId][rec.studentId] = rec.status;
      });
    });
  }

  cycleStatus(sessionId: string, studentId: string) {
    const current = this.attendanceMap[sessionId]?.[studentId] || 'ABSENT';
    let next = 'PRESENT';
    if (current === 'PRESENT') next = 'ABSENT';
    else if (current === 'ABSENT') next = 'LATE';

    // 1. Optimistic Update on Client-side UI
    if (!this.attendanceMap[sessionId]) this.attendanceMap[sessionId] = {};
    this.attendanceMap[sessionId][studentId] = next;

    // Set saving animation flag
    const cellKey = `${sessionId}-${studentId}`;
    this.savingCells[cellKey] = true;

    // 2. HTTP Update Request
    this.apiService.updateRecord(this.courseId, sessionId, studentId, next).subscribe({
      next: () => {
        this.savingCells[cellKey] = false;
      },
      error: () => {
        this.savingCells[cellKey] = false;
        // Rollback state on error
        this.attendanceMap[sessionId][studentId] = current;
        alert('Failed to update attendance records. Server error.');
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
}
```

### 5.3 Tailwind CSS v3 Styling & Design Guide

For the premium dark-emerald aesthetic of CAS, configure the `tailwind.config.js` with smooth transitions and curated palette overrides:

```javascript
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          dark: '#0f172a',      // Rich slate background
          card: '#1e293b',      // Lighter card container background
          accent: '#10b981',    // Vibrant emerald for primary focus
          rose: '#ef4444',      // Soft red alert triggers
          amber: '#f59e0b'      // Amber for Lates
        }
      },
      backdropBlur: {
        xs: '2px',
      }
    },
  },
  plugins: [],
}
```

---

## 6. CSV Parser Implementation (Client-Side)

Using a custom service, parse the uploaded course CSV before sending it as a payload.

```typescript
import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class CsvParserService {
  parseRoster(fileContent: string): any[] {
    const lines = fileContent.split('\n');
    const headers = lines[0].toLowerCase().trim().split(',');
    
    // Core structure indices
    const idIdx = headers.indexOf('student_id');
    const nameIdx = headers.indexOf('name');
    const emailIdx = headers.indexOf('email');

    if (idIdx === -1 || nameIdx === -1 || emailIdx === -1) {
      throw new Error('CSV headers must include "student_id", "name", and "email".');
    }

    const students: any[] = [];
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const columns = line.split(',');
      if (columns.length < 3) continue;

      students.push({
        studentIdCode: columns[idIdx].trim(),
        name: columns[nameIdx].trim(),
        email: columns[emailIdx].trim()
      });
    }
    return students;
  }
}
```

---

## 7. Deployment & Operations

### 7.1 Database Backup
Because SQLite is a single file, backup is highly simple:
- Run a simple cron job to copy `/backend/prisma/dev.db` to a backup location daily.

### 7.2 Running Environment
- **Node Backend:** Start the application server via PM2 to ensure persistence:
  ```bash
  pm2 start dist/index.js --name "attendance-api"
  ```
- **Angular Frontend:** Compile with production optimizer flags (`ng build`) and serve static files via Nginx or Cloudflare/Vercel.

---

## 8. Feature Update — Academic Term Course Grouping & Course Deletion (v2)

### 8.1 Overview

Previously, newly created courses appeared only in the flat **"Active Courses"** tab regardless of which academic term was selected during creation. This update ensures courses are displayed exclusively under their respective academic term and adds a delete-course capability.

### 8.2 Schema — No Migration Required

The `Course` model already contained the optional `termId` / `term` relation:

```prisma
model Course {
  termId  String?
  term    AcademicTerm? @relation(fields: [termId], references: [id])
  ...
}
```

The `termId` was already being stored correctly by `POST /courses`. No Prisma migration is needed.

### 8.3 Backend Changes (`backend/src/routes/api.ts`)

#### `GET /api/terms` (updated)
Now includes the authenticated professor's courses with full attendance stats inside each term object:

```json
[
  {
    "id": "term-uuid",
    "name": "2026-27(ODD)",
    "holidays": [...],
    "courses": [
      {
        "id": "course-uuid",
        "courseCode": "CS-301",
        "name": "Software Engineering",
        "termId": "term-uuid",
        "studentCount": 45,
        "sessionCount": 12,
        "averageAttendance": 87
      }
    ]
  }
]
```

#### `GET /api/courses` (updated)
Now includes `termId` in each course object so the Active Courses tab can display term context if needed.

#### `DELETE /api/courses/:id` (new)
Deletes a course owned by the authenticated professor. All related `ClassSession`, `AttendanceRecord`, and `CourseStudent` rows are automatically removed via Prisma `onDelete: Cascade`.

```
DELETE /api/courses/:id
Authorization: Bearer <token>
→ 200 { "message": "Course deleted successfully." }
→ 404 { "error": "Course not found." }
```

### 8.4 Frontend Changes

#### `api.service.ts`
Added `deleteCourse(courseId: string)` method calling `DELETE /api/courses/:id`.

#### `dashboard.component.ts`

**Active Courses tab:** Course cards are restructured — the `[routerLink]` is moved to an inner `<div>` while a trash-icon delete button is positioned absolutely. The button only appears on card hover (`opacity-0 group-hover:opacity-100`), keeping the design clean.

**Academic Terms tab:** Completely replaced static grid with a full-width **accordion**. Each term row shows:
- Term name, type badge (ODD/EVEN), holiday count, course count
- A chevron that rotates 180° when expanded
- On expand: a grid of course cards (same design as Active Courses tab) belonging only to that term
- An **"Add Course"** shortcut that pre-selects the term in the Create Course modal
- Holidays list collapsed into the expanded section

**Delete Confirmation Modal:** A z-60 modal that appears when any delete button is clicked, asking for explicit confirmation before calling the API. Shows a spinner while deleting.

**New signals added:**
```typescript
expandedTermId = signal<string | null>(null);      // which term accordion is open
confirmDeleteCourseId = signal<string | null>(null); // pending delete id
isDeletingCourse = signal<boolean>(false);           // delete in-progress state
```

**New methods added:**
- `toggleExpandTerm(termId)` — toggles accordion open/close
- `openCreateCourseForTerm(termId)` — opens Create Course modal pre-filled with term
- `confirmDeleteCourse(courseId)` — sets the pending delete id to trigger modal
- `deleteCourse()` — calls API, then reloads dashboard data

### 8.5 How to Test

1. **Create a Term** → go to "Academic Terms" tab, click "Create Term", add name and upload holiday CSV.
2. **Create a Course** → click "Create Course", select the term from the dropdown, fill the form, upload roster CSV.
3. **Verify grouping** → switch to the "Academic Terms" tab, click the term card to expand. The new course should appear only inside that term's section.
4. **Delete a course** → hover over any course card (in either tab) and click the red trash icon. Confirm in the modal. The course disappears and the session/record data is fully removed.
5. **Stats continuity** → the "Active Courses" stats cards (Courses Taught, Total Students, Sessions Tracked) should remain accurate after creation and deletion.

