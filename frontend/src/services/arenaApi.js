/**
 * Arena API — ดึงรายการสนามประลองทักษะ "ครั้งเดียวจบ"
 *
 * หน้า ArenaSelection ใช้ payload ก้อนเดียวจาก fetchArenas() ไม่ยิงซ้ำรายการ์ด
 * ตอนนี้ backend ยังไม่มี route /arenas จึงตอบ MOCK เป็นค่าเริ่มต้น
 * เมื่อ backend พร้อม ตั้ง VITE_DEMO_MODE=false ใน .env แล้วหน้าเว็บไม่ต้องแก้เลย
 *
 * สัญญากับ backend — GET /arenas ต้องคืน data เป็นรูปนี้
 *   {
 *     reflexPoints: number,
 *     categories: [{ key, label }],
 *     arenas: [{
 *       id, no, title, desc, category,
 *       tags: [{ label, tone }],          // tone: sky|jade|peach|violet|rose|lilac|amber
 *       clears, best|null, level,
 *       badge: 'ai'|'chart'|'bolt'|'user',
 *       hot?, newLabel?, locked?
 *     }]
 *   }
 */

import { API_BASE_URL, USE_MOCK, DEMO_STATS } from '../config.js';

const TIMEOUT_MS = 12000;

/* ── ข้อมูลจำลอง ─────────────────────────────────────── */

export const ARENA_CATEGORIES = [
  { key: 'all', label: 'ทั้งหมด' },
  { key: 'coop', label: 'Co-op & Job Interview' },
  { key: 'pitch', label: 'Presentation & Pitch' },
  { key: 'crisis', label: 'Spontaneous & Crisis' },
];

export const MOCK_ARENAS = [
  {
    id: 'arena-01',
    no: 1,
    title: 'Tech Co-op Interview',
    desc: 'จำลองการสัมภาษณ์สหกิจฯ ของเฟิร์ม กับ AI Tech Lead แบบสมจริง',
    category: 'coop',
    tags: [
      { label: 'Technical Explanation', tone: 'sky' },
      { label: 'Handling Unknowns', tone: 'jade' },
      { label: 'Problem Solving', tone: 'peach' },
    ],
    clears: 3,
    best: 82,
    level: 4,
    badge: 'ai',
    hot: true,
    locked: false,
  },
  {
    id: 'arena-02',
    no: 2,
    title: 'Senior Project Defense',
    desc: 'ป้องกันโปรเจกต์ต่อหน้าคณะกรรมการ เน้นการสื่อสารเชิงเหตุผลและความมั่นใจ',
    category: 'pitch',
    tags: [
      { label: 'Structure & Logic', tone: 'violet' },
      { label: 'Clarity & Storytelling', tone: 'jade' },
      { label: 'Confidence', tone: 'peach' },
    ],
    clears: 2,
    best: 76,
    level: 3,
    badge: 'chart',
    hot: false,
    locked: false,
  },
  {
    id: 'arena-03',
    no: 3,
    title: 'Cross-Functional Crisis',
    desc: 'จัดการสถานการณ์กดดันจากหลายฝ่าย แก้ปัญหาเฉพาะหน้าและสื่อสารอย่างมืออาชีพ',
    category: 'crisis',
    tags: [
      { label: 'Crisis Management', tone: 'rose' },
      { label: 'Adaptability', tone: 'jade' },
      { label: 'Empathy', tone: 'lilac' },
    ],
    clears: 1,
    best: 88,
    level: 5,
    badge: 'bolt',
    hot: false,
    locked: false,
  },
  {
    id: 'arena-04',
    no: 4,
    title: 'HR & Culture Fit Interview',
    desc: 'สัมภาษณ์เชิงพฤติกรรมและวัฒนธรรมองค์กร วัดความเข้ากันกับทีม',
    category: 'coop',
    tags: [
      { label: 'Behavioral', tone: 'amber' },
      { label: 'Culture Fit', tone: 'sky' },
    ],
    clears: 0,
    best: null,
    level: 2,
    badge: 'user',
    hot: false,
    newLabel: true,
    locked: true,
  },
];

const MOCK_ARENA_PAYLOAD = {
  reflexPoints: DEMO_STATS.reflexPoints,
  categories: ARENA_CATEGORIES,
  arenas: MOCK_ARENAS,
};

/* ── การเรียกจริง ────────────────────────────────────── */

export class ArenaError extends Error {
  constructor(message, { status = 0, code = null } = {}) {
    super(message);
    this.name = 'ArenaError';
    this.status = status;
    this.code = code;
  }
}

/** เติมค่าที่ backend อาจไม่ส่งมา เพื่อให้หน้าเว็บวาดได้เสมอ */
function normalizeArena(raw, i) {
  return {
    id: raw.id ?? `arena-${i + 1}`,
    no: raw.no ?? i + 1,
    title: raw.title ?? 'สนามไม่มีชื่อ',
    desc: raw.desc ?? '',
    category: raw.category ?? 'coop',
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    clears: Number(raw.clears) || 0,
    best: raw.best == null ? null : Number(raw.best),
    level: Number(raw.level) || 1,
    badge: raw.badge ?? 'ai',
    hot: Boolean(raw.hot),
    newLabel: Boolean(raw.newLabel),
    locked: Boolean(raw.locked),
  };
}

function normalizePayload(payload) {
  const arenas = Array.isArray(payload?.arenas) ? payload.arenas : [];
  const categories = Array.isArray(payload?.categories) && payload.categories.length
    ? payload.categories
    : ARENA_CATEGORIES;
  return {
    reflexPoints: Number(payload?.reflexPoints) || 0,
    categories,
    arenas: arenas.map(normalizeArena),
  };
}

/**
 * ดึงรายการสนามทั้งหมดในครั้งเดียว
 * @param {{ signal?: AbortSignal }} options ให้ยกเลิกได้ตอน component unmount
 * @returns {Promise<typeof MOCK_ARENA_PAYLOAD>}
 */
export async function fetchArenas({ signal } = {}) {
  if (USE_MOCK) return mockFetch(signal);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  if (signal) signal.addEventListener('abort', () => controller.abort(), { once: true });

  let response;
  try {
    response = await fetch(`${API_BASE_URL}/arenas`, { signal: controller.signal });
  } catch (error) {
    if (signal?.aborted) throw new ArenaError('ยกเลิกการโหลด', { code: 'ABORTED' });
    if (error.name === 'AbortError') {
      throw new ArenaError('เซิร์ฟเวอร์ตอบช้าเกินไป ลองใหม่อีกครั้ง', { code: 'TIMEOUT' });
    }
    throw new ArenaError('เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่', { code: 'NETWORK' });
  } finally {
    clearTimeout(timer);
  }

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ArenaError(payload.message || `โหลดสนามไม่สำเร็จ (${response.status})`, {
      status: response.status,
    });
  }

  return normalizePayload(payload.data ?? payload);
}

/** จำลองดีเลย์เครือข่ายให้เห็น skeleton จริง ๆ และเคารพ signal ที่ส่งมา */
function mockFetch(signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve(structuredClone(MOCK_ARENA_PAYLOAD)), 620);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new ArenaError('ยกเลิกการโหลด', { code: 'ABORTED' }));
      },
      { once: true }
    );
  });
}

export { MOCK_ARENA_PAYLOAD };
