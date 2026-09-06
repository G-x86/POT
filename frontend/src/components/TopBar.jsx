import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { course, student } from '../data.js';
import { IconStats, IconTrophy, IconBell, IconChevron, IconSpark, IconHistory } from './PotIcons.jsx';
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
  const bellWrapRef = useRef(null);
  const bellBtnRef = useRef(null);
  const panelRef = useRef(null);
  const wrapRef = useRef(null);
  const [bellOpen, setBellOpen] = useState(false);
  const [panelBox, setPanelBox] = useState(null);
  const [notifs, setNotifs] = useState([
    { id:'n1', title:'การบ้านใหม่: A4 Distributed Consensus', desc:'อาจารย์เพิ่งปล่อย A4 — เปิดให้เริ่มได้หลังส่ง A3', time:'2 ชม.ที่แล้ว', tone:'brand', unread:true },
    { id:'n2', title:'A3 ได้รับการตรวจแล้ว', desc:'Cache Eviction Policy — รอผู้สอนตรวจรายงาน PoT', time:'เมื่อวาน', tone:'warn', unread:true },
    { id:'n3', title:'A2 ต้องแก้อีกนิด', desc:'Concurrent Task Scheduler — เหลือรอบวิเคราะห์ประสิทธิภาพ', time:'3 วันที่แล้ว', tone:'ok', unread:true },
  ]);
  const alerts = notifs.filter(n=>n.unread).length;

  /* The panel is rendered into <body> and placed from the bell's own rect.
     It has to be: .tb-tools carries a `forwards` entry animation, which makes it
     the containing block for any position:fixed child — so a panel left inside
     the bar sizes itself against a 40px button instead of the screen. */
  const placePanel = useCallback(() => {
    const btn = bellBtnRef.current;
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const width = Math.min(400, vw - 16);
    const top = r.bottom + 8;
    setPanelBox({
      top,
      // right-aligned to the bell, then kept inside the screen on a phone
      left: Math.max(8, Math.min(r.right - width, vw - width - 8)),
      width,
      maxHeight: Math.max(220, Math.min(480, vh - top - 12)),
    });
  }, []);

  useLayoutEffect(() => {
    if (!bellOpen) return undefined;
    placePanel();
    window.addEventListener('resize', placePanel);
    window.addEventListener('scroll', placePanel, true);
    return () => {
      window.removeEventListener('resize', placePanel);
      window.removeEventListener('scroll', placePanel, true);
    };
  }, [bellOpen, placePanel]);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  useEffect(() => {
    if (!bellOpen) return undefined;
    const close = (e) => {
      const t = e.target;
      if (bellWrapRef.current?.contains(t) || panelRef.current?.contains(t)) return;
      setBellOpen(false);
    };
    const esc = (e) => {
      if (e.key === 'Escape') setBellOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [bellOpen]);

  return (
    <header className="tb">
      <div className="tb-brand pot-enter" style={{ '--d': '40ms' }}>
        <Logo />
        <div className="tb-brand-text">
          <strong>PoT</strong>
          <span>Perplexity of Things</span>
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
        <div className="tb-bell-wrap" ref={bellWrapRef}>
          <button
            type="button"
            ref={bellBtnRef}
            className={`pot-icon-btn tb-bell ${bellOpen?'is-open':''}`}
            aria-label={`Notifications, ${alerts} unread`}
            aria-expanded={bellOpen}
            aria-haspopup="dialog"
            onClick={() => setBellOpen(v=>!v)}
          >
            <IconBell />
            {alerts > 0 && <i className="tb-badge">{alerts}</i>}
          </button>
          {bellOpen && panelBox && createPortal(
            <div
              className="tb-notif"
              role="dialog"
              aria-label="Notifications"
              ref={panelRef}
              style={{
                top: panelBox.top,
                left: panelBox.left,
                width: panelBox.width,
                maxHeight: panelBox.maxHeight,
              }}
            >
              <div className="tb-notif__head">
                <strong>การแจ้งเตือน</strong>
                <span className="tb-notif__count">{alerts>0? `${alerts} ใหม่` : 'ไม่มีใหม่'}</span>
                <button
                  type="button"
                  className="tb-notif__action"
                  onClick={()=> setNotifs(ns=> ns.map(n=>({...n, unread:false})))}
                  disabled={alerts===0}
                >อ่านทั้งหมด</button>
              </div>
              <ul className="tb-notif__list">
                {notifs.map((n,i)=>(
                  <li
                    key={n.id}
                    className={`tb-notif__item ${n.unread?'is-unread':''}`}
                    style={{'--d':`${80+i*70}ms`}}
                    onClick={()=> setNotifs(ns=> ns.map(x=> x.id===n.id? {...x, unread:false}:x))}
                  >
                    <span className="tb-notif__icon" data-tone={n.tone}>
                      {n.tone==='brand'? <IconSpark size={14}/> : n.tone==='warn'? <IconHistory size={14}/> : <IconTrophy size={14}/>}
                    </span>
                    <span className="tb-notif__body">
                      <span className="tb-notif__title">{n.title}</span>
                      <span className="tb-notif__desc">{n.desc}</span>
                      <span className="tb-notif__time">{n.time}</span>
                    </span>
                    {n.unread && <i className="tb-notif__dot" aria-hidden/>}
                  </li>
                ))}
              </ul>
              <div className="tb-notif__foot">
                <span>นักเรียนจะเห็นการบ้านใหม่ตรงนี้ทันทีที่อาจารย์ปล่อย</span>
                <button type="button" className="tb-notif__link" onClick={()=> setBellOpen(false)}>ปิด</button>
              </div>
            </div>,
            document.body
          )}
        </div>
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

    </header>
  );
}
