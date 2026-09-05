import React from 'react';
import Icon from '../dashboard/Icon.jsx';

const COVER_ICON = {
  1: 'briefcase',
  2: 'presentation',
  3: 'crisis',
  4: 'group',
};

/**
 * ArenaCard — ใช้ใน ArenaSelection.jsx
 * ไม่มี emoji ใช้ Icon เวกเตอร์ล้วน
 */
export default function ArenaCard({ arena, index, onClick }) {
  const delay = `${0.18 + index * 0.09}s`;
  return (
    <button
      type="button"
      className={`arena-card${arena.locked ? ' is-locked' : ''}`}
      style={{ '--d': delay }}
      onClick={onClick}
      disabled={arena.locked}
    >
      <div className="arena-card__left">
        <div className="arena-card__cover">
          <span className="arena-card__no">{arena.no}</span>
          {arena.hot && <span className="arena-card__hot">HOT</span>}
          {arena.newLabel && <span className="arena-card__new">NEW</span>}
          <span className="arena-card__illus" aria-hidden="true">
            <Icon name={COVER_ICON[arena.no] ?? 'interview'} className="arena-card__illusIcon" />
          </span>
          <span className="arena-card__coverLabel">
            {arena.no === 1 ? 'Tech Lead' : arena.no === 2 ? 'OVERVIEW' : arena.no === 3 ? 'CRISIS' : 'HR'}
          </span>
        </div>
      </div>

      <div className="arena-card__main">
        <h3 className="arena-card__title">
          {arena.title} <Icon name="chevron" />
        </h3>
        <p className="arena-card__desc">{arena.desc}</p>
        <div className="arena-card__tags">
          {arena.tags.map((t) => (
            <span key={t.label} className={`tag tag--${t.tone}`}>{t.label}</span>
          ))}
        </div>
        <div className="arena-card__stats">
          <span className="arena-card__clears">
            {arena.clears > 0 ? `${arena.clears} clears` : 'ยังไม่เคยเล่น'}
            {arena.best != null && (
              <>
                <i className="dot">•</i> Best <b>{arena.best}</b>/100
              </>
            )}
          </span>
          <span className="arena-card__bar" aria-hidden="true">
            <i style={{ width: arena.best ? `${arena.best}%` : '0%' }} />
          </span>
        </div>
      </div>

      <div className="arena-card__right">
        <span className={`arena-badge arena-badge--${arena.category}`}>
          <Icon name={arena.badge === 'ai' ? 'ai' : arena.badge} />
        </span>
        <span className="arena-level">Lv. {arena.level}</span>
        <span className="arena-stars" aria-hidden="true">
          {Array.from({ length: 5 }).map((_, k) => (
            <Icon key={k} name="star" className={k < (arena.level > 5 ? 5 : arena.level) - 1 ? 'is-on' : ''} />
          ))}
        </span>
        <span className="arena-card__arrow">
          {arena.locked ? <Icon name="lock" /> : <Icon name="chevron" />}
        </span>
      </div>
    </button>
  );
}
