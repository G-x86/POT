import test from 'node:test';
import assert from 'node:assert';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createAuthService, AuthError } from '../modules/auth/auth.service.js';
import {
  deriveInitials,
  normalizeEmail,
  passwordByteLength,
} from '../modules/auth/auth.validation.js';

const JWT_SECRET = 'test-jwt-secret';

function createFakeUsers(seed = []) {
  const rows = [...seed];
  return {
    rows,
    async findByEmail(email) {
      return rows.find((user) => user.email === email) || null;
    },
    async findById(id) {
      return rows.find((user) => user.id === id) || null;
    },
    async create(user) {
      if (rows.some((row) => row.email === user.email)) {
        const err = new Error('duplicate email');
        err.code = 'EMAIL_EXISTS';
        throw err;
      }
      rows.push(user);
      return user;
    },
  };
}

function createService(seed = []) {
  const users = createFakeUsers(seed);
  const service = createAuthService({ users, jwtSecret: JWT_SECRET, bcryptRounds: 4 });
  return { users, service };
}

test('Auth validation: normalizes email and derives initials', () => {
  assert.equal(normalizeEmail('  Student@POT.edu '), 'student@pot.edu');
  assert.equal(deriveInitials('Nattapat S.'), 'NS');
  assert.equal(deriveInitials('ปิยะ ซีตานี'), 'ปซ');
  assert.equal(deriveInitials(''), 'ST');
});

test('Auth validation: counts Thai passwords in UTF-8 bytes', () => {
  assert.equal(passwordByteLength('ก'.repeat(24)), 72);
  assert.equal(passwordByteLength('ก'.repeat(25)), 75);
});

test('Auth register: creates a student, hashes the password, and returns no hash', async () => {
  const { users, service } = createService();
  const result = await service.register({
    name: 'Nattapat S.',
    email: ' Student@POT.edu ',
    password: 'student123',
    studentId: 'B6501234',
  });

  assert.equal(result.user.email, 'student@pot.edu');
  assert.equal(result.user.role, 'student');
  assert.equal(result.user.initials, 'NS');
  assert.equal(result.user.passwordHash, undefined);
  assert.equal(users.rows.length, 1);
  assert.notEqual(users.rows[0].passwordHash, 'student123');
  assert.equal(await bcrypt.compare('student123', users.rows[0].passwordHash), true);

  const payload = jwt.verify(result.token, JWT_SECRET);
  assert.equal(payload.userId, result.user.id);
  assert.equal(payload.role, 'student');
});

test('Auth register: rejects a duplicate email with 409', async () => {
  const { service } = createService();
  const input = {
    name: 'Nattapat S.',
    email: 'student@pot.edu',
    password: 'student123',
    studentId: 'B6501234',
  };
  await service.register(input);

  await assert.rejects(
    () => service.register(input),
    (err) => err instanceof AuthError && err.status === 409 && err.code === 'EMAIL_EXISTS'
  );
});

test('Auth register: rejects short passwords and passwords over 72 bytes', async () => {
  const { service } = createService();
  const base = { name: 'Nattapat S.', email: 'student@pot.edu', studentId: 'B6501234' };

  await assert.rejects(
    () => service.register({ ...base, password: 'short12' }),
    (err) => err instanceof AuthError && err.status === 422 && Boolean(err.fields.password)
  );

  await assert.rejects(
    () => service.register({ ...base, email: 'thai@pot.edu', password: 'ก'.repeat(25) }),
    (err) => err instanceof AuthError && err.status === 422 && Boolean(err.fields.password)
  );

  const accepted = await service.register({ ...base, email: 'thai-ok@pot.edu', password: 'ก'.repeat(24) });
  assert.equal(accepted.user.email, 'thai-ok@pot.edu');
});

test('Auth login: accepts a valid password and rejects a wrong or unknown one', async () => {
  const { service } = createService();
  await service.register({
    name: 'Nattapat S.',
    email: 'student@pot.edu',
    password: 'student123',
    studentId: 'B6501234',
  });

  const success = await service.login({ email: 'STUDENT@pot.edu', password: 'student123' });
  assert.equal(success.user.email, 'student@pot.edu');
  assert.equal(success.user.passwordHash, undefined);

  for (const input of [
    { email: 'student@pot.edu', password: 'wrong-password' },
    { email: 'nobody@pot.edu', password: 'student123' },
  ]) {
    await assert.rejects(
      () => service.login(input),
      (err) => err instanceof AuthError && err.status === 401 && err.code === 'AUTH_FAILED'
    );
  }
});

test('Auth login: preserves legacy passwords shorter than the new minimum', async () => {
  const passwordHash = bcrypt.hashSync('old1', 4);
  const { service } = createService([
    {
      id: 'u_legacy',
      email: 'legacy@pot.edu',
      passwordHash,
      name: 'Legacy User',
      initials: 'LU',
      role: 'student',
      studentId: 'B6500001',
      createdAt: new Date().toISOString(),
    },
  ]);

  const result = await service.login({ email: 'legacy@pot.edu', password: 'old1' });
  assert.equal(result.user.id, 'u_legacy');
});

test('Auth service: sanitizeUser strips passwordHash', () => {
  const { service } = createService();
  const user = { id: 'u_1', name: 'Test', passwordHash: 'secret' };
  assert.deepEqual(service.sanitizeUser(user), { id: 'u_1', name: 'Test' });
});
