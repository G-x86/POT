import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { getCourses, enrollCourse, dropCourse } from '../lib/potApi.js';
import {
  IconCheck,
  IconPlus,
  IconAlert,
  IconHistory,
  IconTrophy,
  IconShield,
  IconTimer,
  IconResources,
} from '../components/PotIcons.jsx';
import './CourseRegistration.css';

function normalizeCourse(c) {
  return {
    id: c.id,
    code: c.code,
    title: c.title,
    dept: c.dept,
    level: String(c.level || ''),
    instructor: c.instructor || c.instructorName || c.instructor_name || 'Instructor',
    avatar: c.avatar || c.instructorInitials || c.instructor_initials || 'IN',
    credits: Number(c.credits ?? 3),
    schedule: c.schedule || '—',
    location: c.location || '—',
    seatsTotal: Number(c.seatsTotal ?? c.seats_total ?? 60),
    seatsTaken: Number(c.seatsTaken ?? c.seats_taken ?? 0),
    prerequisites: Array.isArray(c.prerequisites) ? c.prerequisites : [],
    description: c.description || '',
    rating: Number(c.rating ?? 4.7),
    reviews: Number(c.reviews ?? c.reviewsCount ?? c.reviews_count ?? 0),
    tags: Array.isArray(c.tags) ? c.tags : [],
    enrolled: Boolean(c.enrolled),
    waitlisted: Boolean(c.waitlisted),
  };
}

function SearchIcon(props) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={props.size || 16}
      height={props.size || 16}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4 4" />
    </svg>
  );
}

