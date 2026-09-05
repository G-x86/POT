import React, { useEffect, useRef, useState } from 'react';
import BrandMark from '../components/BrandMark.jsx';
import Mascot from '../components/Mascot.jsx';
import { login } from '../services/api.js';
import { PREFILL_LOGIN, DEMO_USER } from '../config.js';
import './Login.css';

/* ── กติกาของรหัส ──────────────────────────────────────── */

const STUDENT_LEN = 8; // B + ตัวเลข 7 หลัก
const CITIZEN_LEN = 13;

const digitsOnly = (v) => v.replace(/\D/g, '');

/** จัดรูปเลขบัตรประชาชนเป็น x-xxxx-xxxxx-xx-x ระหว่างพิมพ์ */
function formatCitizen(raw) {
  const d = digitsOnly(raw).slice(0, CITIZEN_LEN);
  return [d.slice(0, 1), d.slice(1, 5), d.slice(5, 10), d.slice(10, 12), d.slice(12, 13)]
    .filter(Boolean)
    .join('-');
}

/** ตรวจหลักสุดท้ายของเลขบัตรประชาชนด้วยสูตร mod 11 ของกรมการปกครอง */
function isValidCitizen(raw) {
  const d = digitsOnly(raw);
  if (d.length !== CITIZEN_LEN) return false;
  let sum = 0;
  for (let i = 0; i < 12; i += 1) sum += Number(d[i]) * (13 - i);
  return ((11 - (sum % 11)) % 10) === Number(d[12]);
}

function normalizeStudent(raw) {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, STUDENT_LEN);
}

/* ── ไอคอนในช่องกรอก ───────────────────────────────────── */

const IconStudent = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12 4 2.5 9 12 14l9.5-5L12 4Z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
    <path d="M6.5 11.2V16c0 1.4 2.5 2.6 5.5 2.6s5.5-1.2 5.5-2.6v-4.8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    <path d="M21.5 9v5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);

const IconCitizen = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="2.5" y="5" width="19" height="14" rx="3" stroke="currentColor" strokeWidth="1.9" />
    <circle cx="8.5" cy="11" r="2.2" stroke="currentColor" strokeWidth="1.9" />
    <path d="M5.4 16c.6-1.4 1.8-2.1 3.1-2.1s2.5.7 3.1 2.1M14.5 10h4.2M14.5 13.5h4.2" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);

const IconEye = ({ off }) => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12Z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
    <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.9" />
    {off && <path d="M4 20 20 4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />}
  </svg>
);

/* ── ฟองไอคอนลอยรอบ hero ───────────────────────────────── */

const BUBBLES = [
  { key: 'cap', size: 86, top: '14%', left: '58%', delay: 0, dur: 7,
    path: 'M12 4 2.5 9 12 14l9.5-5L12 4Zm-5.5 7.2V16c0 1.4 2.5 2.6 5.5 2.6s5.5-1.2 5.5-2.6v-4.8' },
  { key: 'case', size: 74, top: '6%', left: '84%', delay: .6, dur: 8.5,
    path: 'M3.5 8.5h17v10a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-10Zm5 0V6a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v2.5' },
  { key: 'city', size: 66, top: '30%', left: '88%', delay: 1.2, dur: 6.4,
    path: 'M4 20V9l6-4v15M10 20V11h9v9M14 15h1.5M14 18h1.5' },
  { key: 'leaf', size: 62, top: '38%', left: '48%', delay: .3, dur: 9,
    path: 'M19 5c0 8-5 12-11 12a5 5 0 0 1 0-10c5 0 8-1 11-2ZM7.5 20c1-4 3-6.5 6-8.5' },
];

/* ── หน้าเข้าสู่ระบบ ────────────────────────────────────── */

