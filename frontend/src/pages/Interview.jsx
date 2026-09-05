import React, { useCallback, useEffect, useMemo, useState } from 'react';
import useMediaCapture from '../hooks/useMediaCapture.js';
import useVad from '../hooks/useVad.js';
import useQuestionFlow from '../hooks/useQuestionFlow.js';
import CameraStage from '../components/CameraStage.jsx';
import InterviewerOrb from '../components/InterviewerOrb.jsx';
import Subtitles from '../components/Subtitles.jsx';
import Icon from '../components/dashboard/Icon.jsx';
import { MOCK_QUESTIONS } from '../data/mockInterview.js';
import { buildPayload, sendInterviewPayload } from '../utils/payloadBuilder.js';
import './Interview.css';

const MODEL_OPTIONS = [
  { id: 'muse-spark-1.2', label: 'Muse Spark 1.2', tag: 'เร็วที่สุด' },
  { id: 'muse-spark-1.3', label: 'Muse Spark 1.3', tag: 'สมดุล' },
  { id: 'ling-3-flash', label: 'Ling 3.0 Flash', tag: 'ประหยัด' },
  { id: 'nemotron-3.5', label: 'Nemotron 3.5 Lightning', tag: 'ละเอียด' },
];

/** ความเร็วที่ซับไตเติลไล่ทีละคำ — ยังไม่มีเสียงอ่าน จึงประมาณจากจำนวนคำ */
const SUB_STEP_MS = 235;
const SUB_TAIL_MS = 900;

/** แท่งคลื่นเสียงตอนผู้ใช้พูด — น้ำหนักคงที่ ให้คลื่นขยับตามเสียงจริงอย่างเดียว */
const BARS = Array.from({ length: 18 }, (_, i) => {
  const d = Math.abs(i - 8.5) / 8.5;
  return 0.35 + (1 - d ** 1.6) * 0.65;
});

/**
 * แท็บที่ถูกซ่อนอยู่จะหยุด requestAnimationFrame ทำให้ VAD ไม่ได้ยินอะไรเลย
 * ถ้าปล่อยให้นาฬิกาเดินต่อ คำถามจะไหลไปจนหมดชุดตอนผู้ใช้สลับไปแท็บอื่น
 */
