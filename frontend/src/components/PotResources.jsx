import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { getResources, setResourceProgress } from '../lib/potApi.js';
import {
  IconHistory,
  IconCheck,
  IconAlert,
  IconTimer,
  IconSpark,
  IconResources,
  IconTrophy,
} from './PotIcons.jsx';
import './PotResources.css';

const TYPE_META = {
  video: { label: 'Video', color: 'var(--brand)' },
  doc: { label: 'Doc', color: '#2563eb' },
  slide: { label: 'Slide', color: '#7c3aed' },
  assignment: { label: 'Assignment', color: '#db2777' },
  worksheet: { label: 'Worksheet', color: '#0e7490' },
};

function TypeIcon({ type, size = 14 }) {
  if (type === 'video') {
    return (
      <span style={{ display: 'grid' }}>
        <IconHistory size={size} />
      </span>
    );
  }
  if (type === 'assignment') return <IconTrophy size={size} />;
  return <IconResources size={size} />;
}

function normalizeWeeks(payload) {
  if (Array.isArray(payload?.weeks)) return payload.weeks;

  const flat = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.resources)
      ? payload.resources
      : [];

  const byWeek = new Map();
  for (const r of flat) {
    const wk = Number(r.week ?? 1);
    const key = `w${wk}`;
    if (!byWeek.has(key)) {
      byWeek.set(key, {
        id: key,
        week: wk,
        title: r.weekTitle ?? r.week_title ?? `Week ${wk}`,
        date: r.weekDate ?? r.week_date ?? '',
        status: r.weekStatus ?? r.week_status ?? 'upcoming',
        items: [],
      });
    }
    byWeek.get(key).items.push(r);
  }

  return Array.from(byWeek.values()).sort((a, b) => a.week - b.week);
}

function resolveAssignmentTarget(item) {
  if (item.assignmentId || item.assignment_id) return item.assignmentId || item.assignment_id;
  const titleMatch = String(item.title || '').match(/^(A\d+)\b/i);
  if (titleMatch) return titleMatch[1].toLowerCase();
  const idMatch = String(item.id || '').match(/(a\d+)$/i);
  if (idMatch) return idMatch[1].toLowerCase();
  return null;
}