export default function Login({ onSuccess }) {
  const [ready, setReady] = useState(false);
  const [peek, setPeek] = useState(false);

  // โหมด demo เติมรหัสมาให้เลย ผู้ใช้กดปุ่มเดียวก็เข้า Dashboard ได้ (ดู src/config.js)
  const [student, setStudent] = useState(PREFILL_LOGIN ? DEMO_USER.studentId : '');
  const [citizen, setCitizen] = useState(PREFILL_LOGIN ? formatCitizen(DEMO_USER.citizenId) : '');
  const [reveal, setReveal] = useState(false);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // idle | loading | done
  const [toast, setToast] = useState(false);

  const timers = useRef([]);
  const alive = useRef(true);
  const abort = useRef(null);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));

  useEffect(() => {
    // StrictMode ใน dev จะ mount ซ้ำ ต้องปลุก flag กลับทุกครั้งที่ effect รัน
    alive.current = true;
    const raf = requestAnimationFrame(() => setReady(true));
    return () => {
      alive.current = false;
      cancelAnimationFrame(raf);
      timers.current.forEach(clearTimeout);
      abort.current?.abort();
    };
  }, []);

  const citizenDigits = digitsOnly(citizen);

  function validate() {
    const next = {};
    if (student.length < STUDENT_LEN) next.student = `รหัสนักศึกษาต้องมี ${STUDENT_LEN} หลัก`;
    if (citizenDigits.length < CITIZEN_LEN) next.citizen = `เลขบัตรประชาชนต้องมี ${CITIZEN_LEN} หลัก`;
    else if (!isValidCitizen(citizenDigits)) next.citizen = 'เลขบัตรประชาชนไม่ถูกต้อง ลองตรวจอีกครั้ง';
    return next;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (status !== 'idle') return;

    const next = validate();
    setErrors(next);
    if (Object.keys(next).length) return;

    setStatus('loading');
    abort.current = new AbortController();

    try {
      const data = await login(
        { studentId: student, citizenId: citizenDigits },
        { signal: abort.current.signal }
      );
      if (!alive.current) return;

      setStatus('done');
      setToast(true);
      later(() => onSuccess?.(data), 900);

      // คืนปุ่มกลับสถานะปกติ เผื่อยังไม่มีหน้าถัดไปให้เด้งไป
      later(() => {
        if (!alive.current) return;
        setToast(false);
        setStatus('idle');
      }, 3800);
    } catch (err) {
      if (!alive.current) return;
      setStatus('idle');
      setErrors(err.field ? { [err.field]: err.message } : { form: err.message });
    }
  }

  const shellClass = [
    'stage',
    ready && 'is-ready',
    peek && 'is-peek',
    status === 'loading' && 'is-working',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={shellClass}>
      {/* พื้นหลังเรืองแสง */}
      <div className="aurora" aria-hidden="true">
        <span className="aurora__blob aurora__blob--a" />
        <span className="aurora__blob aurora__blob--b" />
        <span className="aurora__blob aurora__blob--c" />
      </div>

      {/* ── ส่วนหัว ───────────────────────────────────── */}
      <header className="hero">
        <div className="hero__top" style={{ '--d': '.10s' }}>
          <BrandMark />
        </div>

        <div className="hero__copy">
          <h1 className="headline">
            <span className="headline__line"><span className="headline__in" style={{ '--d': '.26s' }}>AI for</span></span>
            <span className="headline__line"><span className="headline__in" style={{ '--d': '.36s' }}>Future</span></span>
            <span className="headline__line">
              <span className="headline__in headline__in--hot" style={{ '--d': '.46s' }}>
                Workforce
                <em className="headline__year">2026</em>
              </span>
            </span>
          </h1>

          <svg className="swoosh" viewBox="0 0 220 20" fill="none" aria-hidden="true">
            <path d="M4 14C46 5 132 3 216 9" stroke="#FF9A55" strokeWidth="6" strokeLinecap="round" />
          </svg>

          <p className="tagline" style={{ '--d': '.78s' }}>
            ปล่อยไอเดีย ใช้ AI แก้ปัญหาจริง
            <br />
            เปลี่ยนไอเดียให้กลายเป็น <b>Prototype</b>
          </p>
        </div>

        <div className="orbit" aria-hidden="true">
          {BUBBLES.map((b, i) => (
            <span
              key={b.key}
              className="orbit__bubble"
              style={{
                '--size': `${b.size}px`,
                '--dur': `${b.dur}s`,
                '--float-delay': `${b.delay}s`,
                '--d': `${0.5 + i * 0.09}s`,
                top: b.top,
                left: b.left,
              }}
            >
              <svg viewBox="0 0 24 24" fill="none">
                <path d={b.path} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          ))}
        </div>

        <Mascot />
        <div className="skyline" aria-hidden="true">
          <svg viewBox="0 0 400 120" fill="none" preserveAspectRatio="none">
            <path d="M0 120V64h30V44l24-16 24 16v20h34V52h40v12h36V38l26-14 26 14v26h38V56h44v8h34v56H0Z" fill="#E2743C" opacity=".14" />
            <path d="M40 120V78m40 42V78m40 42V86m40 34V86m40 34V72m40 48V72m40 48V88m40 32V88" stroke="#C25A26" strokeWidth="2" opacity=".14" />
          </svg>
        </div>
      </header>

      {/* ── แผ่นฟอร์ม ─────────────────────────────────── */}
      <section className="sheet" style={{ '--d': '.88s' }}>
        <button
          type="button"
          className="sheet__grip"
          onClick={() => setPeek((p) => !p)}
          aria-expanded={!peek}
          aria-label={peek ? 'เปิดฟอร์มเข้าสู่ระบบ' : 'ย่อฟอร์มลงเพื่อดูภาพเต็ม'}
        >
          <span />
        </button>

        <div className="sheet__body">
          <h2 className="sheet__title" style={{ '--d': '1.02s' }}>ยินดีต้อนรับ!</h2>
          <p className="sheet__sub" style={{ '--d': '1.09s' }}>
            เข้าสู่ระบบเพื่อเริ่มต้นการเดินทางของคุณ
          </p>

          <form className="form" onSubmit={handleSubmit} noValidate>
            {/* รหัสนักศึกษา */}
            <div className={`field ${errors.student ? 'is-bad' : ''}`} style={{ '--d': '1.18s' }}>
              <label className="field__box" htmlFor="student-id">
                <span className="field__icon"><IconStudent /></span>
                <input
                  id="student-id"
                  className="field__input"
                  aria-label="รหัสนักศึกษา"
                  inputMode="text"
                  autoComplete="username"
                  spellCheck="false"
                  placeholder=" "
                  value={student}
                  onChange={(e) => {
                    setStudent(normalizeStudent(e.target.value));
                    setErrors((p) => (p.student || p.form ? { ...p, student: null, form: null } : p));
                  }}
                />
                <span className="field__label">รหัสนักศึกษา</span>
                <span className="field__ring" aria-hidden="true" />
              </label>
              <p className="field__msg" role={errors.student ? 'alert' : undefined}>
                {errors.student || 'ขึ้นต้นด้วยตัวอักษร ตามด้วยตัวเลข เช่น B6512345'}
              </p>
            </div>

            {/* เลขบัตรประชาชน */}
            <div className={`field ${errors.citizen ? 'is-bad' : ''}`} style={{ '--d': '1.26s' }}>
              <label className="field__box" htmlFor="citizen-id">
                <span className="field__icon"><IconCitizen /></span>
                <input
                  id="citizen-id"
                  className={`field__input field__input--num ${reveal ? '' : 'is-hidden'}`}
                  aria-label="เลขบัตรประชาชน 13 หลัก"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder=" "
                  value={citizen}
                  onChange={(e) => {
                    setCitizen(formatCitizen(e.target.value));
                    setErrors((p) => (p.citizen || p.form ? { ...p, citizen: null, form: null } : p));
                  }}
                />
                <span className="field__label">เลขบัตรประชาชน</span>
                <button
                  type="button"
                  className="field__peek"
                  onClick={() => setReveal((r) => !r)}
                  aria-label={reveal ? 'ซ่อนเลขบัตรประชาชน' : 'แสดงเลขบัตรประชาชน'}
                >
                  <IconEye off={reveal} />
                </button>
                <span className="field__ring" aria-hidden="true" />
              </label>

              <div className="ticks" aria-hidden="true">
                {Array.from({ length: CITIZEN_LEN }, (_, i) => (
                  <span key={i} className={`ticks__bar ${i < citizenDigits.length ? 'is-on' : ''}`} />
                ))}
              </div>

              <p className="field__msg" role={errors.citizen ? 'alert' : undefined}>
                {errors.citizen || `กรอกครบ 13 หลัก · ตอนนี้ ${citizenDigits.length}/13`}
              </p>
            </div>

            <button type="button" className="link-help" style={{ '--d': '1.33s' }}>
              เข้าระบบไม่ได้?
            </button>

            {errors.form && (
              <p className="form-error" role="alert">
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.9" />
                  <path d="M12 7.5v5.5M12 16.2h.01" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
                </svg>
                {errors.form}
              </p>
            )}

            {/* ปุ่มเข้าสู่ระบบ */}
            <button
              type="submit"
              className={`cta cta--${status}`}
              style={{ '--d': '1.40s' }}
              disabled={status !== 'idle'}
            >
              <span className="cta__sheen" aria-hidden="true" />
              <span className="cta__label">เข้าสู่ระบบ</span>

              <span className="cta__knob" aria-hidden="true">
                <svg className="cta__arrow" viewBox="0 0 24 24" fill="none">
                  <path d="M5 12h13m0 0-5-5m5 5-5 5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <svg className="cta__check" viewBox="0 0 24 24" fill="none">
                  <path d="m5 12.5 4.5 4.5L19 7" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span className="cta__spinner" />
              </span>

              {status === 'done' && (
                <span className="confetti" aria-hidden="true">
                  {Array.from({ length: 14 }, (_, i) => (
                    <i
                      key={i}
                      style={{
                        '--x': `${(Math.random() * 2 - 1) * 130}px`,
                        '--y': `${-40 - Math.random() * 110}px`,
                        '--r': `${Math.random() * 720 - 360}deg`,
                        '--c': ['#FF7A2F', '#FFB25E', '#FFFFFF', '#F0531C'][i % 4],
                        '--cd': `${i * 22}ms`,
                      }}
                    />
                  ))}
                </span>
              )}
            </button>
          </form>
        </div>
      </section>

      <div className={`toast ${toast ? 'is-up' : ''}`} role="status" aria-live="polite">
        {toast && 'เข้าสู่ระบบสำเร็จ ยินดีต้อนรับสู่ SUT Hackathon 2026'}
      </div>
    </div>
  );
}
