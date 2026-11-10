import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {
  deriveInitials,
  validateLogin,
  validateRegistration,
} from './auth.validation.js';

const DUMMY_HASH = bcrypt.hashSync('pot-dummy-password', 10);

export class AuthError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.name = 'AuthError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

function toPublicUser(user) {
  const { passwordHash, ...safe } = user;
  return safe;
}

export function createAuthService({ users, jwtSecret, bcryptRounds = 10 }) {
  if (!users) throw new Error('createAuthService requires a users repository');
  if (!jwtSecret) throw new Error('createAuthService requires a JWT secret');

  function signToken(user) {
    return jwt.sign({ userId: user.id, role: user.role }, jwtSecret, { expiresIn: '7d' });
  }

  function verifyToken(token) {
    return jwt.verify(token, jwtSecret);
  }

  function sanitizeUser(user) {
    return user ? toPublicUser(user) : null;
  }

  async function register(input) {
    const result = validateRegistration(input || {});
    if (!result.ok) {
      throw new AuthError(422, 'VALIDATION_ERROR', 'กรุณาตรวจสอบข้อมูลที่กรอก', result.fields);
    }

    const { name, email, password, studentId } = result.value;
    const existing = await users.findByEmail(email);
    if (existing) {
      throw new AuthError(409, 'EMAIL_EXISTS', 'อีเมลนี้มีบัญชีอยู่แล้ว');
    }

    const passwordHash = await bcrypt.hash(password, bcryptRounds);
    const user = {
      id: `u_${crypto.randomUUID()}`,
      email,
      passwordHash,
      name,
      initials: deriveInitials(name),
      role: 'student',
      studentId,
      major: null,
      department: null,
      title: null,
      avatar: null,
      integrityScore: 100,
      enrolledCourses: [],
      teachingCourses: [],
      createdAt: new Date().toISOString(),
    };

    try {
      const created = await users.create(user);
      return { token: signToken(created), user: sanitizeUser(created) };
    } catch (err) {
      if (err.code === 'EMAIL_EXISTS' || err.code === '23505') {
        throw new AuthError(409, 'EMAIL_EXISTS', 'อีเมลนี้มีบัญชีอยู่แล้ว');
      }
      throw err;
    }
  }

  async function login(input) {
    const result = validateLogin(input || {});
    if (!result.ok) {
      throw new AuthError(422, 'VALIDATION_ERROR', 'กรุณาตรวจสอบข้อมูลที่กรอก', result.fields);
    }

    const { email, password } = result.value;
    const user = await users.findByEmail(email);
    const passwordHash = user?.passwordHash || DUMMY_HASH;
    const matches = await bcrypt.compare(password, passwordHash);

    if (!user || !matches) {
      throw new AuthError(401, 'AUTH_FAILED', 'อีเมลหรือรหัสผ่านไม่ถูกต้อง');
    }

    return { token: signToken(user), user: sanitizeUser(user) };
  }

  return { register, login, sanitizeUser, signToken, verifyToken };
}
