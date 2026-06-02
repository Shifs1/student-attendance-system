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
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    // Format output
    const formatted = courses.map(course => ({
      id: course.id,
      courseCode: course.courseCode,
      name: course.name,
      studentCount: course._count.students,
      sessionCount: course._count.sessions
    }));

    return res.status(200).json(formatted);
  } catch (error) {
    console.error('Fetch courses error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// CREATE NEW COURSE & BULK IMPORT ROSTER (CSV Parsed array)
router.post('/courses', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  const professorId = req.professor?.id;
  const { courseCode, name, students } = req.body;

  if (!courseCode || !name || !students || !Array.isArray(students)) {
    return res.status(400).json({ error: 'CourseCode, Name, and Students array are required.' });
  }

  try {
    // 1. Create the Course
    const course = await prisma.course.create({
      data: {
        courseCode,
        name,
        professorId: professorId!
      }
    });

    // 2. Perform bulk upsert and link students
    for (const studentData of students) {
      const { studentIdCode, name: studentName, email: studentEmail } = studentData;

      if (!studentIdCode || !studentName || !studentEmail) continue;

      // Upsert Student (if student already exists, keep current info or update email)
      const student = await prisma.student.upsert({
        where: { studentIdCode },
        update: { name: studentName, email: studentEmail },
        create: { studentIdCode, name: studentName, email: studentEmail }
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
    // Validate course ownership
    const course = await prisma.course.findFirst({
      where: { id: courseId, professorId }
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
        courseCode: course.courseCode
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
  const { date, records } = req.body; // records: [{ studentId: string, status: 'PRESENT'|'ABSENT'|'LATE' }]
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
        date: new Date(date)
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

export default router;
