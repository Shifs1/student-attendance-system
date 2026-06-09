import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../db';
import { authMiddleware, AuthenticatedRequest } from '../middleware/auth';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-attendance-key-2026';

// -------------------------------------------------------------
// 1. AUTHENTICATION ROUTE
// -------------------------------------------------------------
router.post('/auth/login', async (req: any, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    const professor = await prisma.professor.findUnique({
      where: { email }
    });

    if (!professor) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isValid = await bcrypt.compare(password, professor.passwordHash);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = jwt.sign(
      { id: professor.id, email: professor.email, name: professor.name },
      JWT_SECRET,
      { expiresIn: '8h' }
    );

    return res.status(200).json({
      token,
      professor: {
        id: professor.id,
        name: professor.name,
        email: professor.email
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// -------------------------------------------------------------
// 1.5. ACADEMIC TERM ROUTES (PROTECTED)
// -------------------------------------------------------------

// GET ALL ACADEMIC TERMS
router.get('/terms', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  const professorId = req.professor?.id;
  try {
    const terms = await prisma.academicTerm.findMany({
      include: {
        holidays: true,
        courses: {
          where: { professorId },
          include: {
            _count: { select: { students: true, sessions: true } },
            sessions: { include: { records: true } }
          }
        },
        _count: { select: { courses: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    // Format each term's courses with attendance stats (sessions not sent to client)
    const formatted = terms.map(term => ({
      id: term.id,
      name: term.name,
      createdAt: term.createdAt,
      holidays: term.holidays,
      _count: term._count,
      courses: term.courses.map(course => {
        let totalRecords = 0;
        let weightedPresent = 0;
        course.sessions.forEach(session => {
          session.records.forEach(rec => {
            totalRecords++;
            if (rec.status === 'PRESENT') weightedPresent += 1;
            else if (rec.status === 'LATE') weightedPresent += 0.5;
          });
        });
        const averageAttendance = totalRecords === 0 ? 100 : Math.round((weightedPresent / totalRecords) * 100);
        return {
          id: course.id,
          courseCode: course.courseCode,
          name: course.name,
          termId: course.termId,
          studentCount: course._count.students,
          sessionCount: course._count.sessions,
          averageAttendance
        };
      })
    }));

    return res.status(200).json(formatted);
  } catch (error) {
    console.error('Fetch terms error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// CREATE NEW ACADEMIC TERM
router.post('/terms', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  const { name, holidays } = req.body; // holidays is [{ date: string, name: string }]

  if (!name) {
    return res.status(400).json({ error: 'Academic Term Name is required.' });
  }

  try {
    const existing = await prisma.academicTerm.findUnique({
      where: { name }
    });
    if (existing) {
      return res.status(400).json({ error: 'An Academic Term with this name already exists.' });
    }

    const term = await prisma.academicTerm.create({
      data: {
        name,
        holidays: {
          create: holidays ? holidays.map((h: any) => ({
            date: new Date(h.date),
            name: h.name
          })) : []
        }
      },
      include: {
        holidays: true
      }
    });

    return res.status(201).json(term);
  } catch (error) {
    console.error('Create academic term error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// -------------------------------------------------------------
// 2. COURSE ROUTES (PROTECTED)
// -------------------------------------------------------------

// GET ALL COURSES FOR LOGGED IN PROFESSOR
router.get('/courses', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  const professorId = req.professor?.id;

  try {
    const courses = await prisma.course.findMany({
      where: { professorId },
      include: {
        _count: {
          select: {
            students: true,
            sessions: true
          }
        },
        sessions: {
          include: {
            records: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    // Format output with course average attendance percentage
    const formatted = courses.map(course => {
      let totalRecords = 0;
      let weightedPresent = 0;

      course.sessions.forEach(session => {
        session.records.forEach(rec => {
          totalRecords++;
          if (rec.status === 'PRESENT') {
            weightedPresent += 1;
          } else if (rec.status === 'LATE') {
            weightedPresent += 0.5;
          }
        });
      });

      const averageAttendance = totalRecords === 0 ? 100 : Math.round((weightedPresent / totalRecords) * 100);

      return {
        id: course.id,
        courseCode: course.courseCode,
        name: course.name,
        termId: course.termId,
        studentCount: course._count.students,
        sessionCount: course._count.sessions,
        averageAttendance
      };
    });

    return res.status(200).json(formatted);
  } catch (error) {
    console.error('Fetch courses error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// CREATE NEW COURSE & BULK IMPORT ROSTER (CSV Parsed array)
router.post('/courses', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  const professorId = req.professor?.id;
  const {
    courseCode,
    name,
    termId,
    semester,
    startDate,
    endDate,
    midExamStartDate,
    midExamEndDate,
    reMidExamStartDate,
    reMidExamEndDate,
    termWorkStartDate,
    termWorkEndDate,
    students
  } = req.body;

  if (!courseCode || !name || !students || !Array.isArray(students)) {
    return res.status(400).json({ error: 'CourseCode, Name, and Students array are required.' });
  }

  try {
    // 1. Create the Course
    const course = await prisma.course.create({
      data: {
        courseCode,
        name,
        professorId: professorId!,
        termId: termId || null,
        semester: semester ? parseInt(semester, 10) : null,
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
        midExamStartDate: midExamStartDate ? new Date(midExamStartDate) : null,
        midExamEndDate: midExamEndDate ? new Date(midExamEndDate) : null,
        reMidExamStartDate: reMidExamStartDate ? new Date(reMidExamStartDate) : null,
        reMidExamEndDate: reMidExamEndDate ? new Date(reMidExamEndDate) : null,
        termWorkStartDate: termWorkStartDate ? new Date(termWorkStartDate) : null,
        termWorkEndDate: termWorkEndDate ? new Date(termWorkEndDate) : null,
      }
    });

    // 2. Perform bulk upsert and link students
    for (const studentData of students) {
      const { studentIdCode, name: studentName, email: studentEmail, contact, batch } = studentData;

      if (!studentIdCode || !studentName || !studentEmail) continue;

      // Upsert Student (if student already exists, update fields)
      const student = await prisma.student.upsert({
        where: { studentIdCode },
        update: { name: studentName, email: studentEmail, contact, batch },
        create: { studentIdCode, name: studentName, email: studentEmail, contact, batch }
      });

      // Create CourseStudent junction relation
      await prisma.courseStudent.create({
        data: {
          courseId: course.id,
          studentId: student.id
        }
      });
    }

    return res.status(201).json({
      message: 'Course and student roster created successfully.',
      courseId: course.id
    });
  } catch (error: any) {
    console.error('Course creation error:', error);
    if (error.code === 'P2002') {
      return res.status(400).json({ error: 'A course with this course code already exists.' });
    }
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// GET DETAILED COURSE DATA (ROSTER, SESSIONS, ATTENDANCE RECORDS MATRIX)
router.get('/courses/:id/detail', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  const { id: courseId } = req.params;
  const professorId = req.professor?.id;

  try {
    // Validate course ownership and include academic term and holidays
    const course = await prisma.course.findFirst({
      where: { id: courseId, professorId },
      include: {
        term: {
          include: {
            holidays: true
          }
        }
      }
    });

    if (!course) {
      return res.status(404).json({ error: 'Course not found.' });
    }

    // Fetch enrolled students
    const enrolledRelations = await prisma.courseStudent.findMany({
      where: { courseId },
      include: { student: true }
    });
    const students = enrolledRelations.map(relation => relation.student);

    // Fetch class sessions
    const sessions = await prisma.classSession.findMany({
      where: { courseId },
      orderBy: { date: 'asc' }
    });

    // Fetch all attendance records for these sessions
    const sessionIds = sessions.map(s => s.id);
    const records = await prisma.attendanceRecord.findMany({
      where: {
        sessionId: { in: sessionIds }
      }
    });

    return res.status(200).json({
      course: {
        id: course.id,
        name: course.name,
        courseCode: course.courseCode,
        semester: course.semester,
        startDate: course.startDate,
        endDate: course.endDate,
        midExamStartDate: course.midExamStartDate,
        midExamEndDate: course.midExamEndDate,
        reMidExamStartDate: course.reMidExamStartDate,
        reMidExamEndDate: course.reMidExamEndDate,
        termWorkStartDate: course.termWorkStartDate,
        termWorkEndDate: course.termWorkEndDate,
        term: course.term
      },
      students,
      sessions,
      records
    });
  } catch (error) {
    console.error('Fetch course detail error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// -------------------------------------------------------------
// 3. ATTENDANCE & SESSION ROUTES (PROTECTED)
// -------------------------------------------------------------

// RECORD ATTENDANCE FOR A NEW CLASS SESSION
router.post('/courses/:id/sessions', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  const { id: courseId } = req.params;
  const { date, sessionType, batch, records } = req.body; // records: [{ studentId: string, status: 'PRESENT'|'ABSENT'|'LATE' }]
  const professorId = req.professor?.id;

  if (!date || !records || !Array.isArray(records)) {
    return res.status(400).json({ error: 'Session date and student attendance records are required.' });
  }

  try {
    // Verify course ownership
    const course = await prisma.course.findFirst({
      where: { id: courseId, professorId }
    });

    if (!course) {
      return res.status(404).json({ error: 'Course not found.' });
    }

    // 1. Create ClassSession
    const session = await prisma.classSession.create({
      data: {
        courseId,
        date: new Date(date),
        sessionType: sessionType || 'LECTURE',
        batch: batch || null
      }
    });

    // 2. Create AttendanceRecords
    const recordsData = records.map(record => ({
      sessionId: session.id,
      studentId: record.studentId,
      status: record.status
    }));

    await prisma.attendanceRecord.createMany({
      data: recordsData
    });

    return res.status(201).json({
      message: 'Attendance recorded successfully.',
      sessionId: session.id
    });
  } catch (error) {
    console.error('Record attendance error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// INLINE UPDATE A SINGLE CELL (GRID VIEW EDIT)
router.put('/courses/:id/records', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  const { id: courseId } = req.params;
  const { sessionId, studentId, status } = req.body;
  const professorId = req.professor?.id;

  if (!sessionId || !studentId || !status) {
    return res.status(400).json({ error: 'SessionId, StudentId, and Status are required.' });
  }

  const validStatuses = ['PRESENT', 'ABSENT', 'LATE'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Status must be PRESENT, ABSENT, or LATE.' });
  }

  try {
    // Verify course ownership
    const course = await prisma.course.findFirst({
      where: { id: courseId, professorId }
    });

    if (!course) {
      return res.status(404).json({ error: 'Course not found.' });
    }

    // Upsert the specific attendance cell record
    await prisma.attendanceRecord.upsert({
      where: {
        sessionId_studentId: { sessionId, studentId }
      },
      update: { status },
      create: { sessionId, studentId, status }
    });

    return res.status(200).json({ message: 'Attendance record updated successfully.' });
  } catch (error) {
    console.error('Update record error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// DELETE COURSE (cascades sessions, records, enrollments via Prisma onDelete:Cascade)
router.delete('/courses/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  const { id: courseId } = req.params;
  const professorId = req.professor?.id;

  try {
    const course = await prisma.course.findFirst({
      where: { id: courseId, professorId }
    });

    if (!course) {
      return res.status(404).json({ error: 'Course not found.' });
    }

    await prisma.course.delete({ where: { id: courseId } });

    return res.status(200).json({ message: 'Course deleted successfully.' });
  } catch (error) {
    console.error('Delete course error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

export default router;
