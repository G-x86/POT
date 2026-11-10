import bcrypt from 'bcryptjs';

const DEMO_USERS = [
  {
    id: 'u_student_1',
    email: 'student@pot.edu',
    password: 'student123',
    name: 'Nattapat S.',
    initials: 'NS',
    role: 'student',
    studentId: 'B6501234',
    major: 'Computer Science',
    department: 'Engineering',
    title: null,
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
    integrityScore: 98,
    enrolledCourses: ['CS211: Algorithm Design', 'CS230: Operating Systems'],
    teachingCourses: [],
    createdAt: '2026-09-01T00:00:00.000Z',
  },
  {
    id: 'u_instructor_1',
    email: 'instructor@pot.edu',
    password: 'instructor123',
    name: 'Dr. Nattapong K.',
    initials: 'NK',
    role: 'instructor',
    studentId: null,
    major: null,
    department: 'Computer Engineering',
    title: 'Associate Professor',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80',
    integrityScore: 100,
    enrolledCourses: [],
    teachingCourses: ['CS211: Algorithm Design', 'CS318: Distributed Systems'],
    createdAt: '2026-08-15T00:00:00.000Z',
  },
];

export async function seedDemoUsers(users, { bcryptRounds = 10 } = {}) {
  if ((await users.count()) > 0) return 0;

  let inserted = 0;
  for (const demo of DEMO_USERS) {
    const { password, ...profile } = demo;
    const passwordHash = await bcrypt.hash(password, bcryptRounds);
    try {
      await users.create({ ...profile, passwordHash });
      inserted += 1;
    } catch (err) {
      if (err.code !== 'EMAIL_EXISTS') throw err;
    }
  }
  return inserted;
}
