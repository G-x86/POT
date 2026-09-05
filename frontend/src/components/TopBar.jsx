import React, { useEffect, useRef, useState } from 'react';
import { course, student } from '../data.js';
import { IconStats, IconTrophy, IconBell, IconChevron, IconSpark } from './PotIcons.jsx';
import './TopBar.css';

const ROUNDS = 3;
const CURRENT = 2;

function Logo() {
  return (
    <svg className="tb-mark" viewBox="0 0 44 44" aria-hidden="true">
      <defs>
        <linearGradient id="tb-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ff9a4d" />
          <stop offset="100%" stopColor="#ef4a12" />
        </linearGradient>
      </defs>
      <rect width="44" height="44" rx="13" fill="url(#tb-g)" />
      <g fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path className="tb-mark-peak" d="M22 11 14 26h16L22 11Z" />
        <path className="tb-mark-line" d="M12 31h20" />
        <path className="tb-mark-line" d="M15 35h14" />
      </g>
    </svg>
  );
}

export default function TopBar({ onGenerate, generating }) {
  const [selected, setSelected] = useState(course.options[0]);
  const [open, setOpen] = useState(false);
  const [alerts, setAlerts] = useState(3);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  return (
    <header className="tb">
      <div className="tb-brand pot-enter" style={{ '--d': '40ms' }}>
        <Logo />
        <div className="tb-brand-text">
          <strong>PoT</strong>
          <span>Process of Thinking</span>
        </div>
      </div>

      <div className="tb-select-wrap pot-enter" style={{ '--d': '110ms' }} ref={wrapRef}>
        <button
          type="button"
          className="tb-select"
          aria-expanded={open}
          aria-haspopup="listbox"
          onClick={() => setOpen((v) => !v)}
        >
          <span className="tb-select-label">Course</span>
          <span className="tb-select-value">{selected}</span>
          <IconChevron size={16} className={open ? 'tb-chev tb-chev-open' : 'tb-chev'} />
        </button>
        {open && (
          <ul className="tb-menu" role="listbox">
            {course.options.map((opt, i) => (
              <li key={opt} role="option" aria-selected={opt === selected}>
                <button
                  type="button"
                  className={opt === selected ? 'tb-menu-item tb-menu-item-on' : 'tb-menu-item'}
                  style={{ '--d': `${i * 45}ms` }}
                  onClick={() => {
                    setSelected(opt);
                    setOpen(false);
                  }}
                >
                  {opt}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="tb-iter pot-enter" style={{ '--d': '180ms' }}>
        <div className="tb-iter-head">
          <span className="tb-iter-label">Iteration</span>
          <span className="tb-iter-value">
            Round {CURRENT} <span className="tb-iter-of">/ {ROUNDS}</span>
          </span>
        </div>
        <div className="tb-track" role="img" aria-label={`Round ${CURRENT} of ${ROUNDS}`}>
          <span className="tb-track-fill" />
          {Array.from({ length: ROUNDS }, (_, i) => (
            <span
              key={i}
              className={i < CURRENT ? 'tb-dot tb-dot-on' : 'tb-dot'}
              style={{ '--d': `${700 + i * 180}ms` }}
            />
          ))}
        </div>
      </div>

      <div className="pot-spacer" />

      <div className="tb-tools pot-enter" style={{ '--d': '250ms' }}>
        <button type="button" className="pot-icon-btn" aria-label="Class analytics">
          <IconStats />
        </button>
        <button type="button" className="pot-icon-btn" aria-label="Achievements">
          <IconTrophy />
        </button>
        <button
          type="button"
          className="pot-icon-btn tb-bell"
          aria-label={`Notifications, ${alerts} unread`}
          onClick={() => setAlerts(0)}
        >
          <IconBell />
          {alerts > 0 && <i className="tb-badge">{alerts}</i>}
        </button>
      </div>

      <div className="tb-divider pot-enter" style={{ '--d': '280ms' }} />

      <button type="button" className="tb-user pot-enter" style={{ '--d': '310ms' }}>
        <span className="tb-avatar">
          {student.initials}
          <i className="tb-avatar-dot" />
        </span>
        <span className="tb-user-text">
          <strong>{student.name}</strong>
          <span>{student.role}</span>
        </span>
        <IconChevron size={15} className="tb-chev" />
      </button>

      <button
        type="button"
        className={generating ? 'tb-cta tb-cta-busy' : 'tb-cta'}
        onClick={onGenerate}
        disabled={generating}
        style={{ '--d': '360ms' }}
      >
        <span className="tb-cta-sheen" />
        <IconSpark size={17} />
        <span className="tb-cta-label">
          {generating ? 'Generating PoT…' : 'Submit & Generate PoT'}
        </span>
      </button>
    </header>
  );
}
