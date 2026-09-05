import { useEffect, useRef, useState, useCallback } from 'react';

/**
 * Voice Activity Detection แบบเบาๆ ใช้ AnalyserNode
 * - คืน isSpeaking, volume (0..1), getLastSpeechAt()
 * - threshold ปรับได้, hangoverMs กันเสียงขาดช่วงระหว่างพูดให้ไม่กระพริบ
 *
 * รับ MediaStream ตรง ๆ (ไม่ใช่ ref) เพราะ ref มี identity คงที่
 * effect จึงไม่มีวันรันใหม่ตอนสตรีมมาถึง แล้ว VAD จะเงียบตลอดกาล
 */
export default function useVad(stream, { threshold = 0.018, smoothing = 0.18, hangoverMs = 260 } = {}) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [volume, setVolume] = useState(0);
  const lastSpeechRef = useRef(0);
  const speakingRef = useRef(false);
  const rafRef = useRef(0);

  const getLastSpeechAt = useCallback(() => lastSpeechRef.current, []);

  useEffect(() => {
    const audioTracks = stream?.getAudioTracks?.() ?? [];
    if (audioTracks.length === 0) {
      lastSpeechRef.current = 0;
      speakingRef.current = false;
      setIsSpeaking(false);
      setVolume(0);
      return undefined;
    }

    // สตรีมใหม่ = เริ่มนับกันใหม่ ไม่งั้นตัวจับเวลาเงียบจะอ่านค่าของรอบก่อน
    lastSpeechRef.current = 0;
    speakingRef.current = false;

    let alive = true;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return undefined;

    const ctx = new Ctx();
    // บางเบราว์เซอร์เปิด context มาในสถานะ suspended จนกว่าจะมี user gesture
    ctx.resume?.().catch(() => {});

    const src = ctx.createMediaStreamSource(new MediaStream(audioTracks));
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.55;
    src.connect(analyser);
    const data = new Uint8Array(analyser.fftSize);

    let ema = 0;

    function tick() {
      if (!alive) return;
      rafRef.current = requestAnimationFrame(tick);

      // ใช้ RMS ของคลื่นเสียงจริง ไม่ใช่ค่าเฉลี่ยของสเปกตรัม
      // ค่าเฉลี่ยสเปกตรัมหารพลังงานเสียงพูดด้วยจำนวน bin ทั้งหมด (ส่วนใหญ่เป็นย่านที่เงียบ)
      // ค่าที่ได้จึงต่ำจนไม่เคยชนกับ threshold
      analyser.getByteTimeDomainData(data);
      let sumSq = 0;
      for (let i = 0; i < data.length; i++) {
        const v = (data[i] - 128) / 128;
        sumSq += v * v;
      }
      const rms = Math.sqrt(sumSq / data.length);
      ema = ema * smoothing + rms * (1 - smoothing);
      const vol = Math.min(1, ema * 3.4);
      setVolume(vol);

      const now = Date.now();
      if (ema > threshold) {
        lastSpeechRef.current = now;
        if (!speakingRef.current) {
          speakingRef.current = true;
          setIsSpeaking(true);
        }
      } else if (speakingRef.current && now - lastSpeechRef.current > hangoverMs) {
        // เว้นวรรคระหว่างประโยคไม่ควรนับว่าหยุดพูด รอให้เงียบจริงก่อน
        speakingRef.current = false;
        setIsSpeaking(false);
      }
    }
    tick();

    return () => {
      alive = false;
      cancelAnimationFrame(rafRef.current);
      try {
        src.disconnect();
      } catch {
        /* ปิดไปแล้วก็ปล่อย */
      }
      ctx.close().catch(() => {});
    };
  }, [stream, threshold, smoothing, hangoverMs]);

  return { isSpeaking, volume, getLastSpeechAt, lastSpeechRef, speakingRef };
}
