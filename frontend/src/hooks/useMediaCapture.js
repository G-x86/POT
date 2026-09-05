import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * กล้องหน้า 512x512 2fps + ไมค์ webm/opus 1s chunk
 * - ขอสิทธิ์เมื่อเรียก start() ไม่ auto ตอน mount (กัน Safari block)
 * - เก็บ latestFrameRef / latestAudioRef เพื่อส่งทันทีตอนเลือก model/เปลี่ยนคำถาม
 *
 * สำคัญ: MediaRecorder ต้องรับ "สตรีมเสียงล้วน" เท่านั้น
 * ถ้าส่งสตรีมที่มี video track เข้าไปพร้อม mimeType audio/webm
 * Chrome จะโยน "Failed to execute 'start' on 'MediaRecorder'" ทันที
 */

/** เลือก mimeType เสียงตัวแรกที่เบราว์เซอร์นี้รองรับ ('' = ให้เบราว์เซอร์เลือกเอง) */
function pickAudioMime() {
  if (typeof MediaRecorder === 'undefined') return null;
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/mp4', // Safari
  ];
  for (const type of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(type)) return type;
    } catch {
      /* บางเบราว์เซอร์ไม่มี isTypeSupported — ข้ามไป */
    }
  }
  return '';
}

export default function useMediaCapture({ fps = 2 } = {}) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const recorderRef = useRef(null);
  const frameTimerRef = useRef(null);
  const audioChunksRef = useRef([]);

  const latestFrameRef = useRef(null); // Blob jpeg 512x512
  const latestAudioRef = useRef(null); // Blob webm 1s ล่าสุด
  const latestFrameUrlRef = useRef(null); // objectURL ไว้ preview debug

  const [stream, setStream] = useState(null); // state ด้วย เพื่อให้ hook อื่น (VAD) รู้ตัวว่ามีสตรีมแล้ว
  const [status, setStatus] = useState('idle'); // idle | requesting | live | denied | error
  const [error, setError] = useState('');
  const [warning, setWarning] = useState(''); // ปัญหาที่ไม่ถึงกับต้องหยุดทั้งหน้า เช่น อัดเสียงไม่ได้
  const [hasVideo, setHasVideo] = useState(false);
  const [hasAudio, setHasAudio] = useState(false);
  const [frameCount, setFrameCount] = useState(0);
  const [audioCount, setAudioCount] = useState(0);

  const intervalMs = Math.round(1000 / fps);

  const stopRecorder = useCallback(() => {
    const rec = recorderRef.current;
    recorderRef.current = null;
    if (!rec) return;
    rec.ondataavailable = null;
    rec.onerror = null;
    try {
      if (rec.state !== 'inactive') rec.stop();
    } catch {
      /* หยุดซ้ำไม่เป็นไร */
    }
  }, []);

  const stop = useCallback(() => {
    clearInterval(frameTimerRef.current);
    frameTimerRef.current = null;
    stopRecorder();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setStream(null);
    if (latestFrameUrlRef.current) {
      URL.revokeObjectURL(latestFrameUrlRef.current);
      latestFrameUrlRef.current = null;
    }
    audioChunksRef.current = [];
    setHasVideo(false);
    setHasAudio(false);
    setWarning('');
    setStatus('idle');
  }, [stopRecorder]);

  const captureFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    // บังคับ 512x512 ตลอด ไม่สน aspect ต้นฉบับ — crop กลางให้เต็มเฟรม
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (!vw || !vh) return;
    const size = Math.min(vw, vh);
    const sx = (vw - size) / 2;
    const sy = (vh - size) / 2;
    ctx.drawImage(video, sx, sy, size, size, 0, 0, 512, 512);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        latestFrameRef.current = blob;
        setFrameCount((c) => c + 1);
        // เก็บ url ไว้ debug แบบไม่ leak
        if (latestFrameUrlRef.current) URL.revokeObjectURL(latestFrameUrlRef.current);
        latestFrameUrlRef.current = URL.createObjectURL(blob);
      },
      'image/jpeg',
      0.72
    );
  }, []);

  /**
   * เริ่มอัดเสียงจากสตรีมเสียงล้วน
   * แยก try/catch ของตัวเอง — อัดเสียงพังไม่ควรทำให้กล้องพังตาม
   */
  const startRecorder = useCallback((audioTracks) => {
    if (audioTracks.length === 0) return 'ไม่พบไมโครโฟน — ระบบจะส่งเฉพาะภาพ';
    if (typeof MediaRecorder === 'undefined') return 'เบราว์เซอร์นี้ไม่รองรับการอัดเสียง — ระบบจะส่งเฉพาะภาพ';

    // สตรีมเสียงล้วน: MediaRecorder จะพังทันทีถ้ามี video track ปนมากับ mimeType เสียง
    const audioStream = new MediaStream(audioTracks);
    const mime = pickAudioMime();

    /** ลองสร้าง+เริ่มด้วย mimeType ที่ระบุ คืน recorder ถ้าสำเร็จ */
    const attempt = (mimeType) => {
      const rec = new MediaRecorder(audioStream, mimeType ? { mimeType } : undefined);
      rec.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          latestAudioRef.current = e.data;
          audioChunksRef.current.push(e.data);
          if (audioChunksRef.current.length > 8) audioChunksRef.current.shift();
          setAudioCount((c) => c + 1);
        }
      };
      rec.onerror = (e) => {
        setWarning(`อัดเสียงหยุดกลางคัน (${e?.error?.name || 'error'}) — ระบบยังส่งภาพต่อ`);
      };
      rec.start(1000); // 1s per chunk
      return rec;
    };

    audioChunksRef.current = [];
    try {
      recorderRef.current = attempt(mime);
      return '';
    } catch (first) {
      // เผื่อ mimeType ที่เลือกใช้ไม่ได้จริงบนเครื่องนี้ — ลองใหม่แบบให้เบราว์เซอร์เลือกเอง
      try {
        recorderRef.current = attempt('');
        return '';
      } catch (second) {
        recorderRef.current = null;
        return `อัดเสียงไม่ได้บนเบราว์เซอร์นี้ (${second?.name || first?.name || 'error'}) — ระบบจะส่งเฉพาะภาพ`;
      }
    }
  }, []);

  const start = useCallback(async () => {
    if (status === 'requesting' || status === 'live') return;
    setStatus('requesting');
    setError('');
    setWarning('');

    /** ขอสิทธิ์แบบละเอียดก่อน ถ้าอุปกรณ์ไม่รับ constraint ค่อยถอยไปแบบพื้นฐาน */
    const requestStream = async () => {
      try {
        return await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 512 },
            height: { ideal: 512 },
            facingMode: 'user',
            frameRate: { ideal: 15 },
          },
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
      } catch (err) {
        if (err?.name !== 'OverconstrainedError' && err?.name !== 'NotFoundError') throw err;
        return navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      }
    };

    try {
      const nextStream = await requestStream();
      streamRef.current = nextStream;

      const vTracks = nextStream.getVideoTracks();
      const aTracks = nextStream.getAudioTracks();
      setHasVideo(vTracks.length > 0);
      setHasAudio(aTracks.length > 0);

      const video = videoRef.current;
      if (video) {
        video.srcObject = nextStream;
        await video.play().catch(() => {});
      }

      // เริ่มจับเฟรม 2fps
      clearInterval(frameTimerRef.current);
      frameTimerRef.current = setInterval(captureFrame, intervalMs);

      const recorderWarning = startRecorder(aTracks);
      if (recorderWarning) setWarning(recorderWarning);

      setStream(nextStream); // ปลุก VAD ให้เกาะสตรีมนี้
      setStatus('live');
    } catch (err) {
      const name = err?.name || '';
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setStream(null);
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
        setStatus('denied');
        setError('ยังไม่ได้อนุญาตให้ใช้กล้องและไมค์ กด "ลองใหม่" แล้วเลือก Allow');
      } else if (name === 'NotFoundError' || name === 'OverconstrainedError') {
        setStatus('error');
        setError('ไม่พบกล้องหรือไมโครโฟนบนอุปกรณ์นี้');
      } else if (name === 'NotReadableError' || name === 'AbortError') {
        setStatus('error');
        setError('กล้องกำลังถูกแอปอื่นใช้อยู่ ปิดแอปนั้นแล้วลองใหม่');
      } else {
        setStatus('error');
        setError(err?.message || 'เปิดกล้องไม่สำเร็จ');
      }
    }
  }, [captureFrame, intervalMs, startRecorder, status]);

  useEffect(() => () => stop(), [stop]);

  return {
    videoRef,
    canvasRef,
    streamRef,
    stream,
    status,
    error,
    warning,
    hasVideo,
    hasAudio,
    frameCount,
    audioCount,
    latestFrameRef,
    latestAudioRef,
    latestFrameUrlRef,
    start,
    stop,
    captureFrame,
  };
}
