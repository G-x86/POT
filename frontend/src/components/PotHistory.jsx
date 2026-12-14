import React, { useEffect, useMemo, useState } from 'react';
import { getStudentHistory } from '../lib/potApi.js';
import {
  IconHistory,
  IconChevron,
  IconCheck,
  IconAlert,
  IconTimer,
  IconRoute,
  IconShield,
  IconSpark,
} from './PotIcons.jsx';
import { IconSearch } from './Icons.jsx';
import './PotHistory.css';

const STATUS = {
  graded: { label: 'Graded', tone: 'ok' },
  approved: { label: 'Approved', tone: 'ok' },
  active: { label: 'In Progress', tone: 'brand' },
  open: { label: 'In Progress', tone: 'brand' },
  review: { label: 'Under Review', tone: 'warn' },
  submitted: { label: 'Submitted', tone: 'warn' },
  returned_for_revision: { label: 'Needs Revision', tone: 'warn' },
  todo: { label: 'Not Started', tone: 'idle' },
};

export default function PotHistory({ courseId, onOpenCanvas }) {
  const [items, setItems] = useState([]);
  const [serverStats, setServerStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [topic, setTopic] = useState('All');
  const [sort, setSort] = useState('newest');
  const [openId, setOpenId] = useState(null);
  const [view, setView] = useState('timeline');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setTopic('All');

    getStudentHistory({ courseId })
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res?.items)
          ? res.items
          : Array.isArray(res?.assignments)
            ? res.assignments
            : Array.isArray(res)
              ? res
              : [];
        setItems(list);
        setServerStats(res?.stats || null);
        const firstActive = list.find((a) => a.status === 'active' || a.status === 'open') || list[0];
        setOpenId(firstActive?.id ?? null);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || 'โหลดประวัติการเรียนรู้ไม่สำเร็จ');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [courseId]);

  const topics = useMemo(() => {
    const set = new Set(items.map((a) => a.topic).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [items]);

  const stats = useMemo(() => {
    const graded = items.filter((a) => a.score != null);
    const avgFromScores = graded.length
      ? Math.round(graded.reduce((s, a) => s + Number(a.score || 0), 0) / graded.length)
      : 0;
    const avgDepth =
      serverStats?.avgDepth ??
      serverStats?.avg ??
      (items.length
        ? Math.round(items.reduce((s, a) => s + Number(a.depth || 0), 0) / items.length)
        : avgFromScores);
    return {
      total: items.length,
      avg: Number.isFinite(avgDepth) ? Math.max(0, Math.min(100, avgDepth)) : 0,
      steps: serverStats?.steps ?? items.reduce((s, a) => s + (Number(a.steps) || 0), 0),
      friction: serverStats?.friction ?? items.reduce((s, a) => s + (Number(a.friction) || 0), 0),
      deepWork:
        serverStats?.deepWork ??
        serverStats?.totalHours ??
        (serverStats?.deepWorkHours != null ? `${serverStats.deepWorkHours}h` : '—'),
    };
  }, [items, serverStats]);

  const filtered = useMemo(() => {
    let list = [...items];
    if (q.trim()) {
      const low = q.toLowerCase();
      list = list.filter(
        (a) =>
          (a.title || '').toLowerCase().includes(low) ||
          (a.code || '').toLowerCase().includes(low) ||
          (a.summary || '').toLowerCase().includes(low) ||
          (a.topic || '').toLowerCase().includes(low)
      );
    }
    if (status !== 'all') {
      list = list.filter((a) => {
        if (status === 'graded') return a.status === 'graded' || a.status === 'approved';
        if (status === 'active') return a.status === 'active' || a.status === 'open';
        if (status === 'review') return a.status === 'review' || a.status === 'submitted';
        return a.status === status;
      });
    }
    if (topic !== 'All') list = list.filter((a) => a.topic === topic);

    if (sort === 'newest') list.sort((a, b) => Number(b.ts || 0) - Number(a.ts || 0));
    else if (sort === 'oldest') list.sort((a, b) => Number(a.ts || 0) - Number(b.ts || 0));
    else if (sort === 'score') {
      list.sort((a, b) => (Number(b.score ?? b.progress) || 0) - (Number(a.score ?? a.progress) || 0));
    } else if (sort === 'steps') list.sort((a, b) => (Number(b.steps) || 0) - (Number(a.steps) || 0));
    return list;
  }, [items, q, status, topic, sort]);

  if (loading) {
    return (
      <div className="ph">
        <p style={{ padding: 16, fontSize: 13, color: 'var(--ink-2)' }}>กำลังโหลดประวัติการเรียนรู้…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="ph">
        <p style={{ padding: 16, fontSize: 13, color: 'var(--dead)' }}>{error}</p>
      </div>
    );
  }

  const ringCirc = 2 * Math.PI * 46;
  const ringOffset = ringCirc * (1 - stats.avg / 100);

  return (
    <div className="ph">
      <div className="ph-hero pot-enter" style={{ '--d': '80ms' }}>
        <div className="ph-hero__left">
          <span className="ph-kicker">
            <i />
            <IconHistory size={12} /> Learning History · {filtered.length}/{items.length}
          </span>
          <h2>ย้อนดูเส้นทางความคิด</h2>
          <p>ทุก friction ที่แก้ได้เพิ่ม depth — History ทำให้เห็นการเติบโตที่คะแนนเดียวบอกไม่ได้</p>
        </div>
        <div className="ph-hero__right">
          <div className="ph-ring" style={{ '--p': stats.avg }}>
            <svg viewBox="0 0 120 120" aria-hidden>
              <circle cx="60" cy="60" r="46" className="ph-ring__track" />
              <circle
                cx="60"
                cy="60"
                r="46"
                className="ph-ring__val"
                style={{ '--to': `${ringOffset}` }}
              />
            </svg>
            <span className="ph-ring__read">
              <b>{stats.avg}</b>
              <em>%</em>
              <small>avg depth</small>
            </span>
          </div>
          <div className="ph-hero__meta">
            <span>
              <b>{stats.steps}</b> steps
            </span>
            <span>
              <b>{stats.friction}</b> frictions
            </span>
            <span>
              <b>{stats.deepWork}</b> deep work
            </span>
          </div>
        </div>
      </div>

      <div className="ph-filter pot-enter" style={{ '--d': '140ms' }}>
        <div className="ph-search">
          <IconSearch size={14} />
          <input
            placeholder="Search title, code, topic…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          {q && (
            <button type="button" className="ph-clear" onClick={() => setQ('')}>
              <IconChevron size={12} style={{ transform: 'rotate(90deg)' }} />
            </button>
          )}
        </div>
        <div className="ph-chips">
          {['all', 'graded', 'active', 'review', 'todo'].map((k) => (
            <button
              type="button"
              key={k}
              className={`ph-chip ${status === k ? 'is-on' : ''}`}
              onClick={() => setStatus(k)}
              data-tone={STATUS[k]?.tone || 'idle'}
            >
              {k === 'all' ? 'All' : STATUS[k].label}
            </button>
          ))}
        </div>
        <div className="ph-chips ph-chips--topic">
          {topics.map((t) => (
            <button
              type="button"
              key={t}
              className={`ph-chip ph-chip--sm ${topic === t ? 'is-on' : ''}`}
              onClick={() => setTopic(t)}
            >
              {t === 'All' ? 'All Topics' : t}
            </button>
          ))}
        </div>
        <div className="ph-filter__right">
          <label className="ph-select">
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="score">Highest score</option>
              <option value="steps">Most steps</option>
            </select>
            <IconChevron size={14} />
          </label>
          <div className="ph-view">
            <button
              type="button"
              className={view === 'timeline' ? 'is-on' : ''}
              onClick={() => setView('timeline')}
            >
              <IconHistory size={13} /> Timeline
            </button>
            <button
              type="button"
              className={view === 'grid' ? 'is-on' : ''}
              onClick={() => setView('grid')}
            >
              <IconRoute size={13} /> Grid
            </button>
          </div>
        </div>
      </div>

      <div className={`ph-content ${view === 'grid' ? 'is-grid' : ''}`}>
        {view === 'timeline' && (
          <div className="ph-rail" aria-hidden>
            <div className="ph-rail__line" />
            <div className="ph-rail__glow" />
          </div>
        )}
        <div className={view === 'timeline' ? 'ph-list' : 'ph-grid'}>
          {filtered.length === 0 ? (
            <div className="ph-empty pot-enter" style={{ '--d': '200ms' }}>
              <span className="ph-empty__icon">
                <IconSearch size={20} />
              </span>
              <h3>No matching history</h3>
              <p>
                Try clearing filters — “{q}” · {status} · {topic}
              </p>
              <button
                type="button"
                className="pot-ghost-btn"
                onClick={() => {
                  setQ('');
                  setStatus('all');
                  setTopic('All');
                }}
              >
                Clear filters
              </button>
            </div>
          ) : (
            filtered.map((a, idx) => {
              const st = STATUS[a.status] || STATUS.todo;
              const isOpen = openId === a.id;
              const timeline = Array.isArray(a.timeline) ? a.timeline : [];
              const criteria = Array.isArray(a.criteria) ? a.criteria : [];
              const progressPct = Math.max(0, Math.min(100, Number(a.progress) || 0));

              return (
                <div
                  key={a.id}
                  className={`ph-card pot-enter ${isOpen ? 'is-open' : ''}`}
                  style={{ '--d': `${180 + idx * 70}ms` }}
                  data-tone={st.tone}
                >
                  {view === 'timeline' && <span className="ph-dot" data-tone={st.tone} />}
                  <button
                    type="button"
                    className="ph-card__head"
                    onClick={() => setOpenId(isOpen ? null : a.id)}
                    aria-expanded={isOpen}
                  >
                    <span className="ph-code" data-tone={st.tone}>
                      {a.code}
                    </span>
                    <span className="ph-main">
                      <span className="ph-title">
                        {a.title} {a.topic && <em>{a.topic}</em>}
                      </span>
                      <span className="ph-meta">
                        {a.dateLabel || a.due || '—'} · {a.rounds || '0 / 3'} rounds · {a.steps ?? 0} steps ·{' '}
                        {a.duration || '—'}
                      </span>
                    </span>
                    <span className="ph-status" data-tone={st.tone}>
                      {a.status === 'graded' || a.status === 'approved' ? (
                        <IconCheck size={11} />
                      ) : a.status === 'active' || a.status === 'open' ? (
                        <IconRoute size={11} />
                      ) : a.status === 'review' || a.status === 'submitted' ? (
                        <IconTimer size={11} />
                      ) : (
                        <IconAlert size={11} />
                      )}
                      {st.label}
                    </span>
                    <span className="ph-score">
                      {a.score ?? progressPct}
                      <i>{a.score != null ? 'score' : '%'}</i>
                    </span>
                    <IconChevron size={16} className={isOpen ? 'ph-chev ph-chev--open' : 'ph-chev'} />
                  </button>
                  <div className="ph-bar" style={{ '--w': `${progressPct}%` }}>
                    <i />
                  </div>
                  <div className="ph-detail" data-open={isOpen}>
                    <div className="ph-detail__inner">
                      <p className="ph-summary">{a.summary || '—'}</p>
                      <div className="ph-badges">
                        <span>
                          <IconRoute size={11} /> Depth {a.depth ?? 0}
                        </span>
                        <span>
                          <IconShield size={11} /> {a.friction ?? 0} frictions
                        </span>
                        <span>
                          <IconSpark size={11} /> {a.ai ?? a.aiTurns ?? 0} AI turns
                        </span>
                      </div>
                      {timeline.length > 0 && (
                        <div className="ph-tl">
                          {timeline.map((t, i) => (
                            <div
                              key={i}
                              className={`ph-tl__row ph-tl__row--${t.tone || 'start'} ${
                                t.friction ? 'is-friction' : ''
                              }`}
                            >
                              <span className="ph-tl__time">{t.t || t.time || '—'}</span>
                              <span className="ph-tl__dot" />
                              <span className="ph-tl__body">
                                <b>{t.title}</b>
                                <span>{t.desc}</span>
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                      {criteria.length > 0 && (
                        <ul className="ph-criteria">
                          {criteria.map((c, i) => {
                            const weight = Number(c.weight) || 100;
                            const pct = c.score == null ? 0 : Math.round((c.score / weight) * 100);
                            return (
                              <li key={`${i}-${c.label}`} style={{ '--w': `${pct}%`, '--d': `${120 + i * 70}ms` }}>
                                <span className="ph-crit__label">{c.label}</span>
                                <span className="ph-crit__val">
                                  {c.score == null ? `— / ${weight}` : `${c.score} / ${weight}`}
                                </span>
                                <span className="ph-crit__bar">
                                  <i />
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                      <div className="ph-actions">
                        <span className="ph-updated">
                          {a.updated || '—'} · due {a.due || '—'}
                        </span>
                        <button
                          type="button"
                          className="pot-ghost-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenCanvas?.(a.id);
                          }}
                        >
                          Open canvas
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
