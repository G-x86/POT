import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell from './AuthShell.jsx';
import { useAuth } from './AuthProvider.jsx';
import { APIError } from '../../lib/apiClient.js';
import { EyeIcon } from './AuthIcons.jsx';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN = 8;
const PASSWORD_MAX_BYTES = 72;

const byteLength = (value) => new TextEncoder().encode(value).length;

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({
    name: '',
    email: '',
    studentId: '',
    password: '',
    confirm: '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const update = (key) => (event) => {
    setValues((current) => ({ ...current, [key]: event.target.value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setFormError('');
  };

  const validate = () => {
    const next = {};
    const name = values.name.trim();
    const email = values.email.trim();
    const studentId = values.studentId.trim();

    if (name.length < 2 || name.length > 80) next.name = 'กรุณากรอกชื่อ 2–80 ตัวอักษร';
    if (!EMAIL_RE.test(email)) next.email = 'กรอกอีเมลให้ถูกต้อง';
    if (studentId.length < 3 || studentId.length > 20) next.studentId = 'กรุณากรอกรหัสนักศึกษา 3–20 ตัวอักษร';
    if (values.password.length < PASSWORD_MIN) {
      next.password = `รหัสผ่านต้องมีอย่างน้อย ${PASSWORD_MIN} ตัวอักษร`;
    } else if (byteLength(values.password) > PASSWORD_MAX_BYTES) {
      next.password = `รหัสผ่านยาวเกินไป (สูงสุด ${PASSWORD_MAX_BYTES} ไบต์)`;
    }
    if (values.confirm !== values.password) next.confirm = 'รหัสผ่านทั้งสองช่องไม่ตรงกัน';

    return next;
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    const next = validate();
    setErrors(next);
    setFormError('');
    if (Object.keys(next).length > 0) {
      const first = Object.keys(next)[0];
      document.getElementById(`register-${first}`)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: values.name.trim(),
        email: values.email.trim(),
        studentId: values.studentId.trim(),
        password: values.password,
      });
      navigate('/', { replace: true });
    } catch (err) {
      if (err instanceof APIError && err.fields) {
        setErrors(err.fields);
      }
      setFormError(err.message || 'เกิดข้อผิดพลาด ลองอีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      mode="register"
      note="จุดเริ่มต้นของคุณ"
      headline={<>เริ่มจากคำถามแรก<br/>และตามมันไปจนสุด</>}
      sub="สร้างบัญชีนักศึกษาเพื่อเริ่มเรียนรู้ผ่านการตั้งคำถาม"
    >
      <form className="auth-form" onSubmit={onSubmit} noValidate>
        {formError && <div className="auth-alert" role="alert">{formError}</div>}

        <div className="auth-field">
          <label htmlFor="register-name">ชื่อที่แสดง</label>
          <input
            id="register-name"
            type="text"
            name="name"
            autoComplete="name"
            placeholder="ชื่อและนามสกุล"
            value={values.name}
            onChange={update('name')}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'register-name-error' : undefined}
          />
          {errors.name && <p className="auth-error" id="register-name-error">{errors.name}</p>}
        </div>

        <div className="auth-field">
          <label htmlFor="register-email">อีเมล</label>
          <input
            id="register-email"
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@pot.edu"
            value={values.email}
            onChange={update('email')}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'register-email-error' : undefined}
          />
          {errors.email && <p className="auth-error" id="register-email-error">{errors.email}</p>}
        </div>

        <div className="auth-field">
          <label htmlFor="register-studentId">รหัสนักศึกษา</label>
          <input
            id="register-studentId"
            type="text"
            name="studentId"
            autoComplete="off"
            placeholder="B6501234"
            value={values.studentId}
            onChange={update('studentId')}
            aria-invalid={Boolean(errors.studentId)}
            aria-describedby={errors.studentId ? 'register-studentId-error' : undefined}
          />
          {errors.studentId && <p className="auth-error" id="register-studentId-error">{errors.studentId}</p>}
        </div>

        <div className="auth-field">
          <label htmlFor="register-password">รหัสผ่าน</label>
          <div className="auth-field__control">
            <input
              id="register-password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              autoComplete="new-password"
              placeholder={`อย่างน้อย ${PASSWORD_MIN} ตัวอักษร`}
              value={values.password}
              onChange={update('password')}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'register-password-error' : undefined}
            />
            <button
              type="button"
              className="auth-eye"
              aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
              onClick={() => setShowPassword((open) => !open)}
            >
              <EyeIcon open={showPassword} />
            </button>
          </div>
          {errors.password && <p className="auth-error" id="register-password-error">{errors.password}</p>}
        </div>

        <div className="auth-field">
          <label htmlFor="register-confirm">ยืนยันรหัสผ่าน</label>
          <input
            id="register-confirm"
            type="password"
            name="confirm"
            autoComplete="new-password"
            placeholder="พิมพ์รหัสผ่านอีกครั้ง"
            value={values.confirm}
            onChange={update('confirm')}
            aria-invalid={Boolean(errors.confirm)}
            aria-describedby={errors.confirm ? 'register-confirm-error' : undefined}
          />
          {errors.confirm && <p className="auth-error" id="register-confirm-error">{errors.confirm}</p>}
        </div>

        <button type="submit" className="auth-button" disabled={submitting}>
          {submitting ? 'กำลังสร้างบัญชี…' : 'สร้างบัญชี'}
        </button>

        <p className="auth-switch">
          มีบัญชีอยู่แล้ว? <Link to="/login">เข้าสู่ระบบ</Link>
        </p>

        <p className="auth-fineprint">
          สมัครได้เฉพาะบัญชีนักศึกษา สำหรับอาจารย์ใช้บัญชีที่ผู้ดูแลระบบออกให้
        </p>
      </form>
    </AuthShell>
  );
}
