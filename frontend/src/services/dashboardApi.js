/**
 * Dashboard API — ดึงข้อมูลหน้า Dashboard "ครั้งเดียวจบ"
 *
 * ทั้งหน้าใช้ payload ก้อนเดียวจาก fetchDashboard() ไม่มีการยิงซ้ำรายการ์ด
 * ตอนนี้ backend ยังไม่มี route /dashboard จึงตอบ MOCK เป็นค่าเริ่มต้น
 * ชื่อและตัวเลขของผู้ใช้ดึงมาจาก src/config.js ให้แก้ตอน demo ได้ที่เดียว
 * เมื่อ backend พร้อม ตั้ง VITE_DEMO_MODE=false ใน .env แล้วโค้ดหน้าเว็บไม่ต้องแก้เลย
 */

import { API_BASE_URL, USE_MOCK, DEMO_USER, DEMO_STATS } from '../config.js';

const BASE_URL = API_BASE_URL;

const TIMEOUT_MS = 12000;

/* ── ข้อมูลจำลอง ─────────────────────────────────────────
 * โครงนี้คือสิ่งที่ตกลงกับ backend ว่า GET /dashboard ต้องคืนมาใน data
 * วันที่เก็บเป็น ISO ล้วน แล้วให้หน้าเว็บจัดรูปแบบเป็นไทยเอง
 * ────────────────────────────────────────────────────── */

const MOCK_DASHBOARD = {
  // ชื่อ ระดับ และคะแนนสามช่องบนสุด แก้ได้ที่ src/config.js ที่เดียว
  user: {
    displayName: DEMO_USER.displayName,
    studentId: DEMO_USER.studentId,
    level: DEMO_USER.level,
    rank: DEMO_USER.rank,
    exp: DEMO_USER.exp,
  },

  stats: DEMO_STATS,

  // ค่าทักษะ 0–100 เรียงตามที่จะวาดบน radar (ตามเข็มนาฬิกาเริ่มจากบนสุด)
  skills: [
    { key: 'composure', label: 'Composure & Reflex', labelTh: 'ความนิ่งและปฏิภาณ', score: 78 },
    { key: 'tone', label: 'Tone & Confidence', labelTh: 'น้ำเสียงและความมั่นใจ', score: 82 },
    { key: 'dialogue', label: 'Dialogue Crafting', labelTh: 'การเรียบเรียงบทสนทนา', score: 74 },
    { key: 'resilience', label: 'Resilience under Pressure', labelTh: 'ความทนต่อแรงกดดัน', score: 69 },
  ],

  growth: {
    rangeDays: 30,
    changePercent: 23,
    series: [
      { date: '2026-04-21', score: 58 },
      { date: '2026-04-25', score: 55 },
      { date: '2026-04-28', score: 63 },
      { date: '2026-05-02', score: 61 },
      { date: '2026-05-05', score: 68 },
      { date: '2026-05-09', score: 66 },
      { date: '2026-05-12', score: 73 },
      { date: '2026-05-16', score: 76 },
      { date: '2026-05-19', score: 82 },
    ],
  },

  vault: {
    savedAnswers: 24,
    lastSavedAt: '2026-05-19T20:31:00+07:00',
  },

  sessions: [
    {
      id: 'ss-104',
      title: 'Interview Scenario',
      type: 'interview',
      mode: 'normal',
      playedAt: '2026-05-19T20:30:00+07:00',
      score: 82,
      delta: 6,
    },
    {
      id: 'ss-103',
      title: 'Group Discussion',
      type: 'group',
      mode: 'chill',
      playedAt: '2026-05-18T19:15:00+07:00',
      score: 76,
      delta: -3,
    },
    {
      id: 'ss-102',
      title: 'Presentation Pitch',
      type: 'pitch',
      mode: 'boss',
      playedAt: '2026-05-16T21:10:00+07:00',
      score: 71,
      delta: -5,
    },
  ],

  recommendation: {
    title: 'ตอบคำถามกดดันจากกรรมการ',
    summary: 'ฝึกรับคำถามยาก ๆ ในสถานการณ์จริง พร้อมรักษาความมั่นใจให้อยู่กับตัว',
    reason: 'เหมาะกับคุณ เพราะคะแนนความทนต่อแรงกดดันยังตามหลังทักษะอื่น',
    costPoints: 10,
    defaultMode: 'normal',
    modes: [
      { key: 'chill', name: 'Chill', caption: 'ผ่อนคลาย' },
      { key: 'normal', name: 'Normal', caption: 'มาตรฐาน' },
      { key: 'boss', name: 'Boss Fight', caption: 'ท้าทายที่สุด' },
    ],
  },

  quests: { done: 1, total: 3 },
  notifications: 2,
};

/* ── สนามประลองทักษะ (Arena) ──────────────────────────
 * ย้ายไปอยู่ services/arenaApi.js แล้ว พร้อม fetchArenas() ที่สลับ mock/API ได้
 * คง re-export ไว้ให้โค้ดเดิมที่ import จากไฟล์นี้ยังทำงานต่อได้
 * ────────────────────────────────────────────────────── */
export { ARENA_CATEGORIES, MOCK_ARENAS, fetchArenas, ArenaError } from './arenaApi.js';

/* ── การเรียกจริง ────────────────────────────────────── */

export class DashboardError extends Error {
  constructor(message, { status = 0, code = null } = {}) {
    super(message);
    this.name = 'DashboardError';
    this.status = status;
    this.code = code;
  }
}

/**
 * ดึงข้อมูลทั้งหน้าในครั้งเดียว
 * @param {{ signal?: AbortSignal }} options ให้ยกเลิกได้ตอน component unmount
 * @returns {Promise<typeof MOCK_DASHBOARD>}
 */
export async function fetchDashboard({ signal } = {}) {
  if (USE_MOCK) return mockFetch(signal);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  if (signal) signal.addEventListener('abort', () => controller.abort(), { once: true });

  let response;
  try {
    response = await fetch(`${BASE_URL}/dashboard`, { signal: controller.signal });
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new DashboardError('เซิร์ฟเวอร์ตอบช้าเกินไป ลองใหม่อีกครั้ง', { code: 'TIMEOUT' });
    }
    throw new DashboardError('เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่', { code: 'NETWORK' });
  } finally {
    clearTimeout(timer);
  }

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new DashboardError(payload.message || `โหลดข้อมูลไม่สำเร็จ (${response.status})`, {
      status: response.status,
    });
  }

  return payload.data ?? payload;
}

/** จำลองดีเลย์เครือข่ายให้เห็น skeleton จริง ๆ และเคารพ signal ที่ส่งมา */
function mockFetch(signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve(structuredClone(MOCK_DASHBOARD)), 700);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new DashboardError('ยกเลิกการโหลด', { code: 'ABORTED' }));
      },
      { once: true }
    );
  });
}

export { MOCK_DASHBOARD };