export default function CourseRegistration() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const [query, setQuery] = useState('');
  const [dept, setDept] = useState('All');
  const [level, setLevel] = useState('All');
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [sortBy, setSortBy] = useState('recommended');
  const [view, setView] = useState('grid');
  const [toast, setToast] = useState(null);
  const [showCartMobile, setShowCartMobile] = useState(false);
  const [detailCourse, setDetailCourse] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const loadCourses = useCallback(async () => {
    try {
      const res = await getCourses();
      const raw = Array.isArray(res) ? res : Array.isArray(res?.courses) ? res.courses : [];
      setCourses(raw.map(normalizeCourse));
      setError(null);
    } catch (err) {
      setError(err?.message || 'โหลดรายวิชาไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCourses();
  }, [loadCourses]);

  const toggleEnroll = async (c) => {
    if (busyId) return;
    setBusyId(c.id);
    try {
      if (c.enrolled || c.waitlisted) {
        await dropCourse(c.id);
        showToast(c.waitlisted ? `Left waitlist ${c.code}` : `Dropped ${c.code}`);
      } else {
        const res = await enrollCourse(c.id);
        const status = res?.status || res?.enrollment?.status;
        if (status === 'waitlisted') {
          showToast(`Waitlisted ${c.code}`);
        } else {
          showToast(`Enrolled ${c.code}`);
        }
      }
      await loadCourses();
      window.dispatchEvent(new Event('pot:refresh-topbar'));
    } catch (err) {
      showToast(err?.message || `อัปเดตรายวิชา ${c.code} ไม่สำเร็จ`);
    } finally {
      setBusyId(null);
    }
  };

  const depts = useMemo(
    () => ['All', ...Array.from(new Set(courses.map((c) => c.dept).filter(Boolean)))],
    [courses]
  );
  const levels = useMemo(
    () => ['All', ...Array.from(new Set(courses.map((c) => c.level).filter(Boolean))).sort()],
    [courses]
  );

  const filtered = useMemo(() => {
    let list = [...courses];
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (c) =>
          c.code.toLowerCase().includes(q) ||
          c.title.toLowerCase().includes(q) ||
          c.instructor.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q)
      );
    }
    if (dept !== 'All') list = list.filter((c) => c.dept === dept);
    if (level !== 'All') list = list.filter((c) => c.level === level);
    if (onlyOpen) list = list.filter((c) => c.seatsTaken < c.seatsTotal);
    if (sortBy === 'recommended') list.sort((a, b) => b.rating - a.rating);
    else if (sortBy === 'seats') {
      list.sort((a, b) => a.seatsTotal - a.seatsTaken - (b.seatsTotal - b.seatsTaken));
    } else if (sortBy === 'credits') list.sort((a, b) => a.credits - b.credits);
    else if (sortBy === 'code') list.sort((a, b) => a.code.localeCompare(b.code));
    return list;
  }, [courses, query, dept, level, onlyOpen, sortBy]);

  const enrolledCourses = courses.filter((c) => c.enrolled);
  const waitlistedCourses = courses.filter((c) => c.waitlisted);
  const totalCredits = enrolledCourses.reduce((s, c) => s + c.credits, 0);
  const creditLimit = 18;
  const creditPct = Math.min(100, (totalCredits / creditLimit) * 100);

  return (
    <div className="pot-work">
      <div className="pot-panels" data-view="progress">
        <section className="pot-panel" style={{ '--d': '80ms' }}>
          <div className="pot-panel-head">
            <h2 className="pot-panel-title">Course Registration</h2>
            <span className="pot-hint" aria-hidden>?</span>
            <div className="pot-spacer" />
            <span className="pot-chip pot-live">
              <i aria-hidden /> Fall 2025 · Open
            </span>
            <span className="cr-head-credits">
              Enrolled: <b>{enrolledCourses.length}</b> · {totalCredits} cr
            </span>
            <button
              type="button"
              className="pot-ghost-btn cr-cart-toggle"
              onClick={() => setShowCartMobile((v) => !v)}
            >
              <IconResources size={14} /> Cart ({enrolledCourses.length})
            </button>
          </div>

          <div className="cr-scroll">
            {loading ? (
              <p style={{ padding: 20, fontSize: 13, color: 'var(--ink-2)' }}>กำลังโหลดรายวิชา…</p>
            ) : error ? (
              <p style={{ padding: 20, fontSize: 13, color: 'var(--dead)' }}>{error}</p>
            ) : (
              <>
                <div className="cr-hero">
                  <div className="cr-hero__text">
                    <h3>Build your semester</h3>
                    <p>
                      Search, filter and enroll — seats update live from database. Max {creditLimit} credits.
                    </p>
                    <div className="cr-hero__chips">
                      <span>
                        <IconCheck size={12} /> {enrolledCourses.length} enrolled
                      </span>
                      <span>
                        <IconAlert size={12} /> {waitlistedCourses.length} waitlisted
                      </span>
                      <span>
                        <IconTrophy size={12} /> {filtered.length} available
                      </span>
                    </div>
                  </div>
                  <div className="cr-hero__meter">
                    <div className="cr-ring" style={{ '--p': creditPct }}>
                      <svg viewBox="0 0 120 120" aria-hidden>
                        <circle cx="60" cy="60" r="46" className="cr-ring__track" />
                        <circle
                          cx="60"
                          cy="60"
                          r="46"
                          className="cr-ring__val"
                          style={{ '--to': `${2 * Math.PI * 46 * (1 - creditPct / 100)}` }}
                        />
                      </svg>
                      <span className="cr-ring__read">
                        <b>{totalCredits}</b>
                        <em>/{creditLimit}</em>
                        <small>credits</small>
                      </span>
                    </div>
                    <div className="cr-meter__meta">
                      <div className="cr-meter__bar">
                        <i style={{ width: `${creditPct}%` }} />
                      </div>
                      <span>{Math.max(0, creditLimit - totalCredits)} credits remaining</span>
                    </div>
                  </div>
                </div>

                <div className="cr-filter">
                  <div className="cr-search">
                    <SearchIcon size={14} />
                    <input
                      placeholder="Search code, title, instructor…"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                    {query && (
                      <button type="button" className="cr-clear" onClick={() => setQuery('')} aria-label="clear">
                        ×
                      </button>
                    )}
                  </div>
                  <div className="cr-filters">
                    <label className="cr-select">
                      <select value={dept} onChange={(e) => setDept(e.target.value)}>
                        {depts.map((d) => (
                          <option key={d} value={d}>
                            {d === 'All' ? 'All Depts' : d}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="cr-select">
                      <select value={level} onChange={(e) => setLevel(e.target.value)}>
                        {levels.map((l) => (
                          <option key={l} value={l}>
                            {l === 'All' ? 'All Levels' : `${l}-level`}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="cr-toggle">
                      <input
                        type="checkbox"
                        checked={onlyOpen}
                        onChange={(e) => setOnlyOpen(e.target.checked)}
                      />
                      <span>Only open</span>
                    </label>
                    <label className="cr-select">
                      <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                        <option value="recommended">Recommended</option>
                        <option value="seats">Most seats</option>
                        <option value="code">Code A→Z</option>
                        <option value="credits">Credits</option>
                      </select>
                    </label>
                    <div className="cr-view">
                      <button
                        type="button"
                        className={view === 'grid' ? 'is-on' : ''}
                        onClick={() => setView('grid')}
                        aria-label="grid"
                      >
                        Grid
                      </button>
                      <button
                        type="button"
                        className={view === 'list' ? 'is-on' : ''}
                        onClick={() => setView('list')}
                        aria-label="list"
                      >
                        List
                      </button>
                    </div>
                  </div>
                </div>

                <div className="cr-layout">
                  <div className={view === 'grid' ? 'cr-grid' : 'cr-list'}>
                    {filtered.length === 0 ? (
                      <div className="cr-empty pot-enter" style={{ '--d': '120ms' }}>
                        <IconAlert size={22} />
                        <h4>No courses match</h4>
                        <p>Try clearing filters or searching another code.</p>
                        <button
                          type="button"
                          className="pot-ghost-btn"
                          onClick={() => {
                            setQuery('');
                            setDept('All');
                            setLevel('All');
                            setOnlyOpen(false);
                          }}
                        >
                          Clear filters
                        </button>
                      </div>
                    ) : (
                      filtered.map((c, i) => {
                        const isEnrolled = c.enrolled;
                        const isWaitlisted = c.waitlisted;
                        const seatsLeft = Math.max(0, c.seatsTotal - c.seatsTaken);
                        const pct = c.seatsTotal > 0 ? Math.min(100, Math.round((c.seatsTaken / c.seatsTotal) * 100)) : 0;
                        const isFull = seatsLeft <= 0;
                        let status = 'Open';
                        let tone = 'ok';
                        if (isEnrolled) {
                          status = 'Enrolled';
                          tone = 'ok';
                        } else if (isWaitlisted) {
                          status = 'Waitlisted';
                          tone = 'warn';
                        } else if (isFull) {
                          status = 'Full';
                          tone = 'idle';
                        } else if (seatsLeft <= 5) {
                          status = `${seatsLeft} left`;
                          tone = 'warn';
                        }
                        return (
                          <article
                            key={c.id}
                            className={`cr-card pot-enter ${isEnrolled ? 'is-enrolled' : ''}`}
                            style={{ '--d': `${120 + i * 45}ms` }}
                            data-tone={tone}
                          >
                            <div className="cr-card__top">
                              <span className="cr-code" data-tone={tone}>
                                {c.code}
                              </span>
                              <span className="cr-credits">{c.credits} cr</span>
                              <span className="cr-status" data-tone={tone}>
                                {status}
                              </span>
                            </div>
                            <h4 className="cr-title">{c.title}</h4>
                            <div className="cr-instructor">
                              <span className="cr-avatar">{c.avatar}</span>
                              <span>{c.instructor}</span>
                              <span className="cr-rating">
                                <IconTrophy size={11} /> {c.rating} <em>({c.reviews})</em>
                              </span>
                            </div>
                            <p className="cr-desc">{c.description}</p>
                            <div className="cr-meta">
                              <span>
                                <IconTimer size={12} /> {c.schedule}
                              </span>
                              <span>
                                <IconHistory size={12} /> {c.location}
                              </span>
                            </div>
                            {c.prerequisites.length > 0 && (
                              <div className="cr-prereq">
                                {c.prerequisites.map((p) => (
                                  <span key={p} className="cr-prereq__tag">
                                    {p}
                                  </span>
                                ))}
                              </div>
                            )}
                            <div className="cr-tags">
                              {c.tags.map((t) => (
                                <span key={t} className="cr-tag">
                                  {t}
                                </span>
                              ))}
                              <span className="cr-tag cr-tag--dept">
                                {c.dept} {c.level}
                              </span>
                            </div>
                            <div className="cr-seats">
                              <div className="cr-seats__head">
                                <span>
                                  Seats {c.seatsTaken}/{c.seatsTotal}
                                </span>
                                <span>{pct}% filled</span>
                              </div>
                              <div className="cr-seats__bar">
                                <i style={{ width: `${pct}%` }} data-tone={tone} />
                              </div>
                            </div>
                            <div className="cr-card__actions">
                              <button
                                type="button"
                                disabled={busyId === c.id}
                                className={
                                  isEnrolled
                                    ? 'cr-btn cr-btn--enrolled'
                                    : isWaitlisted
                                      ? 'cr-btn cr-btn--wait'
                                      : isFull
                                        ? 'cr-btn cr-btn--full'
                                        : 'cr-btn cr-btn--primary'
                                }
                                onClick={() => toggleEnroll(c)}
                              >
                                {busyId === c.id ? (
                                  'Saving…'
                                ) : isEnrolled ? (
                                  <>
                                    <IconCheck size={14} /> Enrolled — Drop
                                  </>
                                ) : isWaitlisted ? (
                                  <>Waitlisted — Leave</>
                                ) : isFull ? (
                                  <>Full — Waitlist</>
                                ) : (
                                  <>
                                    <IconPlus size={14} /> Enroll
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                className="pot-ghost-btn cr-btn--ghost"
                                onClick={() => setDetailCourse(c)}
                              >
                                Details
                              </button>
                            </div>
                          </article>
                        );
                      })
                    )}
                  </div>

                  <aside className={`cr-cart ${showCartMobile ? 'is-open' : ''}`}>
                    <div className="cr-cart__head">
                      <h4>
                        <IconResources size={16} /> My Courses
                      </h4>
                      <span className="cr-cart__count">{enrolledCourses.length}</span>
                      <button
                        type="button"
                        className="cr-cart__close"
                        onClick={() => setShowCartMobile(false)}
                        aria-label="close"
                      >
                        ×
                      </button>
                    </div>
                    <div className="cr-cart__summary">
                      <div className="cr-cart__credits">
                        <b>{totalCredits}</b> / {creditLimit} credits
                        <div className="cr-cart__bar">
                          <i
                            style={{
                              width: `${creditPct}%`,
                              background:
                                creditPct > 90
                                  ? 'var(--dead)'
                                  : creditPct > 75
                                    ? 'var(--friction)'
                                    : 'var(--resolution)',
                            }}
                          />
                        </div>
                      </div>
                      {totalCredits > creditLimit && (
                        <div className="cr-cart__warn">
                          <IconAlert size={12} /> Over credit limit
                        </div>
                      )}
                      {totalCredits > 0 && totalCredits < 12 && (
                        <div className="cr-cart__warn" data-tone="warn">
                          <IconAlert size={12} /> Minimum 12 credits recommended
                        </div>
                      )}
                    </div>

                    <ul className="cr-cart__list">
                      {enrolledCourses.length === 0 && (
                        <li className="cr-cart__empty">No courses yet — enroll to build your schedule.</li>
                      )}
                      {enrolledCourses.map((c) => (
                        <li key={c.id} className="cr-cart__item">
                          <span className="cr-cart__code">{c.code}</span>
                          <span className="cr-cart__info">
                            <b>{c.title}</b>
                            <em>
                              {c.schedule} · {c.credits}cr
                            </em>
                          </span>
                          <button
                            type="button"
                            className="cr-cart__remove"
                            onClick={() => toggleEnroll(c)}
                            aria-label={`drop ${c.code}`}
                          >
                            ×
                          </button>
                        </li>
                      ))}
                      {waitlistedCourses.length > 0 && (
                        <>
                          <li className="cr-cart__sep">Waitlisted</li>
                          {waitlistedCourses.map((c) => (
                            <li key={c.id} className="cr-cart__item is-wait">
                              <span className="cr-cart__code">{c.code}</span>
                              <span className="cr-cart__info">
                                <b>{c.title}</b>
                                <em>Waitlisted</em>
                              </span>
                              <button
                                type="button"
                                className="cr-cart__remove"
                                onClick={() => toggleEnroll(c)}
                                aria-label={`leave ${c.code}`}
                              >
                                ×
                              </button>
                            </li>
                          ))}
                        </>
                      )}
                    </ul>

                    <div className="cr-cart__schedule">
                      <h5>
                        <IconTimer size={12} /> Weekly preview
                      </h5>
                      <div className="cr-sched-grid">
                        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((day) => (
                          <div key={day} className="cr-sched__col">
                            <span>{day}</span>
                            <div className="cr-sched__slots">
                              {enrolledCourses
                                .filter((c) => c.schedule.includes(day.slice(0, 3)))
                                .map((c) => (
                                  <i key={c.id} title={`${c.code} ${c.schedule}`}>
                                    {c.code}
                                  </i>
                                ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="cr-cart__actions">
                      <button
                        type="button"
                        className="cr-btn cr-btn--primary cr-btn--fullwidth"
                        disabled={enrolledCourses.length === 0}
                        onClick={() =>
                          showToast(`ยืนยันการลงทะเบียนแล้ว ${enrolledCourses.length} วิชา · ${totalCredits} หน่วยกิต`)
                        }
                      >
                        <IconShield size={14} /> Confirm Registration
                      </button>
                    </div>
                    <p className="cr-cart__note">
                      Enrollments are persisted immediately in PostgreSQL. You can drop courses anytime before the add/drop deadline.
                    </p>
                  </aside>
                </div>
              </>
            )}
          </div>

          {detailCourse && (
            <div
              role="dialog"
              aria-modal="true"
              onClick={() => setDetailCourse(null)}
              style={{
                position: 'fixed',
                inset: 0,
                zIndex: 90,
                background: 'rgba(15, 23, 42, 0.42)',
                backdropFilter: 'blur(3px)',
                display: 'grid',
                placeItems: 'center',
                padding: 16,
              }}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                style={{
                  width: 'min(480px, 100%)',
                  borderRadius: 'var(--r-xl)',
                  border: '1px solid var(--line)',
                  background: 'var(--surface)',
                  boxShadow: 'var(--sh-3)',
                  padding: 18,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--ink)' }}>
                    {detailCourse.code} · {detailCourse.title}
                  </h3>
                  <button type="button" className="pot-ghost-btn" onClick={() => setDetailCourse(null)}>
                    ปิด
                  </button>
                </div>
                <p style={{ fontSize: 13, color: 'var(--ink-2)' }}>{detailCourse.description}</p>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '120px 1fr',
                    gap: '7px 10px',
                    fontSize: 12.5,
                    padding: '10px 12px',
                    borderRadius: 'var(--r-md)',
                    background: 'var(--surface-2)',
                    border: '1px solid var(--line-2)',
                  }}
                >
                  <span style={{ color: 'var(--ink-3)' }}>ผู้สอน</span>
                  <strong>{detailCourse.instructor}</strong>
                  <span style={{ color: 'var(--ink-3)' }}>เวลาเรียน</span>
                  <strong>{detailCourse.schedule}</strong>
                  <span style={{ color: 'var(--ink-3)' }}>ห้องเรียน</span>
                  <strong>{detailCourse.location}</strong>
                  <span style={{ color: 'var(--ink-3)' }}>ที่นั่ง</span>
                  <strong>
                    {detailCourse.seatsTaken} / {detailCourse.seatsTotal}
                  </strong>
                  <span style={{ color: 'var(--ink-3)' }}>Prerequisites</span>
                  <strong>
                    {detailCourse.prerequisites.length ? detailCourse.prerequisites.join(', ') : 'ไม่มี'}
                  </strong>
                </div>
              </div>
            </div>
          )}

          {toast && (
            <div
              className="pot-toast-slot"
              style={{ position: 'fixed', bottom: 18, left: '50%', transform: 'translateX(-50%)', zIndex: 80 }}
            >
              <div className="pot-toast">
                <span className="pot-toast-mark">
                  <IconCheck size={14} />
                </span>
                {toast}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
