import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../features/auth/AuthProvider.jsx';
import {
  sendCanvasTurn,
  requestCanvasHint,
  resolveRemedial,
  submitAssignment,
  logPasteTelemetry,
} from '../lib/potApi.js';
import {
  IconChevron,
  IconAlert,
  IconMic,
  IconSend,
  IconBot,
  IconCheck,
  IconSpark,
  IconShield,
} from './PotIcons.jsx';
import './Workspace.css';

const STATUS_TEXT = {
  graded: 'ตรวจแล้ว',
  approved: 'อนุมัติแล้ว',
  active: 'กำลังทำ',
  open: 'เปิดให้ทำ',
  review: 'รอตรวจ',
  submitted: 'ส่งแล้ว',
  closed: 'ปิดรับ',
  returned: 'คืนงานแล้ว',
  returned_for_revision: 'ต้องแก้ไข',
  todo: 'ยังไม่เริ่ม',
};

const STATUS_TONE = {
  graded: 'ok',
  approved: 'ok',
  returned: 'ok',
  active: 'brand',
  open: 'brand',
  review: 'warn',
  submitted: 'warn',
  returned_for_revision: 'warn',
  closed: 'idle',
  todo: 'idle',
};

function formatDue(brief) {
  if (brief?.due) return brief.due;
  if (!brief?.deadline) return null;
  const d = new Date(brief.deadline);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });
}

function formatPasteTime(val) {
  if (!val) return '';
  if (/^\d{2}:\d{2}$/.test(String(val))) return val;
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
}

