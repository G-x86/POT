const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const PASSWORD_MIN_CHARS = 8;
export const PASSWORD_MAX_BYTES = 72;

export function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

export function deriveInitials(name) {
  const initials = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return initials || 'ST';
}

export function passwordByteLength(value) {
  return Buffer.byteLength(String(value || ''), 'utf8');
}

export function validateRegistration(input = {}) {
  const fields = {};
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const email = normalizeEmail(input.email);
  const studentId = typeof input.studentId === 'string' ? input.studentId.trim() : '';
  const password = typeof input.password === 'string' ? input.password : '';

  if (name.length < 2 || name.length > 80) {
    fields.name = 'กรุณากรอกชื่อ 2–80 ตัวอักษร';
  }
  if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
    fields.email = 'กรอกอีเมลให้ถูกต้อง';
  }
  if (password.length < PASSWORD_MIN_CHARS) {
    fields.password = `รหัสผ่านต้องมีอย่างน้อย ${PASSWORD_MIN_CHARS} ตัวอักษร`;
  } else if (passwordByteLength(password) > PASSWORD_MAX_BYTES) {
    fields.password = `รหัสผ่านยาวเกินไป (สูงสุด ${PASSWORD_MAX_BYTES} ไบต์)`;
  }
  if (studentId.length < 3 || studentId.length > 20) {
    fields.studentId = 'กรุณากรอกรหัสนักศึกษา 3–20 ตัวอักษร';
  }

  if (Object.keys(fields).length > 0) return { ok: false, fields };
  return { ok: true, value: { name, email, password, studentId } };
}

export function validateLogin(input = {}) {
  const fields = {};
  const email = normalizeEmail(input.email);
  const password = typeof input.password === 'string' ? input.password : '';

  if (!email || !EMAIL_RE.test(email)) {
    fields.email = 'กรอกอีเมลให้ถูกต้อง';
  }
  if (!password) {
    fields.password = 'กรุณากรอกรหัสผ่าน';
  }

  if (Object.keys(fields).length > 0) return { ok: false, fields };
  return { ok: true, value: { email, password } };
}