export default function PotResources({ courseId: propCourseId }) {
  const navigate = useNavigate();
  const outlet = useOutletContext() || {};
  const courseId = String(propCourseId || outlet.selectedCourseId || 'CS211').toUpperCase();
  const [weeks, setWeeks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [q, setQ] = useState('');
  const [type, setType] = useState('all');
  const [expanded, setExpanded] = useState(new Set());
  const [completed, setCompleted] = useState(new Set());
  const [playing, setPlaying] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (m) => {
    setToast(m);
    setTimeout(() => setToast(null), 2400);
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    getResources({ courseId })
      .then((res) => {
        if (cancelled) return;
        const normalized = normalizeWeeks(res);
        setWeeks(normalized);

        const doneIds = new Set();
        if (Array.isArray(res?.completedIds)) {
          res.completedIds.forEach((id) => doneIds.add(id));
        }
        normalized.forEach((w) => {
          (w.items || []).forEach((item) => {
            if (item.completed) doneIds.add(item.id);
          });
        });
        setCompleted(doneIds);

        const defaultOpen = new Set(
          normalized.filter((w) => w.status === 'current' || w.week === 1).map((w) => w.id)
        );
        if (defaultOpen.size === 0 && normalized[0]) defaultOpen.add(normalized[0].id);
        setExpanded(defaultOpen);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || 'โหลดสื่อการเรียนไม่สำเร็จ');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [courseId]);

  const toggleWeek = (id) => {
    setExpanded((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };

  const toggleComplete = async (id) => {
    const nextDone = !completed.has(id);
    setCompleted((s) => {
      const n = new Set(s);
      if (nextDone) n.add(id);
      else n.delete(id);
      return n;
    });

    try {
      await setResourceProgress(id, nextDone);
    } catch (err) {
      setCompleted((s) => {
        const n = new Set(s);
        if (nextDone) n.delete(id);
        else n.add(id);
        return n;
      });
      showToast(err?.message || 'บันทึกความคืบหน้าไม่สำเร็จ');
    }
  };

  const filteredWeeks = useMemo(() => {
    return weeks
      .map((w) => {
        let items = w.items || [];
        if (type !== 'all') items = items.filter((i) => i.type === type);
        if (q.trim()) {
          const low = q.toLowerCase();
          items = items.filter((i) => (i.title || '').toLowerCase().includes(low));
        }
        return { ...w, items, visible: items.length > 0 };
      })
      .filter((w) => w.visible);
  }, [weeks, q, type]);

  const totalResources = weeks.reduce((s, w) => s + (w.items?.length || 0), 0);
  const totalCompleted = completed.size;
  const totalMinutes = weeks.reduce(
    (sum, w) =>
      sum +
      (w.items || [])
        .filter((i) => i.type === 'video')
        .reduce((acc, v) => {
          const m = String(v.duration || '').match(/^(\d+):/);
          return acc + (m ? Number(m[1]) : 0);
        }, 0),
    0
  );
  const progress = totalResources > 0 ? Math.round((totalCompleted / totalResources) * 100) : 0;

  if (loading) {
    return (
      <div className="pr">
        <p style={{ padding: 16, fontSize: 13, color: 'var(--ink-2)' }}>กำลังโหลดสื่อการเรียนรายสัปดาห์…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="pr">
        <p style={{ padding: 16, fontSize: 13, color: 'var(--dead)' }}>{error}</p>
      </div>
    );
  }

  const handleOpenItem = (item) => {
    if (item.type === 'assignment') {
      const targetId = resolveAssignmentTarget(item);
      if (targetId) {
        navigate(`/?assignment=${encodeURIComponent(targetId)}`);
        return;
      }
    }
    setPlaying(item);
  };

  return (
    <div className="pr">
      <div className="pr-hero pot-enter" style={{ '--d': '70ms' }}>
        <div className="pr-hero__left">
          <span className="pr-kicker">
            <i /> Resources · รายสัปดาห์
          </span>
          <h2>ไฟล์ & เนื้อหาประจำสัปดาห์</h2>
          <p>วิดีโอ • เอกสาร • สไลด์ • Worksheet — เปิดดูและทำแบบฝึกหัดได้ทันที ระบบจะติ๊กความคืบหน้าให้อัตโนมัติ</p>
          <div className="pr-hero__stats">
            <span>
              <b>{totalResources}</b> รายการ
            </span>
            <span>
              <b>{totalCompleted}</b> ทำแล้ว
            </span>
            <span>
              <b>{totalMinutes} นาที</b> วิดีโอ
            </span>
            <span className="pr-hero__progress">
              <i style={{ width: `${progress}%` }} />
              {progress}%
            </span>
          </div>
        </div>
        <div className="pr-hero__right">
          <div className="pr-ring" style={{ '--p': progress }}>
            <svg viewBox="0 0 120 120" aria-hidden>
              <circle cx="60" cy="60" r="46" className="pr-ring__track" />
              <circle
                cx="60"
                cy="60"
                r="46"
                className="pr-ring__val"
                style={{ '--to': `${2 * Math.PI * 46 * (1 - progress / 100)}` }}
              />
            </svg>
            <span className="pr-ring__read">
              <b>{progress}</b>
              <em>%</em>
              <small>done</small>
            </span>
          </div>
          <button
            type="button"
            className="pot-ghost-btn"
            onClick={() => showToast(`สรุป: ทำสำเร็จ ${totalCompleted} / ${totalResources} รายการ`)}
          >
            <IconResources size={14} /> สรุปความคืบหน้า
          </button>
        </div>
      </div>

      <div className="pr-filter pot-enter" style={{ '--d': '120ms' }}>
        <div className="pr-search">
          <TypeIcon type="doc" size={13} />
          <input
            placeholder="ค้นหาไฟล์ / วิดีโอ / ชื่อบท…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          {q && (
            <button type="button" className="pr-clear" onClick={() => setQ('')}>
              ×
            </button>
          )}
        </div>
        <div className="pr-chips">
          {['all', 'video', 'doc', 'slide', 'worksheet', 'assignment'].map((t) => (
            <button
              type="button"
              key={t}
              className={`pr-chip ${type === t ? 'is-on' : ''}`}
              onClick={() => setType(t)}
            >
              {t === 'all' ? 'ทั้งหมด' : TYPE_META[t]?.label || t}
            </button>
          ))}
        </div>
        <div className="pr-legend">
          <span>
            <i data-tone="video" /> Video
          </span>
          <span>
            <i data-tone="doc" /> Doc
          </span>
          <span>
            <i data-tone="worksheet" /> Worksheet
          </span>
        </div>
      </div>

      <div className="pr-weeks">
        {filteredWeeks.length === 0 ? (
          <div className="pr-empty pot-enter" style={{ '--d': '160ms' }}>
            <IconAlert size={20} />
            <h4>ไม่พบเนื้อหาที่ค้นหา</h4>
            <p>ลองเปลี่ยนคำค้นหรือประเภทไฟล์</p>
          </div>
        ) : (
          filteredWeeks.map((w, idx) => {
            const isOpen = expanded.has(w.id);
            const doneInWeek = w.items.filter((i) => completed.has(i.id)).length;
            const pct = w.items.length ? Math.round((doneInWeek / w.items.length) * 100) : 0;
            return (
              <section
                key={w.id}
                className={`pr-week pot-enter ${w.status === 'current' ? 'is-current' : ''} ${
                  isOpen ? 'is-open' : ''
                }`}
                style={{ '--d': `${160 + idx * 70}ms` }}
              >
                <button
                  type="button"
                  className="pr-week__head"
                  onClick={() => toggleWeek(w.id)}
                  aria-expanded={isOpen}
                >
                  <span className="pr-week__num">W{w.week}</span>
                  <span className="pr-week__main">
                    <span className="pr-week__title">{w.title}</span>
                    <span className="pr-week__meta">
                      {w.date} · {w.items.length} รายการ · {doneInWeek}/{w.items.length} เสร็จ
                    </span>
                  </span>
                  <span className="pr-week__bar">
                    <i style={{ width: `${pct}%` }} />
                  </span>
                  <span className={`pr-week__badge pr-week__badge--${w.status}`}>
                    {w.status === 'current' ? 'กำลังเรียน' : w.status === 'completed' ? 'เสร็จแล้ว' : 'เร็วๆ นี้'}
                  </span>
                  <span className={`pr-week__chev ${isOpen ? 'is-open' : ''}`}>▾</span>
                </button>
                <div className="pr-week__body" data-open={isOpen}>
                  <div className="pr-week__inner">
                    <div className="pr-grid">
                      {w.items.map((item) => {
                        const isDone = completed.has(item.id);
                        const meta = TYPE_META[item.type] || TYPE_META.doc;
                        const assignTarget = item.type === 'assignment' ? resolveAssignmentTarget(item) : null;
                        return (
                          <article
                            key={item.id}
                            className={`pr-card ${isDone ? 'is-done' : ''} ${item.playable ? 'is-playable' : ''}`}
                          >
                            <div className="pr-card__head">
                              <span className="pr-card__icon" style={{ '--c': meta.color }}>
                                <TypeIcon type={item.type} size={14} />
                              </span>
                              <span className="pr-card__type" style={{ color: meta.color }}>
                                {meta.label}
                              </span>
                              {isDone && (
                                <span className="pr-card__done">
                                  <IconCheck size={10} /> เสร็จ
                                </span>
                              )}
                              {item.playable && (
                                <span className="pr-card__playable">
                                  <IconSpark size={10} /> เล่นได้
                                </span>
                              )}
                            </div>
                            <h4 className="pr-card__title">{item.title}</h4>
                            <div className="pr-card__meta">
                              <span>
                                <IconTimer size={11} />
                                {item.duration}
                              </span>
                              <span>•</span>
                              <span>{item.size}</span>
                            </div>
                            <div className="pr-card__actions">
                              {item.type === 'video' ? (
                                <button
                                  type="button"
                                  className="pr-btn pr-btn--primary"
                                  onClick={() => handleOpenItem(item)}
                                >
                                  <IconHistory size={12} /> ดู
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="pr-btn pr-btn--ghost"
                                  onClick={() => handleOpenItem(item)}
                                >
                                  <IconResources size={12} /> {assignTarget ? 'ทำใน Canvas' : 'เปิด'}
                                </button>
                              )}
                              <button
                                type="button"
                                className="pr-btn pr-btn--ghost"
                                onClick={() => setPlaying(item)}
                              >
                                <IconResources size={12} /> พรีวิว
                              </button>
                              <button
                                type="button"
                                className={`pr-btn pr-btn--check ${isDone ? 'is-on' : ''}`}
                                onClick={() => toggleComplete(item.id)}
                                aria-label="toggle done"
                              >
                                {isDone ? (
                                  <IconCheck size={12} />
                                ) : (
                                  <span
                                    style={{
                                      width: 12,
                                      height: 12,
                                      border: '1.5px solid var(--line)',
                                      borderRadius: 4,
                                      display: 'block',
                                    }}
                                  />
                                )}
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </section>
            );
          })
        )}
      </div>

      {playing && (
        <div className="pr-player" role="dialog" aria-modal="true" onClick={() => setPlaying(null)}>
          <div className="pr-player__panel" onClick={(e) => e.stopPropagation()}>
            <div className="pr-player__head">
              <span className="pr-player__type" style={{ color: TYPE_META[playing.type]?.color }}>
                <TypeIcon type={playing.type} size={14} />
                {TYPE_META[playing.type]?.label}
              </span>
              <strong>{playing.title}</strong>
              <button type="button" className="pr-player__close" onClick={() => setPlaying(null)}>
                ×
              </button>
            </div>
            <div className="pr-player__stage">
              {playing.type === 'video' ? (
                <div className="pr-stage pr-stage--video">
                  <div className="pr-stage__video">
                    <span className="pr-stage__play">
                      <IconHistory size={28} />
                    </span>
                    <span>เล่นวิดีโอ: {playing.title}</span>
                    <span className="pr-stage__time">
                      {playing.duration} • {playing.contentPreview || playing.content_preview || 'เนื้อหาวิดีโอประจำสัปดาห์'}
                    </span>
                    <div className="pr-stage__controls">
                      <i style={{ width: '42%' }} />
                      <span>{playing.duration}</span>
                    </div>
                  </div>
                  <div className="pr-stage__side">
                    <h5>สารบัญ</h5>
                    <ul>
                      <li className="is-on">
                        <i /> 01 Intro
                      </li>
                      <li>
                        <i /> 02 Core Concept
                      </li>
                      <li>
                        <i /> 03 สรุป
                      </li>
                    </ul>
                    <button
                      type="button"
                      className="pot-ghost-btn"
                      onClick={() => {
                        if (!completed.has(playing.id)) void toggleComplete(playing.id);
                        showToast('ทำเครื่องหมายเสร็จแล้ว');
                        setPlaying(null);
                      }}
                    >
                      <IconCheck size={12} /> ทำเสร็จ
                    </button>
                  </div>
                </div>
              ) : (
                <div className="pr-stage pr-stage--doc">
                  <div className="pr-stage__doc">
                    <span className="pr-stage__docIcon">
                      <IconResources size={24} />
                    </span>
                    <h4>{playing.title}</h4>
                    <p>
                      พรีวิวไฟล์ {playing.type} — {playing.size} • {playing.duration}
                    </p>
                    <div className="pr-docPreview">
                      <span>สรุปเนื้อหา</span>
                      <span>
                        {playing.contentPreview ||
                          playing.content_preview ||
                          'เนื้อหาประกอบการเรียนการสอนในรายวิชา'}
                      </span>
                    </div>
                    <div className="pr-stage__controls">
                      {playing.type === 'assignment' && resolveAssignmentTarget(playing) && (
                        <button
                          type="button"
                          className="pr-btn pr-btn--primary"
                          onClick={() => {
                            const target = resolveAssignmentTarget(playing);
                            setPlaying(null);
                            navigate(`/?assignment=${encodeURIComponent(target)}`);
                          }}
                        >
                          <IconSpark size={12} /> เปิดใน Canvas
                        </button>
                      )}
                      <button
                        type="button"
                        className="pr-btn pr-btn--ghost"
                        onClick={() => {
                          if (!completed.has(playing.id)) void toggleComplete(playing.id);
                          setPlaying(null);
                        }}
                      >
                        <IconCheck size={12} /> ทำเสร็จ
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {toast && <div className="pr-toast">{toast}</div>}
    </div>
  );
}
