import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell from './AuthShell.jsx';
import { useAuth } from './AuthProvider.jsx';
import { homeForRole } from './ProtectedRoute.jsx';
import { APIError } from '../../lib/apiClient.js';
import { EyeIcon } from './AuthIcons.jsx';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ email: '', password: '' });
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
    if (!EMAIL_RE.test(values.email.trim())) next.email = 'กรอกอีเมลให้ถูกต้อง';
    if (!values.password) next.password = 'กรุณากรอกรหัสผ่าน';
    return next;
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    const next = validate();
    setErrors(next);
    setFormError('');
    if (Object.keys(next).length > 0) {
      const first = Object.keys(next)[0];
      document.getElementById(`login-${first}`)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({
        email: values.email.trim(),
        password: values.password,
      });
      navigate(homeForRole(user.role), { replace: true });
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
      mode="login"
      note="กลับมาต่อความคิดเดิม"
      headline={<>ทุกคำตอบที่ดี<br/>เริ่มจากคำถามที่ยังไม่จบ</>}
      sub="เข้าสู่ระบบเพื่อกลับไปยังจุดที่คุณกำลังคิดค้างไว้"
    >
      <form className="auth-form" onSubmit={onSubmit} noValidate>
        {formError && <div className="auth-alert" role="alert">{formError}</div>}

        <div className="auth-field">
          <label htmlFor="login-email">อีเมล</label>
          <input
            id="login-email"
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@pot.edu"
            value={values.email}
            onChange={update('email')}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'login-email-error' : undefined}
          />
          {errors.email && <p className="auth-error" id="login-email-error">{errors.email}</p>}
        </div>

        <div className="auth-field">
          <label htmlFor="login-password">รหัสผ่าน</label>
          <div className="auth-field__control">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              autoComplete="current-password"
              placeholder="รหัสผ่านของคุณ"
              value={values.password}
              onChange={update('password')}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'login-password-error' : undefined}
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
          {errors.password && <p className="auth-error" id="login-password-error">{errors.password}</p>}
        </div>

        <button type="submit" className="auth-button" disabled={submitting}>
          {submitting ? 'กำลังเข้าสู่ระบบ…' : 'เข้าสู่ระบบ'}
        </button>

        <p className="auth-switch">
          ยังไม่มีบัญชี? <Link to="/register">สมัครสมาชิก</Link>
        </p>
      </form>
    </AuthShell>
  );
}
