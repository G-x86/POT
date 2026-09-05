/**
 * สร้าง payload ส่ง API สัมภาษณ์ — 512x512 jpeg + webm/opus 1s
 * รองรับทั้ง JSON (base64) และ FormData (Blob) แล้วแต่ backend รับแบบไหน
 *
 * อ่านค่าโหมด mock จาก src/config.js ที่เดียว
 * (ก่อนหน้านี้เทียบ import.meta.env.VITE_USE_MOCK === 'true' ตรง ๆ
 *  ค่าใน .env ที่เขียนว่า TRUE ตัวใหญ่จึงหลุดไปยิง backend ที่ยังไม่มี route)
 */

import { API_BASE_URL, USE_MOCK } from '../config.js';
import { postMockAnalyze } from '../data/mockInterview.js';

export function buildPayload({ modelId, questionId, frameBlob, audioBlob, ts = Date.now() }) {
  return {
    modelId,
    questionId,
    ts,
    frame: frameBlob, // Blob jpeg 512x512
    audioChunk: audioBlob, // Blob webm 1s
    meta: { width: 512, height: 512, mimeFrame: 'image/jpeg', mimeAudio: 'audio/webm;codecs=opus' },
  };
}

export async function sendInterviewPayload(payload, { signal } = {}) {
  if (USE_MOCK) {
    return postMockAnalyze(payload, { signal });
  }

  // ส่งแบบ FormData เพื่อไม่ต้อง base64 ให้หนัก RAM
  const fd = new FormData();
  fd.append('modelId', payload.modelId ?? 'default');
  fd.append('questionId', payload.questionId ?? '');
  fd.append('ts', String(payload.ts));
  fd.append('meta', JSON.stringify(payload.meta));
  if (payload.frame) fd.append('frame', payload.frame, `frame-${payload.ts}.jpg`);
  if (payload.audioChunk) fd.append('audio', payload.audioChunk, `audio-${payload.ts}.webm`);

  const res = await fetch(`${API_BASE_URL}/interview/analyze`, {
    method: 'POST',
    body: fd,
    signal,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `analyze failed ${res.status}`);
  return data;
}

// แปลง Blob เป็น base64 ถ้าต้องการ JSON payload แทน FormData
export function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}
