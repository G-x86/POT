import React from 'react';
import Icon from '../dashboard/Icon.jsx';

const DIFFICULTY = [
  {
    key: 'chill',
    name: 'Chill',
    subtitle: 'Safe Exploration',
    icon: 'leaf',
    artIcon: 'leaf',
    color: '#22A06B',
    bg: 'linear-gradient(180deg,#f0faf4 0%,#e6f5ec 100%)',
    desc: 'สภาพแวดล้อมผ่อนคลาย\nเหมาะสำหรับฝึกพื้นฐาน',
    dots: 2,
    footer: 'ความเสี่ยงต่ำ • ปลอดภัย',
    costNote: 'ใช้ 10 Reflex Points',
    costSub: 'ได้รับน้อยลง',
    xp: '+50~120 XP',
  },
  {
    key: 'normal',
    name: 'Normal',
    subtitle: 'Real Simulation',
    icon: 'star',
    artIcon: 'ai',
    color: '#F0531C',
    bg: 'linear-gradient(180deg,#fff7ed 0%,#ffe9d5 100%)',
    desc: 'จำลองสถานการณ์จริง\nสมดุล ท้าทายกำลังดี',
    dots: 3,
    footer: null,
    recommended: true,
  },
  {
    key: 'boss',
    name: 'Boss Fight',
    subtitle: 'Stress & Pressure Test',
    icon: 'fire',
    artIcon: 'fire',
    color: '#C0392B',
    bg: 'linear-gradient(180deg,#fff1f0 0%,#ffe0dc 100%)',
    desc: 'ความกดดันสูงสุด\nท้าทายขีดจำกัดของคุณ',
    dots: 3,
    footer: 'ความเสี่ยงสูง • กดดัน',
    bonus: 'Reward Bonus +20% XP',
  },
];

/**
 * DifficultySheet — Bottom Sheet เลือกระดับความท้าทาย ไม่มี emoji ใช้ Icon ล้วน
 */
export default function DifficultySheet({ mode, setMode, onEnter, arena }) {
  const chosen = DIFFICULTY.find((d) => d.key === mode) ?? DIFFICULTY[1];
  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label="เลือกระดับความท้าทาย">
      <div className="sheet__handle" aria-hidden="true" />
      <div className="sheet__head">
        <h3>
          <span className="sheet__target"><Icon name="target" /></span> เลือกระดับความท้าทาย{' '}
          <button type="button" className="sheet__info" aria-label="ข้อมูล">
            <Icon name="info" />
          </button>
        </h3>
        <span className="sheet__recommend">
          แนะนำสำหรับคุณ: Normal <Icon name="star" />
        </span>
      </div>

      <div className="sheet__grid">
        {DIFFICULTY.map((d, idx) => (
          <button
            key={d.key}
            type="button"
            className={`sheet-card sheet-card--${d.key}${mode === d.key ? ' is-on' : ''}${d.recommended ? ' is-rec' : ''}`}
            style={{ '--d': `${0.1 + idx * 0.08}s` }}
            onClick={() => setMode(d.key)}
            aria-pressed={mode === d.key}
          >
            {d.recommended && <span className="sheet-card__rec">แนะนำ</span>}
            <span className="sheet-card__icon" style={{ '--c': d.color }}>
              <Icon name={d.icon} />
            </span>
            <b className="sheet-card__name" style={{ color: d.color }}>
              {d.name}
            </b>
            <span className="sheet-card__sub">{d.subtitle}</span>
            <div className="sheet-card__art" style={{ background: d.bg }}>
              <Icon name={d.artIcon} className="sheet-card__artIcon" />
            </div>
            <p className="sheet-card__desc">{d.desc}</p>
            <span className="sheet-card__dots" aria-hidden="true">
              {Array.from({ length: 3 }).map((_, k) => (
                <i key={k} className={k < d.dots ? 'is-on' : ''} />
              ))}
            </span>
            {d.footer ? (
              <span className="sheet-card__footer">{d.footer}</span>
            ) : (
              <span className="sheet-card__footer sheet-card__footer--empty" aria-hidden="true">
                &nbsp;
              </span>
            )}
            {d.bonus && (
              <span className="sheet-card__bonus">
                {d.bonus} <Icon name="star" />
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="sheet__action">
        <div className="sheet__cost">
          <Icon name="coin" className="sheet__costIcon" />
          <span>
            <b>{chosen.costNote ?? 'ใช้ 10 Reflex Points'}</b>
            <em>{chosen.costSub ?? ''}</em>
          </span>
        </div>
        <div className="sheet__xp">
          <span>คาดว่าจะได้รับ</span>
          <b>
            {chosen.xp ?? '+50~120 XP'} <Icon name="coin" className="sheet__xpIcon" />
          </b>
        </div>
        <button type="button" className="sheet__cta" onClick={() => onEnter?.(arena, mode)}>
          เข้าสู่ห้องสัมภาษณ์ <Icon name="chevron" />
        </button>
      </div>
    </div>
  );
}

export { DIFFICULTY };
