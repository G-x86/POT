import React, { useState } from 'react';
import { assignments } from '../data.js';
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

// tone drives the colour token set in Progress.css — one per assignment state
const STATUS = {
  graded: { label: 'Graded', tone: 'ok', Icon: IconCheck },
  active: { label: 'In Progress', tone: 'brand', Icon: IconRoute },
  review: { label: 'Under Review', tone: 'warn', Icon: IconTimer },
  todo: { label: 'Not Started', tone: 'idle', Icon: IconAlert },
};

const graded = assignments.filter((a) => a.status === 'graded');
const avgScore = graded.length
  ? Math.round(graded.reduce((s, a) => s + a.score, 0) / graded.length)
  : 0;

const overview = [
  {
    id: 'done',
    label: 'Completed',
    value: `${graded.length} / ${assignments.length}`,
    Icon: IconCheck,
    tone: 'ok',
  },
  {
    id: 'steps',
    label: 'Reasoning Steps',
    value: assignments.reduce((s, a) => s + a.steps, 0),
    Icon: IconRoute,
    tone: 'brand',
  },
  {
    id: 'friction',
    label: 'Friction Resolved',
    value: assignments.reduce((s, a) => s + a.friction, 0),
    Icon: IconShield,
    tone: 'warn',
  },
  { id: 'avg', label: 'Average Score', value: avgScore, Icon: IconTrophy, tone: 'ok' },
];

function Row({ item, index, open, onToggle, onOpen }) {
  const status = STATUS[item.status] ?? STATUS.todo;
  const { Icon } = status;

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
            <span className="pg-meta-bit">{item.rounds} rounds</span>
            <span className="pg-dot" aria-hidden="true" />
            <span className="pg-meta-bit">{item.steps} steps</span>
            <span className="pg-dot" aria-hidden="true" />
            <span className="pg-meta-bit">friction {item.friction}</span>
            <span className="pg-dot" aria-hidden="true" />
            <span className="pg-meta-bit">due {item.due}</span>
          </span>
        </span>

        <span className="pg-side">
          <span className="pg-status">
            <Icon size={13} />
            {status.label}
          </span>
          <span className="pg-score">
            {item.score == null ? `${item.progress}%` : item.score}
            <i>{item.score == null ? 'progress' : 'score'}</i>
          </span>
        </span>

        <IconChevron
          size={17}
          className={open ? 'pg-chev pg-chev-open' : 'pg-chev'}
        />
      </button>

      <div className="pg-bar" style={{ '--w': `${item.progress}%`, '--d': `${420 + index * 80}ms` }}>
        <i />
      </div>

      <div className="pg-shell" data-open={open}>
        <div className="pg-detail">
          <p className="pg-summary">{item.summary}</p>

          <ul className="pg-criteria">
            {item.criteria.map((c, i) => {
              const pct = c.score == null ? 0 : Math.round((c.score / c.weight) * 100);
              return (
                <li key={c.label} style={{ '--w': `${pct}%`, '--d': `${120 + i * 90}ms` }}>
                  <span className="pg-crit-label">{c.label}</span>
                  <span className="pg-crit-value">
                    {c.score == null ? `— / ${c.weight}` : `${c.score} / ${c.weight}`}
                  </span>
                  <span className="pg-crit-bar">
                    <i />
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="pg-actions">
            <span className="pg-updated">{item.updated}</span>
            <button type="button" className="pot-ghost-btn" onClick={() => onOpen(item.id)}>
              {item.status === 'active' ? 'Continue in workspace' : 'Open thought canvas'}
            </button>
          </div>
        </div>
      </div>
    </li>
  );
}

export default function Progress({ onOpen }) {
  const [openId, setOpenId] = useState(
    () => (assignments.find((a) => a.status === 'active') ?? assignments[0])?.id ?? null
  );

  return (
    <div className="pg-scroll">
      <ul className="pg-overview">
        {overview.map((o, i) => {
          const { Icon } = o;
          return (
            <li
              key={o.id}
              className="pg-tile pot-enter"
              data-tone={o.tone}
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

      <ul className="pg-list">
        {assignments.map((item, i) => (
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
    </div>
  );
}