function getInitials(user) {
  if (user?.initials) return user.initials;
  const parts = String(user?.name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return 'ST';
  return parts
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function Picker({ brief, assignments, onSelect }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const esc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  return (
    <div className="ws-pick" ref={wrapRef}>
      <button
        type="button"
        className="ws-pick-btn"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label="เปลี่ยนการบ้าน"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="ws-pick-code">{brief.code}</span>
        <span className="ws-pick-name">{brief.title}</span>
        <IconChevron size={15} className={open ? 'ws-pick-chev ws-pick-chev-open' : 'ws-pick-chev'} />
      </button>

      {open && (
        <ul className="ws-pick-menu" role="listbox" aria-label="การบ้านทั้งหมด">
          {assignments.map((b, i) => {
            const st = b.status || b.phase || 'open';
            const on = b.id === brief.id;
            return (
              <li key={b.id} role="option" aria-selected={on}>
                <button
                  type="button"
                  className={on ? 'ws-pick-item ws-pick-item-on' : 'ws-pick-item'}
                  style={{ '--d': `${i * 40}ms` }}
                  onClick={() => {
                    setOpen(false);
                    if (!on) onSelect(b.id);
                  }}
                >
                  <span className="ws-pick-item-code">{b.code}</span>
                  <span className="ws-pick-item-text">
                    <span className="ws-pick-item-name">{b.title}</span>
                    <span className="ws-pick-item-goal">{b.goal}</span>
                  </span>
                  <span className="ws-pick-item-state" data-tone={STATUS_TONE[st] || 'idle'}>
                    {STATUS_TEXT[st] || st}
                  </span>
                  {on && <IconCheck size={14} className="ws-pick-item-mark" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Card({ brief, assignments, onSelect }) {
  const [open, setOpen] = useState(true);
  const due = formatDue(brief);
  const steps = Array.isArray(brief.steps) ? brief.steps : [];
  const constraints = Array.isArray(brief.constraints) ? brief.constraints : [];
  const rubric = Array.isArray(brief.rubric)
    ? brief.rubric
    : Array.isArray(brief.rubricCriteria)
      ? brief.rubricCriteria
      : [];

  return (
    <section className="ws-card pot-enter" style={{ '--d': '260ms' }}>
      <div className="ws-card-head">
        <Picker brief={brief} assignments={assignments} onSelect={onSelect} />
        <div className="pot-spacer" />
        {due && <span className="ws-card-due">ส่ง {due}</span>}
        <button
          type="button"
          className="ws-card-toggle"
          aria-expanded={open}
          aria-label={open ? 'ย่อรายละเอียดการบ้าน' : 'ขยายรายละเอียดการบ้าน'}
          onClick={() => setOpen((v) => !v)}
        >
          <IconChevron size={17} className={open ? 'ws-card-chev ws-card-chev-open' : 'ws-card-chev'} />
        </button>
      </div>

      <div className="ws-card-shell" data-open={open}>
        <div className="ws-card-body">
          <p className="ws-goal">
            <span className="ws-goal-tag">เป้าหมาย</span>
            {brief.goal}
          </p>

          {brief.statement && (
            <div className="ws-block">
              <h4 className="ws-block-title">โจทย์</h4>
              <p className="ws-statement">{brief.statement}</p>
            </div>
          )}

          {(steps.length > 0 || constraints.length > 0) && (
            <div className="ws-split">
              {steps.length > 0 && (
                <div className="ws-block">
                  <h4 className="ws-block-title">ทำ {steps.length} ขั้นนี้</h4>
                  <ol className="ws-steps">
                    {steps.map((s, i) => (
                      <li key={`${i}-${s}`} style={{ '--d': `${480 + i * 90}ms` }}>
                        <span className="ws-step-no">{i + 1}</span>
                        {s}
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {constraints.length > 0 && (
                <div className="ws-block">
                  <h4 className="ws-block-title">ข้อกำหนด</h4>
                  <ul className="ws-constraints">
                    {constraints.map((c, i) => (
                      <li key={`${i}-${c}`}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {rubric.length > 0 && (
            <div className="ws-block">
              <h4 className="ws-block-title">เกณฑ์ให้คะแนน</h4>
              <ul className="ws-rubric">
                {rubric.map((r, i) => {
                  const weight = Number(r.weight ?? r.maxPoints ?? 0);
                  const label = r.label || r.name || `เกณฑ์ที่ ${i + 1}`;
                  return (
                    <li key={`${i}-${label}`} style={{ '--w': `${weight}%`, '--d': `${520 + i * 110}ms` }}>
                      <span className="ws-rubric-label">{label}</span>
                      <span className="ws-rubric-weight">{weight}%</span>
                      <span className="ws-rubric-bar">
                        <i />
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function Message({ msg, userInitials, delay, focused, onSelect }) {
  const mine = msg.from === 'you';
  const ref = useRef(null);

  useEffect(() => {
    if (focused && ref.current) ref.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [focused]);

  return (
    <li
      ref={ref}
      className={mine ? 'ws-msg ws-msg-you' : 'ws-msg'}
      style={{ '--d': `${delay}ms` }}
      data-focus={focused || undefined}
      role="button"
      tabIndex={0}
      aria-pressed={!!focused}
      title="ดูจุดนี้บนกราฟความคิด"
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
    >
      <span className="ws-msg-face" aria-hidden="true">
        {mine ? userInitials : <IconBot size={17} />}
      </span>
      <div className="ws-msg-body">
        <div className="ws-msg-meta">
          <span className="ws-msg-who">{mine ? 'You' : 'AI Socratic Tutor'}</span>
          {msg.revision && <span className="ws-msg-tag">Revision</span>}
          {msg.isHint && <span className="ws-msg-tag">Hint</span>}
          {!mine && msg.isLiveAI && <span className="ws-msg-tag ws-msg-tag--gemini">Gemini</span>}
          <span className="ws-msg-time">{msg.time || '—'}</span>
        </div>
        <p className="ws-msg-text">{msg.text}</p>
      </div>
    </li>
  );
}

export default function Workspace({
  brief,
  assignments = [],
  session,
  submission,
  remedials = [],
  pasteCount = 0,
  lastPasteAt,
  messages = [],
  setMessages,
  focusId,
  onFocus,
  onSelectBrief,
  onSessionUpdate,
  onSubmissionUpdate,
  onRemedialResolved,
  onPasteLogged,
  onSaveState,
  onToast,
}) {
  const { user } = useAuth();
  const userInitials = getInitials(user);

  const [draft, setDraft] = useState('');
  const [typing, setTyping] = useState(false);
  const [hintLoading, setHintLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resolvingId, setResolvingId] = useState(null);
  const [alertDismissed, setAlertDismissed] = useState(false);
  const [alertDetailsOpen, setAlertDetailsOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [latestHint, setLatestHint] = useState(null);
  const [verifyModal, setVerifyModal] = useState(null);

  const feedRef = useRef(null);
  const inputRef = useRef(null);
  const mounted = useRef(false);

  useEffect(() => {
    setAlertDismissed(false);
    setAlertDetailsOpen(false);
    setLatestHint(null);
  }, [brief?.id]);

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    const el = feedRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages.length, typing]);

  const send = async (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) {
      inputRef.current?.focus();
      return;
    }
    if (typing || !brief?.id) return;

    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const tempId = `temp-${Date.now()}`;
    const optimistic = { id: tempId, from: 'you', time, text };
    const previousMessages = messages;

    setMessages((m) => [...m, optimistic]);
    onFocus(tempId);
    setDraft('');
    setTyping(true);
    onSaveState?.('saving');

    try {
      const res = await sendCanvasTurn(brief.id, { text });
      setTyping(false);
      onSaveState?.('saved');

      if (res?.session) {
        let nextSession = res.session;
        if (res?.isLiveAI && Array.isArray(nextSession.messages) && nextSession.messages.length > 0) {
          const msgs = [...nextSession.messages];
          const lastIdx = msgs.length - 1;
          if (msgs[lastIdx]?.from === 'tutor') {
            msgs[lastIdx] = { ...msgs[lastIdx], isLiveAI: true };
            nextSession = { ...nextSession, messages: msgs };
          }
        }
        onSessionUpdate?.(nextSession);
        const updatedMsgs = Array.isArray(nextSession.messages) ? nextSession.messages : [];
        const lastMsg = updatedMsgs[updatedMsgs.length - 1];
        if (lastMsg?.id) onFocus(lastMsg.id);
      } else {
        const tutorMsg = res?.tutorMessage
          ? { ...res.tutorMessage, isLiveAI: Boolean(res?.isLiveAI ?? res.tutorMessage.isLiveAI) }
          : null;
        const nextList = [
          ...previousMessages,
          res?.userMessage || optimistic,
          ...(tutorMsg ? [tutorMsg] : []),
        ];
        setMessages(nextList);
        const last = nextList[nextList.length - 1];
        if (last?.id) onFocus(last.id);
      }
    } catch (err) {
      setTyping(false);
      onSaveState?.('error');
      setMessages(previousMessages);
      setDraft(text);
      onToast?.(err?.message || 'ส่งคำตอบไม่สำเร็จ ลองใหม่อีกครั้ง');
    }
  };

  const handleRequestHint = async () => {
    if (hintLoading || typing || !brief?.id) return;
    setHintLoading(true);
    onSaveState?.('saving');
    try {
      const res = await requestCanvasHint(brief.id);
      onSaveState?.('saved');
      const hintText = res?.hint || 'ลองพิจารณาขั้นตอนแรกของโจทย์และข้อจำกัดที่ให้มา';
      const level = res?.level ?? (session?.hintsUsed ?? 0) + 1;
      const depthPenalty = res?.depthPenalty ?? 0;

      setLatestHint({ hint: hintText, level, depthPenalty });

      if (res?.session) {
        onSessionUpdate?.(res.session);
      } else {
        const now = new Date();
        const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        const hintMsg = {
          id: `hint-${Date.now()}`,
          from: 'tutor',
          time,
          isHint: true,
          text: `[Hint ระดับ ${level}] ${hintText}`,
        };
        setMessages((m) => [...m, hintMsg]);
      }
      onToast?.(`แสดงคำใบ้ระดับ ${level}${depthPenalty ? ` (-${depthPenalty} depth)` : ''}`);
    } catch (err) {
      onSaveState?.('error');
      onToast?.(err?.message || 'ขอคำใบ้ไม่สำเร็จ');
    } finally {
      setHintLoading(false);
    }
  };

  const handleSubmitPot = async () => {
    if (submitting || typing || !brief?.id) return;
    setSubmitting(true);
    onSaveState?.('saving');
    try {
      const res = await submitAssignment({ assignmentId: brief.id });
      onSaveState?.('saved');
      const sub = res?.submission || res;
      if (sub) {
        onSubmissionUpdate?.(sub);
        const hashShort = sub.potHash ? sub.potHash.slice(0, 12) : '';
        onToast?.(`ส่งงานสำเร็จ · คะแนนเบื้องต้น ${sub.score ?? '—'}${hashShort ? ` (${hashShort}…)` : ''}`);
      } else {
        onToast?.('ส่งงาน Proof-of-Thought สำเร็จ');
      }
      window.dispatchEvent(new Event('pot:refresh-topbar'));
    } catch (err) {
      onSaveState?.('error');
      onToast?.(err?.message || 'ส่งงานไม่สำเร็จ');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePaste = async (e) => {
    if (!brief?.id) return;
    const pasted = e.clipboardData?.getData('text') || '';
    const charCount = pasted.length;
    const lines = pasted ? pasted.split(/\r?\n/).length : 0;
    const snippet = pasted.slice(0, 140);

    setAlertDismissed(false);
    onPasteLogged?.();
    try {
      await logPasteTelemetry({
        assignmentId: brief.id,
        charCount,
        lines,
        snippet,
      });
    } catch {
      /* telemetry logging shouldn't block typing */
    }
  };

  const handleResolveRemedial = async (id) => {
    if (resolvingId) return;
    setResolvingId(id);
    try {
      await resolveRemedial(id);
      onRemedialResolved?.(id);
      onToast?.('บันทึกการแก้ไขภารกิจเสริมแล้ว');
    } catch (err) {
      onToast?.(err?.message || 'อัปเดตภารกิจเสริมไม่สำเร็จ');
    } finally {
      setResolvingId(null);
    }
  };

  const potHash = submission?.potHash || submission?.pot_hash || '';
  const apiBase = import.meta.env.VITE_API_URL || '/api';
  const verifyPath = potHash ? `${apiBase}/verify/${encodeURIComponent(potHash)}` : '';

  const copyVerifyLink = async () => {
    if (!verifyPath) return;
    const fullUrl = verifyPath.startsWith('http')
      ? verifyPath
      : `${window.location.origin}${verifyPath}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      onToast?.('คัดลอกลิงก์ตรวจสอบ PoT แล้ว');
    } catch {
      onToast?.(`Verify URL: ${verifyPath}`);
    }
  };

  const openVerifyInspect = async () => {
    if (!verifyPath) return;
    setVerifyModal({ loading: true });
    try {
      const resp = await fetch(verifyPath);
      const data = await resp.json().catch(() => null);
      if (!resp.ok) {
        setVerifyModal({ error: data?.error?.message || 'ตรวจสอบลายเซ็นไม่สำเร็จ' });
      } else {
        setVerifyModal({ data });
      }
    } catch {
      setVerifyModal({ error: 'เชื่อมต่อจุดตรวจสอบไม่สำเร็จ' });
    }
  };

  const pendingRemedials = remedials.filter((r) => r.status !== 'resolved');
  const showAlert = pasteCount > 0 && !alertDismissed;

  return (
    <>
      <div className="ws-scroll" ref={feedRef}>
        <Card brief={brief} assignments={assignments} onSelect={onSelectBrief} />

        <div className="ws-feed-head">
          <h3 className="ws-feed-title">Dialogue Feed</h3>
          <span className="ws-feed-tip">แตะข้อความเพื่อดูบนกราฟ</span>
          <div className="pot-spacer" />
          <span className="ws-integrity">
            <IconShield size={13} />
            {pasteCount > 0 ? `Integrity Alert (${pasteCount} paste)` : 'Integrity Verified'}
          </span>
        </div>

        {pendingRemedials.length > 0 && (
          <div className="ws-remedial-list">
            {pendingRemedials.map((r) => (
              <div key={r.id} className="ws-remedial" role="status">
                <IconSpark size={15} style={{ flex: 'none', marginTop: 2 }} />
                <div className="ws-remedial__body">
                  <strong>
                    {r.kind === 'defense'
                      ? 'Oral Defense / คำถามตรวจสอบจากผู้สอน'
                      : r.kind === 'targeted_push'
                        ? 'คำแนะนำตรงจุดจากอาจารย์'
                        : 'ภารกิจทบทวน (Remedial Quest)'}
                  </strong>
                  <span>{r.prompt}</span>
                  {r.weakTopic && <span className="ws-remedial__meta">หัวข้อ: {r.weakTopic}</span>}
                </div>
                <button
                  type="button"
                  className="ws-remedial__btn"
                  disabled={resolvingId === r.id}
                  onClick={() => handleResolveRemedial(r.id)}
                >
                  {resolvingId === r.id ? 'กำลังบันทึก…' : 'รับทราบ / ทำแล้ว'}
                </button>
              </div>
            ))}
          </div>
        )}

        {showAlert && (
          <div className="ws-alert" role="status">
            <span className="ws-alert-scan" aria-hidden="true" />
            <IconAlert size={15} />
            <p>
              <strong>Paste detected ({pasteCount}).</strong>{' '}
              {alertDetailsOpen
                ? `บันทึก Telemetry การวางข้อความล่าสุด${lastPasteAt ? ` เมื่อ ${formatPasteTime(lastPasteAt)}` : ''} — ระบบแนะนำให้พิมพ์คำอธิบายด้วยตัวเองเพื่อความสมบูรณ์ของ Proof-of-Thought`
                : 'ระบบบันทึกเหตุการณ์การวางข้อความจากคลิปบอร์ดแล้ว'}
            </p>
            <button
              type="button"
              className="ws-alert-link"
              onClick={() => setAlertDetailsOpen((v) => !v)}
            >
              {alertDetailsOpen ? 'Hide details' : 'View details'}
            </button>
            <button
              type="button"
              className="ws-alert-close"
              aria-label="Dismiss integrity notice"
              onClick={() => setAlertDismissed(true)}
            >
              ×
            </button>
          </div>
        )}

        {latestHint && (
          <div className="ws-hint-box" role="status">
            <span className="ws-hint-box__badge">
              Hint #{latestHint.level}
              {latestHint.depthPenalty ? ` (-${latestHint.depthPenalty})` : ''}
            </span>
            <span>{latestHint.hint}</span>
          </div>
        )}

        <ul className="ws-feed">
          {messages.map((m, i) => (
            <Message
              key={m.id || i}
              msg={m}
              userInitials={userInitials}
              delay={i < 4 ? 120 + i * 60 : 0}
              focused={focusId === m.id}
              onSelect={() => onFocus(m.id)}
            />
          ))}
          {typing && (
            <li className="ws-msg ws-typing">
              <span className="ws-msg-face" aria-hidden="true">
                <IconBot size={17} />
              </span>
              <div className="ws-msg-body">
                <div className="ws-msg-meta">
                  <span className="ws-msg-who">AI Socratic Tutor</span>
                </div>
                <span className="ws-dots" aria-label="Tutor is thinking">
                  <i /><i /><i />
                </span>
              </div>
            </li>
          )}
        </ul>
      </div>

      {submission && (
        <div className="ws-sub-bar" data-status={submission.status}>
          <span className="ws-sub-badge">
            <IconCheck size={14} />
            {STATUS_TEXT[submission.status] || 'ส่งงานแล้ว'}
            {submission.score != null && ` · คะแนน ${submission.score}/100`}
          </span>
          {potHash && <span className="ws-sub-hash">PoT: {potHash.slice(0, 14)}…</span>}
          <div className="ws-sub-actions">
            {potHash && (
              <>
                <button type="button" className="ws-sub-btn" onClick={copyVerifyLink}>
                  Copy Verify Link
                </button>
                <button type="button" className="ws-sub-btn" onClick={openVerifyInspect}>
                  ตรวจสอบใบรับรอง
                </button>
              </>
            )}
          </div>
        </div>
      )}

      <div className="ws-composer-wrap">
        <div className="ws-composer-tools">
          <button
            type="button"
            className="ws-tool-btn"
            onClick={handleRequestHint}
            disabled={hintLoading || typing}
          >
            <IconSpark size={13} />
            <span>{hintLoading ? 'กำลังขอคำใบ้…' : 'ขอคำใบ้ (Hint)'}</span>
          </button>
          <span style={{ fontSize: 11, color: 'var(--ink-3)' }}>
            Depth {session?.depth ?? 50}% · ใช้คำใบ้แล้ว {session?.hintsUsed ?? 0}/3
          </span>
          <button
            type="button"
            className="ws-tool-btn ws-tool-btn--submit"
            onClick={handleSubmitPot}
            disabled={submitting || typing}
          >
            <IconCheck size={13} />
            <span>{submitting ? 'กำลังส่งงาน…' : submission ? 'อัปเดตส่งงาน (Submit PoT)' : 'ส่งงาน (Submit PoT)'}</span>
          </button>
        </div>

        <form className="ws-composer" onSubmit={send}>
          <div className={recording ? 'ws-input ws-input-rec' : 'ws-input'}>
            <input
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onPaste={handlePaste}
              placeholder="พิมพ์แนวคิดหรือสมมติฐานของคุณ…"
              aria-label="Your hypothesis"
              disabled={typing}
            />
            <button
              type="button"
              className={recording ? 'ws-mic ws-mic-on' : 'ws-mic'}
              aria-pressed={recording}
              aria-label={recording ? 'Stop dictation' : 'Dictate your hypothesis'}
              onClick={() => setRecording((v) => !v)}
            >
              <IconMic size={17} />
              <i className="ws-mic-ring" />
              <i className="ws-mic-ring" />
            </button>
          </div>
          <button
            type="submit"
            className="ws-send"
            disabled={typing}
            aria-disabled={!draft.trim()}
          >
            <IconSend size={16} />
            <span>Send Hypothesis</span>
          </button>
        </form>
      </div>

      {verifyModal && (
        <div className="ws-verify-backdrop" role="dialog" aria-modal="true" onClick={() => setVerifyModal(null)}>
          <div className="ws-verify-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ws-verify-head">
              <h3>การยืนยัน Proof-of-Thought</h3>
              <button type="button" className="pot-ghost-btn" onClick={() => setVerifyModal(null)}>
                ปิด
              </button>
            </div>
            {verifyModal.loading ? (
              <p style={{ fontSize: 13, color: 'var(--ink-2)' }}>กำลังตรวจสอบลายเซ็น HMAC-SHA256…</p>
            ) : verifyModal.error ? (
              <p style={{ fontSize: 13, color: 'var(--dead)' }}>{verifyModal.error}</p>
            ) : (
              <div className="ws-verify-grid">
                <span>สถานะลายเซ็น</span>
                <strong>{verifyModal.data?.verified ? 'Verified (HMAC-SHA256 ถูกต้อง)' : 'Unverified'}</strong>
                <span>PoT Hash</span>
                <strong>
                  {verifyModal.data?.certificate?.potHash ||
                    verifyModal.data?.potHash ||
                    potHash}
                </strong>
                <span>คะแนน</span>
                <strong>
                  {verifyModal.data?.certificate?.score ??
                    verifyModal.data?.score ??
                    submission?.score ??
                    '—'}
                </strong>
                <span>นักศึกษา</span>
                <strong>
                  {verifyModal.data?.certificate?.studentName ||
                    verifyModal.data?.studentName ||
                    user?.name}
                </strong>
                <span>การบ้าน</span>
                <strong>
                  {verifyModal.data?.certificate?.assignmentTitle ||
                    verifyModal.data?.assignmentTitle ||
                    brief.title}
                </strong>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
