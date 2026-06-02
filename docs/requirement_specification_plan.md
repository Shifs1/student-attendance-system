# College Attendance System - Requirement Specification Plan

## 1. Project Overview & Objectives
The **College Attendance System (CAS)** is a lightweight, low-overhead, standalone web application developed specifically for professors to track student attendance. The system eliminates administrative overhead by providing a streamlined manual-marking interface, easy roster setup via CSV uploads, dynamic history logs with inline editing, and robust export capabilities for official reporting.

### Core Goals
- **Simplicity & Speed:** Allow a professor to mark a class of 60+ students in under 60 seconds.
- **Self-Contained Portability:** Operate on a zero-config SQLite backend that can run anywhere.
- **Visual Clarity:** Alert professors immediately to students whose attendance rates fall below crucial thresholds.

---

## 2. User Roles & Permission Matrix
To keep the system design low-key and secure, the system enforces a single-user role hierarchy:

| Feature / Action | Guest (Unauthenticated) | Professor (Authenticated) |
| :--- | :---: | :---: |
| View Login Screen | Yes | Yes |
| Sign In / Authentication | Yes (Submit form) | Yes |
| Create Course | No | **Yes** |
| Upload Course Roster (CSV) | No | **Yes** |
| View Active Course List | No | **Yes** |
| Mark Session Attendance | No | **Yes** |
| Edit Past Attendance (Grid View) | No | **Yes** |
| Export Attendance Data (CSV) | No | **Yes** |
| Access REST APIs | No | **Yes (via JWT)** |

---

## 3. Functional Requirements

### FR-1: Authentication & Session Management
- **FR-1.1:** Professors must authenticate using their email and password.
- **FR-1.2:** Successful login must generate a secure JSON Web Token (JWT) sent via a secure HttpOnly cookie or Bearer header, valid for 8 hours.
- **FR-1.3:** Unauthenticated requests to API endpoints or protected Angular routes must be blocked and redirected to `/login`.

### FR-2: Course Creation & Roster Ingestion (CSV)
- **FR-2.1:** Professors must be able to create a new course by providing a unique **Course Code** (e.g., `CS-301`) and a **Course Name** (e.g., `Software Engineering`).
- **FR-2.2:** Creation of a course requires the upload of a standard CSV file containing the student roster.
- **FR-2.3:** The CSV file must conform to the following specifications:
  - *Headers required:* `student_id`, `name`, `email`
  - *Data types:* `student_id` must be an alphanumeric unique code, `name` must be textual, and `email` must be a valid email format.
- **FR-2.4:** The system must parse the CSV on the client side, display validation errors (if any), and show a preview of the imported students before saving to the database.

### FR-3: Attendance Capture Screen (Option A)
- **FR-3.1:** The default screen for a selected course must allow marking a new attendance session.
- **FR-3.2:** The professor can select any date using a calendar date-picker (defaulting to the current date).
- **FR-3.3:** The system must render a complete vertical list of enrolled students.
- **FR-3.4:** Next to each student's name, three large, touch-friendly segmented buttons must be displayed:
  - `Present` (Green active state)
  - `Absent` (Red active state)
  - `Late` (Amber active state)
- **FR-3.5:** Quick actions must be provided:
  - **"Mark All Present"**: Sets all student states to `Present`.
  - **"Mark All Absent"**: Sets all student states to `Absent`.
- **FR-3.6:** A progress tracker must display the percentage of students marked before submission.
- **FR-3.7:** Clicking "Submit Attendance" must commit the session and all records to the SQLite database.

### FR-4: Interactive Attendance Grid (Spreadsheet View)
- **FR-4.1:** A dedicated "Grid" view tab must render a dynamic spreadsheet matrix:
  - **Rows:** Enrolled students.
  - **Columns:** Date of each class session in chronological order.
  - **Cells:** The marked attendance status (`P`, `A`, `L`).
- **FR-4.2:** Leftmost summary column must calculate each student's active attendance rate:
  $$\text{Attendance Rate} = \frac{\text{Sessions Present} + (0.5 \times \text{Sessions Late})}{\text{Total Sessions}} \times 100$$
- **FR-4.3:** If a student's attendance rate falls below **75%**, their name and overall percentage must be highlighted in **soft red** to alert the professor.
- **FR-4.4:** **Cell-Click Interactivity:** Clicking a cell inside the grid must cycle the status:
  $$\text{Present (P)} \longrightarrow \text{Absent (A)} \longrightarrow \text{Late (L)} \longrightarrow \text{Present (P)}$$
- **FR-4.5:** Inline Updates: Changing a cell must initiate a background HTTP request to update the database state in real-time, providing a subtle micro-animation loading/save indicator (avoiding page refreshes).

### FR-5: Dashboard & Reporting (Export)
- **FR-5.1:** The main dashboard must list all courses active for the professor, displaying:
  - Total students enrolled.
  - Average course-wide attendance percentage.
  - Total class sessions held.
- **FR-5.2:** Professors must have an "Export Course Report" button.
- **FR-5.3:** The export must compile all historical attendance records into a single CSV file formatted as follows:
  ```csv
  Student ID,Student Name,Email,2026-06-01,2026-06-03,2026-06-05,Attendance %
  CS-001,John Doe,john@college.edu,PRESENT,PRESENT,ABSENT,66.6%
  CS-002,Jane Smith,jane@college.edu,PRESENT,LATE,PRESENT,100%
  ```

---

## 4. Non-Functional Requirements (NFR)

### NFR-1: Performance & Responsiveness
- **Loading Latency:** Database queries on SQLite must respond in under 50ms.
- **Fluid Layout:** The dashboard, attendance checklist, and grids must scale responsively across tablets, laptops, and wide desktop displays.

### NFR-2: Self-Contained Deployment
- **Zero-Dependency Database:** All persistent data must reside in a single local SQLite file (`database.db`).
- **Process Management:** The Express API must run continuously using PM2 or a standard Node process wrapper on a server.

### NFR-3: Security & Data Integrity
- **Password Safety:** All passwords must be hashed securely using `bcrypt` (minimum 10 salt rounds) before database storage.
- **JWT Protection:** Secrets must be kept strictly on the environment server variables and never exposed to the client.
- **Roster Validation:** Inputs read from files must be strictly sanitized against SQL Injection or Cross-Site Scripting (XSS).
