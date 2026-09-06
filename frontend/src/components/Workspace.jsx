import React, { useEffect, useRef, useState } from 'react';
import { assignments, briefList } from '../data.js';
import { IconChevron, IconAlert, IconMic, IconSend, IconBot, IconCheck } from './PotIcons.jsx';
import './Workspace.css';

// Progress rows carry the state/due date; the brief carries the content.
const META = Object.fromEntries(assignments.map((a) => [a.id, a]));
const STATUS_TEXT = {
  graded: 'ตรวจแล้ว',
  active: 'กำลังทำ',
  review: 'รอตรวจ',
  todo: 'ยังไม่เริ่ม',
};
const STATUS_TONE = { graded: 'ok', active: 'brand', review: 'warn', todo: 'idle' };

function Picker({ brief, onSelect }) {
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
          {briefList.map((b, i) => {
            const meta = META[b.id];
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
                  {meta && (
                    <span className="ws-pick-item-state" data-tone={STATUS_TONE[meta.status]}>
                      {STATUS_TEXT[meta.status]}
                    </span>
                  )}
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

function Card({ brief, onSelect }) {
  const [open, setOpen] = useState(true);
  const meta = META[brief.id];

  return (
    <section className="ws-card pot-enter" style={{ '--d': '260ms' }}>
      <div className="ws-card-head">
        <Picker brief={brief} onSelect={onSelect} />
        <div className="pot-spacer" />
        {meta && <span className="ws-card-due">ส่ง {meta.due}</span>}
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

          <div className="ws-block">
            <h4 className="ws-block-title">โจทย์</h4>
            <p className="ws-statement">{brief.statement}</p>
          </div>

          <div className="ws-split">
            <div className="ws-block">
              <h4 className="ws-block-title">ทำ 3 ขั้นนี้</h4>
              <ol className="ws-steps">
                {brief.steps.map((s, i) => (
                  <li key={s} style={{ '--d': `${480 + i * 90}ms` }}>
                    <span className="ws-step-no">{i + 1}</span>
                    {s}
                  </li>
                ))}
              </ol>
            </div>

            <div className="ws-block">
              <h4 className="ws-block-title">ข้อกำหนด</h4>
              <ul className="ws-constraints">
                {brief.constraints.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="ws-block">
            <h4 className="ws-block-title">เกณฑ์ให้คะแนน</h4>
            <ul className="ws-rubric">
              {brief.rubric.map((r, i) => (
                <li key={r.label} style={{ '--w': `${r.weight}%`, '--d': `${520 + i * 110}ms` }}>
                  <span className="ws-rubric-label">{r.label}</span>
                  <span className="ws-rubric-weight">{r.weight}%</span>
                  <span className="ws-rubric-bar">
                    <i />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

function Message({ msg, delay, focused, onSelect }) {
  const mine = msg.from === 'you';
  const ref = useRef(null);

  // Selecting the matching node in the graph brings its message into view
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
        {mine ? 'NS' : <IconBot size={17} />}
      </span>
      <div className="ws-msg-body">
        <div className="ws-msg-meta">
          <span className="ws-msg-who">{mine ? 'You' : 'AI Socratic Tutor'}</span>
          {msg.revision && <span className="ws-msg-tag">Revision</span>}
          <span className="ws-msg-time">{msg.time}</span>
        </div>
        <p className="ws-msg-text">{msg.text}</p>
      </div>
    </li>
  );
}

export default function Workspace({ brief, messages, setMessages, focusId, onFocus, onSelectBrief, onCount }) {
  const [draft, setDraft] = useState('');
  const [typing, setTyping] = useState(false);
  const [alert, setAlert] = useState(true);
  const [recording, setRecording] = useState(false);
  const feedRef = useRef(null);
  const inputRef = useRef(null);
  const seed = useRef(0);
  const timers = useRef([]);
  const mounted = useRef(false);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    if (onCount) onCount(messages.length + 11);
  }, [messages.length, onCount]);

  // Follow the conversation once it is live, but keep the brief in view on load
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    const el = feedRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages.length, typing]);

  const send = (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) {
      inputRef.current?.focus();
      return;
    }
    if (typing) return;

    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const mine = { id: `u${Date.now()}`, from: 'you', time, text };
    setMessages((m) => [...m, mine]);
    onFocus(mine.id);
    setDraft('');
    setTyping(true);

    timers.current.push(
      setTimeout(() => {
        const reply = brief.replies[seed.current % brief.replies.length];
        seed.current += 1;
        setTyping(false);
        const back = { id: `t${Date.now()}`, from: 'tutor', time, text: reply };
        setMessages((m) => [...m, back]);
        onFocus(back.id);
      }, 1900)
    );
  };

  return (
    <>
      <div className="ws-scroll" ref={feedRef}>
        <Card brief={brief} onSelect={onSelectBrief} />

        <div className="ws-feed-head">
          <h3 className="ws-feed-title">Dialogue Feed</h3>
          <span className="ws-feed-tip">แตะข้อความเพื่อดูบนกราฟ</span>
          <div className="pot-spacer" />
          <span className="ws-integrity">
            <IconAlert size={13} />
            System Integrity Alert
            <IconChevron size={13} />
          </span>
        </div>

        {alert && (
          <div className="ws-alert" role="status">
            <span className="ws-alert-scan" aria-hidden="true" />
            <IconAlert size={15} />
            <p>
              <strong>Paste detected.</strong> Clipboard telemetry logged at 10:19.
            </p>
            <button type="button" className="ws-alert-link">
              View details
            </button>
            <button
              type="button"
              className="ws-alert-close"
              aria-label="Dismiss integrity notice"
              onClick={() => setAlert(false)}
            >
              ×
            </button>
          </div>
        )}

        <ul className="ws-feed">
          {messages.map((m, i) => (
            <Message
              key={m.id}
              msg={m}
              delay={i < brief.seed.length ? 380 + i * 90 : 0}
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

      <form className="ws-composer" onSubmit={send}>
        <div className={recording ? 'ws-input ws-input-rec' : 'ws-input'}>
          <input
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="พิมพ์แนวคิดหรือสมมติฐานของคุณ…"
            aria-label="Your hypothesis"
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
    </>
  );
}
