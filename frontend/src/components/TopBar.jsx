import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { getCourses, getNotifications, markNotificationsRead } from '../lib/potApi.js';
import {
  IconBell,
  IconChevron,
  IconCpu,
  IconHistory,
  IconSettings,
  IconSpark,
  IconTrophy,
} from './PotIcons.jsx';
import UserMenu from './UserMenu.jsx';
import './TopBar.css';

function formatRelativeTime(value) {
  if (!value) return 'เมื่อสักครู่';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const diffMin = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60000));
  if (diffMin < 1) return 'เมื่อสักครู่';
  if (diffMin < 60) return `${diffMin} นาทีที่แล้ว`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} ชม.ที่แล้ว`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return 'เมื่อวาน';
  return `${diffDay} วันที่แล้ว`;
}

function normalizeNotifs(raw) {
  const list = Array.isArray(raw) ? raw : Array.isArray(raw?.notifications) ? raw.notifications : [];
  return list.map((n) => ({
    id: n.id,
    title: n.title || 'แจ้งเตือน',
    desc: n.description ?? n.desc ?? '',
    time: n.time || formatRelativeTime(n.createdAt ?? n.created_at),
    tone: n.tone || 'brand',
    assignmentId: n.assignmentId ?? n.assignment_id ?? null,
    unread: n.unread !== undefined ? Boolean(n.unread) : !n.read,
  }));
}

function courseCodeOf(c) {
  return String(c?.code || c?.id || '').toUpperCase();
}

function formatKeySource(source) {
  if (!source) return '';
  if (source === 'browser') return 'เบราว์เซอร์ (x-gemini-key)';
  if (source === 'server') return 'เซิร์ฟเวอร์';
  if (source === 'env') return 'Environment (.env)';
  return String(source);
}

const SUPPORTS_POPOVER =
  typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'popover');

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

export default function TopBar({
  roundInfo,
  selectedCourseId,
  onSelectCourse,
  aiStatus = null,
  onOpenAiModal,
  onRefreshAiStatus,
}) {
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [localCourseCode, setLocalCourseCode] = useState(
    String(selectedCourseId || 'CS211').toUpperCase()
  );
  const [open, setOpen] = useState(false);
  const bellWrapRef = useRef(null);
  const bellBtnRef = useRef(null);
  const panelRef = useRef(null);
  const wrapRef = useRef(null);
  const aiWrapRef = useRef(null);
  const aiPopRef = useRef(null);
  const aiBtnRef = useRef(null);
  const aiPopId = useId();
  const [bellOpen, setBellOpen] = useState(false);
  const [aiPopOpen, setAiPopOpen] = useState(false);
  const [panelBox, setPanelBox] = useState(null);
  const [notifs, setNotifs] = useState([]);

  const roundsTotal = Math.max(1, Number(roundInfo?.total) || 3);
  const roundsCurrent = Math.min(roundsTotal, Math.max(0, Number(roundInfo?.current) || 0));

  const loadTopBarData = useCallback(async () => {
    try {
      const [courseRes, notifRes] = await Promise.all([
        getCourses().catch(() => null),
        getNotifications().catch(() => null),
      ]);

      if (courseRes) {
        const list = Array.isArray(courseRes)
          ? courseRes
          : Array.isArray(courseRes.courses)
            ? courseRes.courses
            : [];
        const enrolled = list.filter((c) => c.enrolled);
        const options = enrolled.length > 0 ? enrolled : list;
        setCourses(options);
        if (options.length > 0) {
          const activeCode = String(selectedCourseId || localCourseCode || '').toUpperCase();
          const exists = options.some((c) => courseCodeOf(c) === activeCode);
          if (!exists) {
            const firstCode = courseCodeOf(options[0]);
            setLocalCourseCode(firstCode);
            onSelectCourse?.(firstCode);
          }
        }
      }

      if (notifRes) {
        setNotifs(normalizeNotifs(notifRes));
      }
    } catch {
      /* ignore transient topbar load errors */
    }
  }, [localCourseCode, onSelectCourse, selectedCourseId]);

  useEffect(() => {
    void loadTopBarData();
    const onRefresh = () => void loadTopBarData();
    window.addEventListener('pot:refresh-topbar', onRefresh);
    return () => window.removeEventListener('pot:refresh-topbar', onRefresh);
  }, [loadTopBarData]);

  const activeCourseCode = String(selectedCourseId || localCourseCode || 'CS211').toUpperCase();
  const currentCourse =
    courses.find((c) => courseCodeOf(c) === activeCourseCode) || courses[0];
  const selectedLabel = currentCourse
    ? `${currentCourse.code}: ${currentCourse.title}`
    : activeCourseCode || 'กำลังโหลดรายวิชา...';

  const alerts = notifs.filter((n) => n.unread).length;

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

  useEffect(() => {
    if (!SUPPORTS_POPOVER) return undefined;
    const el = aiPopRef.current;
    if (!el) return undefined;
    const onToggle = (e) => {
      const opened = e.newState === 'open';
      setAiPopOpen(opened);
      if (opened) onRefreshAiStatus?.();
    };
    el.addEventListener('toggle', onToggle);
    return () => el.removeEventListener('toggle', onToggle);
  }, [onRefreshAiStatus]);

  useEffect(() => {
    if (SUPPORTS_POPOVER || !aiPopOpen) return undefined;
    const close = (e) => {
      if (aiWrapRef.current && !aiWrapRef.current.contains(e.target)) setAiPopOpen(false);
    };
    const esc = (e) => {
      if (e.key === 'Escape') {
        setAiPopOpen(false);
        aiBtnRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [aiPopOpen]);

  const isGeminiLive = Boolean(aiStatus?.configured);
  const aiPillState = aiStatus === null ? 'loading' : isGeminiLive ? 'live' : 'fallback';
  const aiPillLabel = aiStatus === null ? 'AI…' : isGeminiLive ? 'Gemini' : 'Local AI';
  const aiSourceText = formatKeySource(aiStatus?.source);
  const aiKeyMeta = [aiSourceText, aiStatus?.maskedKey].filter(Boolean).join(' · ');

  const handleAiBtnClick = () => {
    if (SUPPORTS_POPOVER) return;
    const next = !aiPopOpen;
    setAiPopOpen(next);
    if (next) onRefreshAiStatus?.();
  };

  const handleOpenAiSetup = () => {
    if (SUPPORTS_POPOVER) {
      aiPopRef.current?.hidePopover?.();
    } else {
      setAiPopOpen(false);
    }
    onOpenAiModal?.();
  };

  const handleMarkAllRead = async () => {
    setNotifs((ns) => ns.map((n) => ({ ...n, unread: false })));
    try {
      await markNotificationsRead();
    } catch {
      void loadTopBarData();
    }
  };

  const handleNotifClick = async (n) => {
    if (n.unread) {
      setNotifs((ns) => ns.map((x) => (x.id === n.id ? { ...x, unread: false } : x)));
      markNotificationsRead(n.id).catch(() => {});
    }
    if (n.assignmentId) {
      setBellOpen(false);
      navigate(`/?assignment=${encodeURIComponent(n.assignmentId)}`);
    }
  };

  const progressPct = Math.round((roundsCurrent / roundsTotal) * 100);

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
          <span className="tb-select-value">{selectedLabel}</span>
          <IconChevron size={16} className={open ? 'tb-chev tb-chev-open' : 'tb-chev'} />
        </button>
        {open && (
          <ul className="tb-menu" role="listbox">
            {courses.length === 0 ? (
              <li>
                <button
                  type="button"
                  className="tb-menu-item"
                  onClick={() => {
                    setOpen(false);
                    navigate('/courses');
                  }}
                >
                  ไปหน้าลงทะเบียนรายวิชา
                </button>
              </li>
            ) : (
              courses.map((c, i) => {
                const code = courseCodeOf(c);
                const isSelected = currentCourse && courseCodeOf(currentCourse) === code;
                return (
                  <li key={c.id} role="option" aria-selected={!!isSelected}>
                    <button
                      type="button"
                      className={isSelected ? 'tb-menu-item tb-menu-item-on' : 'tb-menu-item'}
                      style={{ '--d': `${i * 45}ms` }}
                      onClick={() => {
                        setLocalCourseCode(code);
                        onSelectCourse?.(code);
                        setOpen(false);
                      }}
                    >
                      {c.code}: {c.title}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        )}
      </div>

      <div className="tb-iter pot-enter" style={{ '--d': '180ms' }}>
        <div className="tb-iter-head">
          <span className="tb-iter-label">Iteration</span>
          <span className="tb-iter-value">
            Round {roundsCurrent} <span className="tb-iter-of">/ {roundsTotal}</span>
          </span>
        </div>
        <div className="tb-track" role="img" aria-label={`Round ${roundsCurrent} of ${roundsTotal}`}>
          <span className="tb-track-fill" style={{ width: `${progressPct}%` }} />
          {Array.from({ length: roundsTotal }, (_, i) => (
            <span
              key={i}
              className={i < roundsCurrent ? 'tb-dot tb-dot-on' : 'tb-dot'}
              style={{ '--d': `${700 + i * 180}ms` }}
            />
          ))}
        </div>
      </div>

      <div className="pot-spacer" />

      <div className="tb-tools pot-enter" style={{ '--d': '250ms' }}>
        <div className="tb-ai-wrap" ref={aiWrapRef}>
          <button
            type="button"
            ref={aiBtnRef}
            className="tb-ai-btn"
            data-state={aiPillState}
            popovertarget={SUPPORTS_POPOVER ? aiPopId : undefined}
            aria-expanded={aiPopOpen}
            aria-controls={aiPopId}
            aria-label={
              isGeminiLive
                ? `AI Engine: Gemini Live (${aiStatus?.model || 'gemini'})`
                : 'AI Engine: Local Fallback — คลิกเพื่อดูสถานะและตั้งค่า'
            }
            onClick={handleAiBtnClick}
          >
            <i className="tb-ai-dot" aria-hidden="true" />
            <span className="tb-ai-label">{aiPillLabel}</span>
            <IconChevron size={13} className={aiPopOpen ? 'tb-ai-chev tb-ai-chev-open' : 'tb-ai-chev'} />
          </button>

          <div
            ref={aiPopRef}
            id={aiPopId}
            popover={SUPPORTS_POPOVER ? 'auto' : undefined}
            className={`tb-ai-pop ${!SUPPORTS_POPOVER && aiPopOpen ? 'is-fallback-open' : ''}`}
            aria-label="สถานะ AI Engine"
          >
            <div className="tb-ai-pop__inner">
              <div className="tb-ai-pop__head">
                <span className="tb-ai-pop__glyph" data-state={aiPillState}>
                  <IconCpu size={15} />
                </span>
                <strong>AI Engine</strong>
                <span className="tb-ai-pop__badge" data-state={aiPillState}>
                  {aiStatus === null ? 'กำลังตรวจ…' : isGeminiLive ? 'Gemini Live' : 'Local Fallback'}
                </span>
              </div>

              <div className="tb-ai-pop__card">
                <div className="tb-ai-pop__row">
                  <span>โหมด</span>
                  <strong>{aiStatus === null ? '—' : isGeminiLive ? 'Gemini Live' : 'Local Fallback'}</strong>
                </div>
                <div className="tb-ai-pop__row">
                  <span>โมเดล</span>
                  <strong>{aiStatus?.model || '—'}</strong>
                </div>
                {isGeminiLive && aiKeyMeta && (
                  <div className="tb-ai-pop__row">
                    <span>แหล่งคีย์</span>
                    <strong>{aiKeyMeta}</strong>
                  </div>
                )}
                {aiStatus !== null && !isGeminiLive && (
                  <p className="tb-ai-pop__note">
                    ยังไม่ได้ตั้งค่าคีย์ ระบบกำลังใช้คำถามพื้นฐาน (Local)
                  </p>
                )}
              </div>

              <button
                type="button"
                className={`tb-ai-pop__cta ${!isGeminiLive ? 'is-primary' : ''}`}
                onClick={handleOpenAiSetup}
              >
                <IconSettings size={14} />
                <span>{isGeminiLive ? 'ตั้งค่า Gemini API Key' : 'เชื่อมต่อ Gemini API Key'}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="tb-bell-wrap" ref={bellWrapRef}>
          <button
            type="button"
            ref={bellBtnRef}
            className={`pot-icon-btn tb-bell ${bellOpen ? 'is-open' : ''}`}
            aria-label={`Notifications, ${alerts} unread`}
            aria-expanded={bellOpen}
            aria-haspopup="dialog"
            onClick={() => {
              const next = !bellOpen;
              setBellOpen(next);
              if (next) void loadTopBarData();
            }}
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
                <span className="tb-notif__count">{alerts > 0 ? `${alerts} ใหม่` : 'ไม่มีใหม่'}</span>
                <button
                  type="button"
                  className="tb-notif__action"
                  onClick={handleMarkAllRead}
                  disabled={alerts === 0}
                >
                  อ่านทั้งหมด
                </button>
              </div>
              <ul className="tb-notif__list">
                {notifs.length === 0 ? (
                  <li className="tb-notif__item">
                    <span className="tb-notif__body">
                      <span className="tb-notif__title">ยังไม่มีการแจ้งเตือน</span>
                      <span className="tb-notif__desc">เมื่ออาจารย์ปล่อยการบ้านหรือส่งคำแนะนำ จะแสดงที่นี่</span>
                    </span>
                  </li>
                ) : (
                  notifs.map((n, i) => (
                    <li
                      key={n.id}
                      className={`tb-notif__item ${n.unread ? 'is-unread' : ''}`}
                      style={{ '--d': `${80 + i * 70}ms` }}
                      onClick={() => handleNotifClick(n)}
                    >
                      <span className="tb-notif__icon" data-tone={n.tone}>
                        {n.tone === 'brand' ? (
                          <IconSpark size={14} />
                        ) : n.tone === 'warn' ? (
                          <IconHistory size={14} />
                        ) : (
                          <IconTrophy size={14} />
                        )}
                      </span>
                      <span className="tb-notif__body">
                        <span className="tb-notif__title">{n.title}</span>
                        <span className="tb-notif__desc">{n.desc}</span>
                        <span className="tb-notif__time">{n.time}</span>
                      </span>
                      {n.unread && <i className="tb-notif__dot" aria-hidden />}
                    </li>
                  ))
                )}
              </ul>
              <div className="tb-notif__foot">
                <span>นักเรียนจะเห็นการบ้านใหม่ตรงนี้ทันทีที่อาจารย์ปล่อย</span>
                <button type="button" className="tb-notif__link" onClick={() => setBellOpen(false)}>
                  ปิด
                </button>
              </div>
            </div>,
            document.body
          )}
        </div>
      </div>

      <div className="tb-divider pot-enter" style={{ '--d': '280ms' }} />

      <UserMenu variant="student" />
    </header>
  );
}