function useDocumentVisible() {
  const [visible, setVisible] = useState(() => document.visibilityState === 'visible');
  useEffect(() => {
    const onChange = () => setVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);
  return visible;
}

export default function Interview({ onBack, arena = null, mode = 'normal' }) {
  const [ready, setReady] = useState(false);
  const [modelId, setModelId] = useState(MODEL_OPTIONS[1].id);
  const [logs, setLogs] = useState([]);
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const [sending, setSending] = useState(false);
  const [replay, setReplay] = useState(0);
  const [panelOpen, setPanelOpen] = useState(false);

  const visible = useDocumentVisible();
  const media = useMediaCapture({ fps: 2 });
  const { isSpeaking, volume, getLastSpeechAt } = useVad(media.stream, { threshold: 0.022 });
  const isLive = media.status === 'live';

  const pushLog = useCallback((line) => {
    setLogs((prev) => [{ at: new Date().toLocaleTimeString('th-TH'), line }, ...prev].slice(0, 40));
  }, []);

  const sendSnapshot = useCallback(
    async (questionId, nextModelId, note) => {
      const frame = media.latestFrameRef.current;
      const audio = media.latestAudioRef.current;
      if (!frame && !audio) {
        pushLog('ยังไม่มีภาพหรือเสียงให้ส่ง — เปิดกล้องก่อน');
        return;
      }
      const payload = buildPayload({
        modelId: nextModelId,
        questionId,
        frameBlob: frame,
        audioBlob: audio,
        ts: Date.now(),
      });
      setSending(true);
      try {
        const res = await sendInterviewPayload(payload);
        const frameKb = frame ? `${(frame.size / 1024).toFixed(0)} KB` : 'ไม่มีภาพ';
        const audioKb = audio ? `${(audio.size / 1024).toFixed(0)} KB` : 'ไม่มีเสียง';
        pushLog(`${note} · ${payload.modelId} · ภาพ ${frameKb} · เสียง ${audioKb} · ${res.nextHint || 'สำเร็จ'}`);
      } catch (e) {
        pushLog(`ส่งไม่สำเร็จ — ${e.message}`);
      } finally {
        setSending(false);
      }
    },
    [media, pushLog]
  );

  const onAdvance = useCallback(
    async (nextQ, reason) => {
      const why =
        reason === 'silence-3s' ? 'ตอบจบแล้ว' : reason === 'silence-10s' ? 'หมดเวลาคิด' : 'ข้ามเอง';
      if (!nextQ) {
        pushLog(`จบการสัมภาษณ์ — ${why}`);
        return;
      }
      pushLog(`ไปข้อ ${nextQ.id} — ${why}`);
      await sendSnapshot(nextQ.id, modelId, 'ส่งคำตอบแล้ว');
    },
    [modelId, pushLog, sendSnapshot]
  );

  const flow = useQuestionFlow(MOCK_QUESTIONS, {
    isSpeaking,
    getLastSpeechAt,
    onAdvance,
    enabled: isLive && visible,
    paused: aiSpeaking || sending,
  });

  const currentId = flow.current?.id ?? null;
  const currentText = flow.current?.text ?? '';

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 40);
    return () => clearTimeout(t);
  }, []);

  // ผู้สัมภาษณ์ "พูด" คำถามออกมาเป็นซับ แล้วค่อยส่งไม้ให้ผู้ใช้ตอบ
  // ระหว่างนี้ flow ถูก paused ไว้ นาฬิกานับถอยหลังจึงยังไม่เริ่ม
  useEffect(() => {
    // หมดคำถามแล้ว (currentId เป็น null) ต้องปิดสถานะพูด ไม่งั้น orb ค้างเป็นสีกำลังถามบนหน้าจบ
    if (!isLive || !currentId) {
      setAiSpeaking(false);
      return undefined;
    }
    setAiSpeaking(true);
    const words = currentText.split(' ').filter(Boolean).length;
    const t = setTimeout(() => setAiSpeaking(false), SUB_TAIL_MS + words * SUB_STEP_MS);
    return () => clearTimeout(t);
  }, [isLive, currentId, currentText, replay]);

  useEffect(() => {
    if (isLive) pushLog('เปิดกล้องแล้ว — เริ่มสัมภาษณ์');
  }, [isLive, pushLog]);

  function handlePickModel(id) {
    if (id === modelId) return;
    setModelId(id);
    pushLog(`เปลี่ยนโมเดลเป็น ${id}`);
    if (flow.current && isLive) sendSnapshot(flow.current.id, id, 'ส่งซ้ำหลังเปลี่ยนโมเดล');
  }

  const aiState = !isLive
    ? 'offline'
    : sending
      ? 'thinking'
      : aiSpeaking
        ? 'speaking'
        : isSpeaking
          ? 'listening'
          : 'idle';

  const statusLabel = flow.isDone
    ? 'สัมภาษณ์ครบทุกข้อแล้ว'
    : !isLive
      ? media.status === 'requesting'
        ? 'กำลังเปิดกล้อง'
        : 'รอเริ่มสัมภาษณ์'
      : !visible
        ? 'หยุดไว้ชั่วคราว'
        : sending
          ? 'กำลังประมวลผลคำตอบ'
          : aiSpeaking
            ? 'ผู้สัมภาษณ์กำลังถาม'
            : isSpeaking
              ? 'กำลังฟังคุณอยู่'
              : 'ถึงตาคุณตอบแล้ว';

  const total = MOCK_QUESTIONS.length;
  const answered = Math.min(flow.idx, total);
  const seconds = flow.remainingMs == null ? null : Math.ceil(flow.remainingMs / 1000);

  const countdown = useMemo(() => {
    const active =
      isLive && visible && !flow.isDone && !aiSpeaking && !sending && !isSpeaking && seconds != null;
    return { active, seconds, progress: active ? flow.countdownProgress : 0 };
  }, [isLive, visible, flow.isDone, flow.countdownProgress, aiSpeaking, sending, isSpeaking, seconds]);

  const gateMessage =
    media.status === 'denied' || media.status === 'error'
      ? media.error
      : media.status === 'requesting'
        ? 'เลือก Allow ในกล่องที่เบราว์เซอร์ถาม เพื่อให้ระบบเห็นและได้ยินคุณ'
        : 'ระบบจะใช้กล้องหน้าและไมค์เพื่อวิเคราะห์คำตอบของคุณ ใช้ได้บน https หรือ localhost';

  return (
    <div className={`live live--${aiState}${ready ? ' is-ready' : ''}`}>
      <CameraStage
        videoRef={media.videoRef}
        canvasRef={media.canvasRef}
        status={media.status}
        aiState={aiState}
      />

      <div className="live__ui">
        <header className="live__top">
          <button type="button" className="pill pill--icon" onClick={onBack} aria-label="ออกจากห้องสัมภาษณ์">
            <Icon name="back" />
          </button>

          <div className="live__meta">
            <span className="live__title">{arena?.title ?? 'สัมภาษณ์จำลอง'}</span>
            <span className="live__dots" aria-label={`ข้อ ${Math.min(flow.idx + 1, total)} จาก ${total}`}>
              {MOCK_QUESTIONS.map((q, i) => (
                <i key={q.id} className={i < answered ? 'is-done' : i === answered ? 'is-now' : ''} />
              ))}
            </span>
          </div>

          <button
            type="button"
            className={`pill pill--icon${panelOpen ? ' is-on' : ''}`}
            onClick={() => setPanelOpen((v) => !v)}
            aria-label="ตัวเลือกขั้นสูง"
            aria-expanded={panelOpen}
          >
            <Icon name="craft" />
          </button>
        </header>

        <div className="live__stage">
          <InterviewerOrb state={aiState} volume={volume} countdown={countdown} />
          <p className="live__status" key={statusLabel}>
            {statusLabel}
          </p>
        </div>

        <div className="live__foot">
          {flow.isDone ? (
            <div className="gate">
              <p className="gate__msg">ขอบคุณที่ตั้งใจตอบจนจบ ระบบส่งภาพและเสียงของทุกคำตอบให้ผู้ตรวจแล้ว</p>
            </div>
          ) : isLive ? (
            <>
              <Subtitles
                key={`${currentId}-${replay}`}
                text={currentText}
                hint={flow.current?.hint}
                speaking={aiSpeaking}
                stepMs={SUB_STEP_MS}
              />
              <div className={`hear${isSpeaking ? ' is-on' : ''}`} aria-hidden="true">
                {BARS.map((w, i) => (
                  <i key={i} style={{ '--i': i, '--h': `${Math.max(3, Math.round(3 + volume * 26 * w))}px` }} />
                ))}
              </div>
            </>
          ) : (
            <div className="gate">
              <p className={`gate__msg${media.status === 'denied' || media.status === 'error' ? ' is-bad' : ''}`}>
                {gateMessage}
              </p>
            </div>
          )}

          {media.warning && isLive && (
            <p className="live__warn" role="status">
              <Icon name="info" /> {media.warning}
            </p>
          )}

          <div className="live__ctrl">
            {flow.isDone ? (
              <>
                <button type="button" className="btn btn--ghost" onClick={() => window.location.reload()}>
                  เริ่มรอบใหม่
                </button>
                <button type="button" className="btn btn--go" onClick={onBack}>
                  กลับไปหน้าหลัก
                </button>
              </>
            ) : !isLive ? (
              <button
                type="button"
                className="btn btn--go btn--wide"
                onClick={media.start}
                disabled={media.status === 'requesting'}
              >
                {media.status === 'denied' || media.status === 'error' ? 'ลองใหม่' : 'เริ่มสัมภาษณ์'}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => setReplay((r) => r + 1)}
                  disabled={aiSpeaking}
                >
                  ถามซ้ำ
                </button>
                <button type="button" className="btn btn--go" onClick={() => flow.advance('manual')}>
                  ตอบเสร็จแล้ว
                  <Icon name="chevron" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* แผงขั้นสูง — ซ่อนไว้ ไม่ให้บังหน้าจอสัมภาษณ์ */}
      {panelOpen && (
        <div className="panel-wrap" onClick={() => setPanelOpen(false)}>
          <div className="panel" role="dialog" aria-label="ตัวเลือกขั้นสูง" onClick={(e) => e.stopPropagation()}>
            <span className="panel__grip" aria-hidden="true" />

            <h2 className="panel__h">โมเดลที่ใช้วิเคราะห์</h2>
            <p className="panel__p">เปลี่ยนแล้วระบบจะส่งภาพและเสียงล่าสุดซ้ำให้โมเดลใหม่ทันที</p>
            <div className="panel__models">
              {MODEL_OPTIONS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`mdl${modelId === m.id ? ' is-on' : ''}`}
                  onClick={() => handlePickModel(m.id)}
                  aria-pressed={modelId === m.id}
                >
                  <span className="mdl__name">{m.label}</span>
                  <span className="mdl__tag">{m.tag}</span>
                </button>
              ))}
            </div>

            <h2 className="panel__h">บันทึกการส่งข้อมูล</h2>
            <p className="panel__p">
              ภาพ 512×512 ทุกครึ่งวินาที · เสียงช่วงละ 1 วินาที · ส่งแล้ว {media.frameCount} เฟรม
            </p>
            <div className="panel__log">
              {logs.length === 0 ? (
                <p className="panel__empty">ยังไม่มีการส่ง เริ่มสัมภาษณ์แล้วรายการจะขึ้นที่นี่</p>
              ) : (
                logs.map((l, i) => (
                  <p key={`${l.at}-${i}`} className="panel__row">
                    <time>{l.at}</time>
                    {l.line}
                  </p>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
