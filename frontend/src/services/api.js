/**
 * API Service Client
 * จัดการการยิง API ไปยัง Backend พร้อมระบบ Mock Data สำหรับ Frontend
 */

import { API_BASE_URL, USE_MOCK, DEMO_MODE, DEMO_USER } from "../config.js";

// ค่าทั้งสองมาจาก src/config.js ที่เดียว (อ่าน .env ให้แล้ว)
// USE_MOCK = true เมื่ออยู่โหมด demo หรือสั่ง VITE_USE_MOCK=true
const BASE_URL = API_BASE_URL;

const TIMEOUT_MS = 12000;

// ข้อมูลจำลองสำหรับช่วงที่ Backend ยังไม่เสร็จ
const MOCK_DATA = {
  health: {
    success: true,
    message: "[MOCK] Backend server is running (Mock mode)",
    timestamp: new Date().toISOString()
  }
};

/**
 * Error ของ API ที่พก status และชื่อ field ที่ผิดมาด้วย
 * ทำให้ฟอร์มเอาไปแปะใต้ช่องที่ผิดได้ตรงจุด
 */
export class ApiError extends Error {
  constructor(message, { status = 0, field = null, code = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.field = field;
    this.code = code;
  }
}

/**
 * ยิง request พร้อม timeout และแปลง error เป็นข้อความภาษาไทย
 */
async function request(path, { method = "GET", body, signal } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  // ให้ผู้เรียกยกเลิกเองได้ด้วย (เช่น ตอน component unmount)
  if (signal) signal.addEventListener("abort", () => controller.abort(), { once: true });

  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal
    });
  } catch (error) {
    clearTimeout(timer);
    if (error.name === "AbortError") {
      throw new ApiError("เซิร์ฟเวอร์ตอบช้าเกินไป ลองใหม่อีกครั้ง", { code: "TIMEOUT" });
    }
    throw new ApiError("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่", { code: "NETWORK" });
  } finally {
    clearTimeout(timer);
  }

  // เผื่อ backend ตอบ HTML หรือ body ว่าง จะได้ไม่ throw ตรงนี้
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(payload.message || httpMessage(response.status), {
      status: response.status,
      field: payload.field ?? null,
      code: payload.code ?? null
    });
  }

  return payload;
}

function httpMessage(status) {
  if (status === 400) return "ข้อมูลที่ส่งไปไม่ถูกต้อง ตรวจสอบอีกครั้ง";
  if (status === 401 || status === 403) return "รหัสนักศึกษาหรือเลขบัตรประชาชนไม่ถูกต้อง";
  if (status === 404) return "ยังไม่มีระบบเข้าสู่ระบบบนเซิร์ฟเวอร์ (404)";
  if (status === 429) return "ลองเข้าสู่ระบบถี่เกินไป รอสักครู่แล้วลองใหม่";
  if (status >= 500) return "เซิร์ฟเวอร์มีปัญหา ลองใหม่ภายหลัง";
  return `เข้าสู่ระบบไม่สำเร็จ (${status})`;
}

/**
 * ฟังก์ชันตรวจสอบสถานะของ Backend
 */
export async function checkBackendHealth() {
  if (USE_MOCK) {
    console.log("Using mock data for health check");
    return MOCK_DATA.health;
  }
  return request("/health");
}

/* ── เข้าสู่ระบบ ──────────────────────────────────────────
 *
 * ยิงไปที่  POST {BASE_URL}/auth/login
 * ส่ง       { studentId: "B6512345", citizenId: "1101400591233" }
 * คาดหวัง   200 → { success: true, token: "...", user: {...} }
 *           401 → { success: false, message: "...", field: "citizenId" }
 *
 * backend ยังไม่มี route นี้ ถ้ายิงตอนนี้จะได้ 404 พร้อมข้อความบอกในฟอร์ม
 * ระหว่างรอ ให้เปิด VITE_USE_MOCK=true ใน .env เพื่อทดสอบ flow ได้เลย
 * ────────────────────────────────────────────────────── */

export async function login({ studentId, citizenId }, { signal } = {}) {
  const data = USE_MOCK
    ? await mockLogin({ studentId, citizenId })
    : await request("/auth/login", { method: "POST", body: { studentId, citizenId }, signal });

  if (data.token) saveSession(data.token, data.user);
  return data;
}

async function mockLogin({ studentId, citizenId }) {
  await new Promise((r) => setTimeout(r, 900));

  // โหมด demo ต้องเข้าได้เสมอ จะได้ไม่มีอะไรพลาดตอนโชว์หน้าเวที
  // นอกโหมด demo ยังเก็บกติกาเดิมไว้: เลขบัตรลงท้ายด้วย 0 = จำลองรหัสผิด ไว้ทดสอบหน้า error
  if (!DEMO_MODE && citizenId.endsWith("0")) {
    throw new ApiError("รหัสนักศึกษาหรือเลขบัตรประชาชนไม่ถูกต้อง", { status: 401, field: "citizen" });
  }

  return {
    success: true,
    token: "mock-token-" + Date.now(),
    user: { studentId, name: DEMO_USER.displayName }
  };
}

/* ── เก็บ session ไว้ใน sessionStorage ───────────────────
 * ใช้ sessionStorage เพราะปิดแท็บแล้วหลุดเอง เหมาะกับเครื่องที่ใช้ร่วมกัน
 * ห่อ try/catch ไว้เพราะโหมดไม่ระบุตัวตนบางเบราว์เซอร์เขียนไม่ได้
 * ────────────────────────────────────────────────────── */

const SESSION_KEY = "sut_hackathon_session";

export function saveSession(token, user) {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ token, user }));
  } catch {
    /* เขียนไม่ได้ก็ปล่อยผ่าน ระบบยังใช้งานต่อได้ในแท็บนี้ */
  }
}

export function getSession() {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY)) || null;
  } catch {
    return null;
  }
}

export function clearSession() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* ไม่มีอะไรต้องทำ */
  }
}
