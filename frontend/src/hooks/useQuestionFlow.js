import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * จัดการโฟลว์คำถาม + นับถอยหลังที่ "เอาไปแสดงบนหน้าจอได้"
 *
 * กติกา:
 *   - พูดแล้วเงียบครบ answeredMs (3s) => ไปข้อถัดไป
 *   - ยังไม่พูดเลยครบ idleMs (10s)   => ไปข้อถัดไป
 *
 * ต่างจากเวอร์ชันเดิมสองเรื่อง:
 *   1. มี enabled — ไม่เริ่มจับเวลาจนกว่ากล้อง/ไมค์จะพร้อม
 *      (ไม่งั้นคำถามจะไหลไปเองทั้งชุดตั้งแต่ยังไม่กดเริ่ม)
 *   2. คืน remainingMs/phase ให้ UI วาดวงแหวนนับถอยหลังได้จริง
 */

const TICK_MS = 100;

export default function useQuestionFlow(
  questions,
  { onAdvance, isSpeaking, getLastSpeechAt, enabled = true, paused = false, answeredMs = 3000, idleMs = 10000 } = {}
) {
  const [idx, setIdx] = useState(0);
  const [remainingMs, setRemainingMs] = useState(null);
  const [phase, setPhase] = useState('idle'); // idle | listening | wrapup | paused | done

  const startedAtRef = useRef(Date.now());
  const hadSpeechRef = useRef(false);
  const silenceStartRef = useRef(null);
  const timerRef = useRef(null);
  const advanceRef = useRef(null);

  const current = questions[idx] ?? null;
  const isDone = idx >= questions.length;

  const advance = useCallback(
    (reason = 'manual') => {
      setIdx((i) => {
        const n = Math.min(i + 1, questions.length);
        if (n !== i) {
          startedAtRef.current = Date.now();
          hadSpeechRef.current = false;
          silenceStartRef.current = null;
          onAdvance?.(questions[n] ?? null, reason, n);
        }
        return n;
      });
    },
    [questions, onAdvance]
  );
  advanceRef.current = advance;

  // รีเซ็ตเมื่อชุดคำถามเปลี่ยน
  useEffect(() => {
    setIdx(0);
    startedAtRef.current = Date.now();
    hadSpeechRef.current = false;
    silenceStartRef.current = null;
  }, [questions]);

  // นาฬิกาของข้อปัจจุบันเริ่มนับตอนที่ระบบพร้อมจริง ไม่ใช่ตอน mount
  useEffect(() => {
    if (!enabled) return;
    startedAtRef.current = Date.now();
    silenceStartRef.current = null;
  }, [enabled]);

  // ติดตามสถานะพูด/เงียบ
  useEffect(() => {
    if (isSpeaking) {
      hadSpeechRef.current = true;
      silenceStartRef.current = null;
    } else if (silenceStartRef.current == null) {
      silenceStartRef.current = Date.now();
    }
  }, [isSpeaking]);

  // ลูปหลัก — คำนวณเวลาที่เหลือทุก 100ms เพื่อให้วงแหวนเดินลื่น
  useEffect(() => {
    clearInterval(timerRef.current);

    if (isDone) {
      setPhase('done');
      setRemainingMs(null);
      return undefined;
    }
    if (!enabled || paused) {
      setPhase(paused ? 'paused' : 'idle');
      setRemainingMs(null);
      return undefined;
    }

    timerRef.current = setInterval(() => {
      const now = Date.now();

      if (isSpeaking) {
        setPhase('listening');
        setRemainingMs(null);
        return;
      }

      if (hadSpeechRef.current) {
        // เคยพูดแล้ว: เงียบครบ answeredMs ถือว่าตอบจบ
        const lastSpeech = getLastSpeechAt?.() || silenceStartRef.current || now;
        const left = answeredMs - (now - lastSpeech);
        setPhase('wrapup');
        setRemainingMs(Math.max(0, left));
        if (left <= 0) advanceRef.current?.('silence-3s');
        return;
      }

      // ยังไม่พูดเลย: ให้เวลาคิดถึง idleMs
      const left = idleMs - (now - startedAtRef.current);
      setPhase('idle');
      setRemainingMs(Math.max(0, left));
      if (left <= 0) advanceRef.current?.('silence-10s');
    }, TICK_MS);

    return () => clearInterval(timerRef.current);
  }, [isDone, enabled, paused, isSpeaking, getLastSpeechAt, answeredMs, idleMs, idx]);

  const limitMs = hadSpeechRef.current ? answeredMs : idleMs;
  const countdownProgress = remainingMs == null ? 0 : 1 - remainingMs / limitMs;

  return { idx, current, isDone, advance, setIdx, remainingMs, limitMs, countdownProgress, phase };
}
