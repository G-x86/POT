import React, { useEffect, useRef, useState } from 'react';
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
  const wrapRef = useRef(null);
  const barRef = useRef(null);
  const [bellOpen, setBellOpen] = useState(false);
  const [notifs, setNotifs] = useState([
    { id:'n1', title:'การบ้านใหม่: A4 Distributed Consensus', desc:'อาจารย์เพิ่งปล่อย A4 — เปิดให้เริ่มได้หลังส่ง A3', time:'2 ชม.ที่แล้ว', tone:'brand', unread:true },
    { id:'n2', title:'A3 ได้รับการตรวจแล้ว', desc:'Cache Eviction Policy — รอผู้สอนตรวจรายงาน PoT', time:'เมื่อวาน', tone:'warn', unread:true },
    { id:'n3', title:'A2 ต้องแก้อีกนิด', desc:'Concurrent Task Scheduler — เหลือรอบวิเคราะห์ประสิทธิภาพ', time:'3 วันที่แล้ว', tone:'ok', unread:true },
  ]);
  const alerts = notifs.filter(n=>n.unread).length;

  /* The bar wraps to a second row under 640px, so the notification panel — which
     is fixed on phones — needs the real height to sit under it. */
  useEffect(() => {
    const el = barRef.current;
    if (!el) return undefined;
    const publish = () =>
      document.documentElement.style.setProperty('--tb-h', `${Math.round(el.getBoundingClientRect().height)}px`);
    publish();
    const ro = new ResizeObserver(publish);
    ro.observe(el);
    return () => {
      ro.disconnect();
      document.documentElement.style.removeProperty('--tb-h');
    };
  }, []);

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
      if (bellWrapRef.current && !bellWrapRef.current.contains(e.target)) setBellOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', (ev)=>{ if(ev.key==='Escape') setBellOpen(false) });
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', (ev)=>{ if(ev.key==='Escape') setBellOpen(false) });
    };
  }, [bellOpen]);

  return (
    <header className="tb" ref={barRef}>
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
            className={`pot-icon-btn tb-bell ${bellOpen?'is-open':''}`}
            aria-label={`Notifications, ${alerts} unread`}
            aria-expanded={bellOpen}
            aria-haspopup="dialog"
            onClick={() => setBellOpen(v=>!v)}
          >
            <IconBell />
            {alerts > 0 && <i className="tb-badge">{alerts}</i>}
          </button>
          {bellOpen && (
            <div className="tb-notif" role="dialog" aria-label="Notifications">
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
            </div>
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
