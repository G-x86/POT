import React, { useEffect, useRef, useState } from 'react';
import { assignment, dialogue } from '../data.js';
import { IconChevron, IconAlert, IconMic, IconSend, IconBot } from './PotIcons.jsx';
import './Workspace.css';

const TUTOR_REPLIES = [
  'ลองไล่ดูว่าถ้ามีสอง worker หยิบงานเดียวกันพร้อมกัน ระบบจะรู้ได้อย่างไรว่าใครได้งานนั้นไป?',
  'ถ้าแบ่งคิวออกเป็นหลายช่อง ต้นทุนที่เพิ่มขึ้นคืออะไร และคุ้มกับที่ได้มาไหม?',
  'สมมติว่าโหลดพุ่งขึ้น 10 เท่าในหนึ่งวินาที ส่วนไหนของระบบจะพังก่อน?',
];

function Card() {
  const [open, setOpen] = useState(true);

  return (
    <section className="ws-card pot-enter" style={{ '--d': '260ms' }}>
      <button
        type="button"
        className="ws-card-head"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="ws-card-head-title">Assignment Card</span>
        <IconChevron size={17} className={open ? 'ws-card-chev ws-card-chev-open' : 'ws-card-chev'} />
      </button>

      <div className="ws-card-shell" data-open={open}>
        <div className="ws-card-body">
          <h3 className="ws-card-name">
            <span className="ws-card-code">{assignment.code}</span>
            {assignment.title}
          </h3>

          <div className="ws-block">
            <h4 className="ws-block-title">Problem Statement</h4>
            <p className="ws-statement">{assignment.statement}</p>
          </div>

          <div className="ws-split">
            <div className="ws-block">
              <h4 className="ws-block-title">Constraints</h4>
              <ul className="ws-constraints">
                {assignment.constraints.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>

            <div className="ws-block">
              <h4 className="ws-block-title">Rubric / Requirements</h4>
              <ul className="ws-rubric">
                {assignment.rubric.map((r, i) => (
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
      </div>
    </section>
  );
}

function Message({ msg, delay }) {
  const mine = msg.from === 'you';
  return (
    <li className={mine ? 'ws-msg ws-msg-you' : 'ws-msg'} style={{ '--d': `${delay}ms` }}>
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

export default function Workspace({ onCount }) {
  const [messages, setMessages] = useState(dialogue);
  const [draft, setDraft] = useState('');
  const [typing, setTyping] = useState(false);
  const [alert, setAlert] = useState(true);
  const [recording, setRecording] = useState(false);
  const feedRef = useRef(null);
  const inputRef = useRef(null);
  const seed = useRef(dialogue.length);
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
    setMessages((m) => [...m, { id: `u${Date.now()}`, from: 'you', time, text }]);
    setDraft('');
    setTyping(true);

    timers.current.push(
      setTimeout(() => {
        const reply = TUTOR_REPLIES[seed.current % TUTOR_REPLIES.length];
        seed.current += 1;
        setTyping(false);
        setMessages((m) => [...m, { id: `t${Date.now()}`, from: 'tutor', time, text: reply }]);
      }, 1900)
    );
  };

  return (
    <>
      <div className="ws-scroll" ref={feedRef}>
        <Card />

        <div className="ws-feed-head">
          <h3 className="ws-feed-title">Dialogue Feed</h3>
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
            <Message key={m.id} msg={m} delay={i < dialogue.length ? 380 + i * 90 : 0} />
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
