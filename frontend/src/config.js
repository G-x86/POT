/**
 * ศูนย์รวมค่าตั้งของฝั่ง Frontend — แก้ที่ไฟล์นี้ไฟล์เดียว
 *
 * โหมด demo (เปิดไว้เป็นค่าเริ่มต้น):
 *   กด "เข้าสู่ระบบ" แล้วเข้าหน้า Dashboard ได้เลย ไม่ต้องมี backend รันอยู่
 *   ชื่อ/ระดับ/คะแนนที่โชว์ทั้งหน้ามาจาก DEMO_USER กับ DEMO_STATS ด้านล่างนี้
 *
 * ปิดโหมด demo เพื่อต่อ backend จริง: ใส่ VITE_DEMO_MODE=false ใน .env
 * ทุกค่าที่นี่ override ด้วย .env ได้หมด (ชื่อตัวแปรต้องขึ้นต้นด้วย VITE_)
 */

/** อ่านค่า boolean จาก .env แบบไม่แคร์ตัวพิมพ์ ("TRUE" กับ "true" ใช้ได้เหมือนกัน) */
const flag = (value, fallback) =>
  value === undefined || value === '' ? fallback : String(value).trim().toLowerCase() === 'true';

const text = (value, fallback) =>
  value === undefined || value === '' ? fallback : String(value).trim();

/* ── การเชื่อมต่อ ────────────────────────────────────── */

export const API_BASE_URL = text(import.meta.env.VITE_API_BASE_URL, 'http://localhost:5000/api');

/** true = ไม่ยิง backend เลยสักเส้น ใช้ข้อมูลในไฟล์นี้แทนทั้งหมด */
export const DEMO_MODE = flag(import.meta.env.VITE_DEMO_MODE, true);

/** โหมด demo บังคับใช้ข้อมูลจำลองเสมอ นอกเหนือจากนั้นค่อยดู VITE_USE_MOCK */
export const USE_MOCK = DEMO_MODE || flag(import.meta.env.VITE_USE_MOCK, false);

/** เติมรหัสลงฟอร์มเข้าสู่ระบบให้เลย ตอน demo จะได้กดปุ่มเดียวจบ */
export const PREFILL_LOGIN = flag(import.meta.env.VITE_DEMO_PREFILL, DEMO_MODE);

/* ── ข้อมูลที่ใช้ตอน demo ─────────────────────────────
 * แก้ตรงนี้ได้ตามใจ หน้า Login และ Dashboard จะเปลี่ยนตามทันที
 * ────────────────────────────────────────────────────── */

export const DEMO_USER = {
  displayName: text(import.meta.env.VITE_DEMO_NAME, 'ธนกฤต ศรีสมบัติ'),
  studentId: text(import.meta.env.VITE_DEMO_STUDENT_ID, 'B6512345'),

  // ต้องเป็นเลขบัตร 13 หลักที่หลักตรวจสอบถูกต้อง ไม่งั้นฟอร์มจะไม่ให้ผ่าน
  citizenId: text(import.meta.env.VITE_DEMO_CITIZEN_ID, '1101400591233'),

  level: 12,
  rank: 'Junior Presenter',
  exp: { current: 1240, next: 2000 },
};

export const DEMO_STATS = {
  streakDays: 5,
  reflexPoints: 840,
  badges: 12,
};
