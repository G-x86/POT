function mapUserRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    passwordHash: row.password_hash,
    name: row.name,
    initials: row.initials,
    role: row.role,
    studentId: row.student_id,
    major: row.major,
    department: row.department,
    title: row.title,
    avatar: row.avatar,
    integrityScore: row.integrity_score,
    enrolledCourses: row.enrolled_courses || [],
    teachingCourses: row.teaching_courses || [],
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
  };
}

const COLUMNS = [
  'id',
  'email',
  'password_hash',
  'name',
  'initials',
  'role',
  'student_id',
  'major',
  'department',
  'title',
  'avatar',
  'integrity_score',
  'enrolled_courses',
  'teaching_courses',
  'created_at',
];

function valuesFor(user) {
  return [
    user.id,
    user.email,
    user.passwordHash,
    user.name,
    user.initials,
    user.role,
    user.studentId ?? null,
    user.major ?? null,
    user.department ?? null,
    user.title ?? null,
    user.avatar ?? null,
    user.integrityScore ?? 100,
    JSON.stringify(user.enrolledCourses || []),
    JSON.stringify(user.teachingCourses || []),
    user.createdAt || new Date().toISOString(),
  ];
}

function insertSql({ onConflict = false } = {}) {
  const placeholders = COLUMNS.map((_, index) => `$${index + 1}`).join(', ');
  return `
    INSERT INTO users (${COLUMNS.join(', ')})
    VALUES (${placeholders})
    ${onConflict ? 'ON CONFLICT (email) DO NOTHING' : ''}
    RETURNING *
  `;
}

export function createUserRepository(pool) {
  if (!pool || typeof pool.query !== 'function') {
    throw new Error('createUserRepository requires a pool with query()');
  }

  async function findByEmail(email) {
    const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    return mapUserRow(rows[0]);
  }

  async function findById(id) {
    const { rows } = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
    return mapUserRow(rows[0]);
  }

  async function create(user) {
    try {
      const { rows } = await pool.query(insertSql(), valuesFor(user));
      return mapUserRow(rows[0]);
    } catch (err) {
      if (err.code === '23505') {
        err.code = 'EMAIL_EXISTS';
      }
      throw err;
    }
  }

  async function importUser(user) {
    const { rows } = await pool.query(insertSql({ onConflict: true }), valuesFor(user));
    return mapUserRow(rows[0]);
  }

  async function count() {
    const { rows } = await pool.query('SELECT count(*)::int AS count FROM users');
    return rows[0].count;
  }

  return { findByEmail, findById, create, importUser, count };
}
