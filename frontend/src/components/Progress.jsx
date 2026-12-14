import React, { useEffect, useState } from 'react';
import { getStudentProgress } from '../lib/potApi.js';
import {
  IconChevron,
  IconRoute,
  IconShield,
  IconCheck,
  IconTrophy,
  IconAlert,
  IconTimer,
} from './PotIcons.jsx';
import './Progress.css';

const STATUS = {
  graded: { label: 'Graded', tone: 'ok', Icon: IconCheck },
  approved: { label: 'Approved', tone: 'ok', Icon: IconCheck },
  active: { label: 'In Progress', tone: 'brand', Icon: IconRoute },
  open: { label: 'Open', tone: 'brand', Icon: IconRoute },
  review: { label: 'Under Review', tone: 'warn', Icon: IconTimer },
  submitted: { label: 'Submitted', tone: 'warn', Icon: IconTimer },
  returned_for_revision: { label: 'Needs Revision', tone: 'warn', Icon: IconAlert },
  todo: { label: 'Not Started', tone: 'idle', Icon: IconAlert },
};

function Row({ item, index, open, onToggle, onOpen }) {
  const status = STATUS[item.status] ?? STATUS.todo;
  const { Icon } = status;
  const criteria = Array.isArray(item.criteria) ? item.criteria : [];
  const progressPct = Math.max(0, Math.min(100, Number(item.progress) || 0));

  return (
    <li
      className="pg-row pot-enter"
      data-tone={status.tone}
      style={{ '--d': `${240 + index * 80}ms` }}
    >
      <button
        type="button"
        className="pg-row-head"
        aria-expanded={open}
        onClick={onToggle}
      >
        <span className="pg-code">{item.code}</span>

        <span className="pg-main">
          <span className="pg-title">{item.title}</span>
          <span className="pg-meta">
            <span className="pg-meta-bit">{item.rounds || '0 / 3'} rounds</span>
            <span className="pg-dot" aria-hidden="true" />
            <span className="pg-meta-bit">{item.steps ?? 0} steps</span>
            <span className="pg-dot" aria-hidden="true" />
            <span className="pg-meta-bit">friction {item.friction ?? 0}</span>
            <span className="pg-dot" aria-hidden="true" />
            <span className="pg-meta-bit">due {item.due || '—'}</span>
          </span>
        </span>

        <span className="pg-side">
          <span className="pg-status">
            <Icon size={13} />
            {status.label}
          </span>
          <span className="pg-score">
            {item.score == null ? `${progressPct}%` : item.score}
            <i>{item.score == null ? 'progress' : 'score'}</i>
          </span>
        </span>

        <IconChevron
          size={17}
          className={open ? 'pg-chev pg-chev-open' : 'pg-chev'}
        />
      </button>

      <div className="pg-bar" style={{ '--w': `${progressPct}%`, '--d': `${420 + index * 80}ms` }}>
        <i />
      </div>

      <div className="pg-shell" data-open={open}>
        <div className="pg-detail">
          <p className="pg-summary">{item.summary || item.goal || '—'}</p>

          {criteria.length > 0 && (
            <ul className="pg-criteria">
              {criteria.map((c, i) => {
                const weight = Number(c.weight) || 100;
                const pct = c.score == null ? 0 : Math.round((c.score / weight) * 100);
                return (
                  <li key={`${i}-${c.label}`} style={{ '--w': `${pct}%`, '--d': `${120 + i * 90}ms` }}>
                    <span className="pg-crit-label">{c.label}</span>
                    <span className="pg-crit-value">
                      {c.score == null ? `— / ${weight}` : `${c.score} / ${weight}`}
                    </span>
                    <span className="pg-crit-bar">
                      <i />
                    </span>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="pg-actions">
            <span className="pg-updated">{item.updated || '—'}</span>
            <button type="button" className="pot-ghost-btn" onClick={() => onOpen(item.id)}>
              {item.status === 'active' || item.status === 'open'
                ? 'Continue in workspace'
                : 'Open thought canvas'}
            </button>
          </div>
        </div>
      </div>
    </li>
  );
}

export default function Progress({ courseId, onOpen }) {
  const [items, setItems] = useState([]);
  const [overviewRaw, setOverviewRaw] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [openId, setOpenId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    getStudentProgress({ courseId })
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res?.assignments)
          ? res.assignments
          : Array.isArray(res)
            ? res
            : [];
        setItems(list);
        setOverviewRaw(res?.overview || null);
        const firstActive = list.find((a) => a.status === 'active' || a.status === 'open') || list[0];
        setOpenId(firstActive?.id ?? null);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || 'โหลดข้อมูลความคืบหน้าไม่สำเร็จ');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [courseId]);

  if (loading) {
    return (
      <div className="pg-scroll">
        <p style={{ padding: 16, fontSize: 13, color: 'var(--ink-2)' }}>กำลังโหลดความคืบหน้า…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="pg-scroll">
        <p style={{ padding: 16, fontSize: 13, color: 'var(--dead)' }}>{error}</p>
      </div>
    );
  }

  const graded = items.filter((a) => a.status === 'graded' || a.status === 'approved');
  const computedAvg = graded.length
    ? Math.round(graded.reduce((s, a) => s + (Number(a.score) || 0), 0) / graded.length)
    : 0;

  const overview = Array.isArray(overviewRaw)
    ? overviewRaw.map((o) => ({
        ...o,
        Icon:
          o.id === 'done'
            ? IconCheck
            : o.id === 'steps'
              ? IconRoute
              : o.id === 'friction'
                ? IconShield
                : IconTrophy,
      }))
    : [
        {
          id: 'done',
          label: 'Completed',
          value: overviewRaw?.completed ?? `${graded.length} / ${items.length}`,
          Icon: IconCheck,
          tone: 'ok',
        },
        {
          id: 'steps',
          label: 'Reasoning Steps',
          value: overviewRaw?.steps ?? items.reduce((s, a) => s + (Number(a.steps) || 0), 0),
          Icon: IconRoute,
          tone: 'brand',
        },
        {
          id: 'friction',
          label: 'Friction Resolved',
          value: overviewRaw?.friction ?? items.reduce((s, a) => s + (Number(a.friction) || 0), 0),
          Icon: IconShield,
          tone: 'warn',
        },
        {
          id: 'avg',
          label: 'Average Score',
          value: overviewRaw?.avgScore ?? computedAvg,
          Icon: IconTrophy,
          tone: 'ok',
        },
      ];

  return (
    <div className="pg-scroll">
      <ul className="pg-overview">
        {overview.map((o, i) => {
          const Icon = o.Icon || IconCheck;
          return (
            <li
              key={o.id}
              className="pg-tile pot-enter"
              data-tone={o.tone || 'brand'}
              style={{ '--d': `${140 + i * 60}ms` }}
            >
              <span className="pg-tile-glyph">
                <Icon size={16} />
              </span>
              <span className="pg-tile-text">
                <span className="pg-tile-label">{o.label}</span>
                <span className="pg-tile-value">{o.value}</span>
              </span>
            </li>
          );
        })}
      </ul>

      {items.length === 0 ? (
        <p style={{ padding: 16, fontSize: 13, color: 'var(--ink-3)' }}>
          ยังไม่มีข้อมูลการบ้านในรายวิชานี้
        </p>
      ) : (
        <ul className="pg-list">
          {items.map((item, i) => (
            <Row
              key={item.id}
              item={item}
              index={i}
              open={openId === item.id}
              onToggle={() => setOpenId((id) => (id === item.id ? null : item.id))}
              onOpen={onOpen}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
