import React, { useEffect, useMemo, useRef, useState } from 'react';
import Mascot from '../components/Mascot.jsx';
import Icon from '../components/dashboard/Icon.jsx';
import { ARENA_CATEGORIES, fetchArenas } from '../services/arenaApi.js';
import './ArenaSelection.css';

const CATEGORY_ICON = {
  all: 'apps',
  coop: 'briefcase',
  pitch: 'presentation',
  crisis: 'crisis',
};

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
    bonus: null,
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
    costNote: 'ใช้ 10 Reflex Points',
    costSub: 'ได้รับตามปกติ',
    xp: '+50~120 XP',
    bonus: null,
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
    costNote: 'ใช้ 10 Reflex Points',
    costSub: 'รางวัลพิเศษ',
    xp: '+50~120 XP',
    bonus: 'Reward Bonus +20% XP',
  },
];

const COVER_ICON = {
  1: 'briefcase',
  2: 'presentation',
  3: 'crisis',
  4: 'group',
};

const COVER_LABEL = { 1: 'Tech Lead', 2: 'OVERVIEW', 3: 'CRISIS', 4: 'HR' };

/** ไล่ตัวเลขขึ้นจาก 0 ให้แต้มดูมีน้ำหนักตอนข้อมูลมาถึง */
function useCountUp(target, duration = 900) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!target) return setValue(0);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setValue(target);
    let raf = 0;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      setValue(Math.round(target * (1 - (1 - t) ** 3)));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

export default function ArenaSelection({ onBack, onEnter }) {
  const [category, setCategory] = useState('all');
  const [selectedArena, setSelectedArena] = useState(null);
  const [mode, setMode] = useState('normal');
  const [sheet, setSheet] = useState('closed'); // closed | open | closing
  const [live, setLive] = useState(false);

  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const closeTimer = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    setError('');
    fetchArenas({ signal: controller.signal })
      .then((payload) => {
        if (controller.signal.aborted) return;
        setData(payload);
        setStatus('ready');
      })
      .catch((err) => {
        if (controller.signal.aborted || err.code === 'ABORTED') return;
        setError(err.message || 'โหลดสนามไม่สำเร็จ');
        setStatus('error');
      });
    return () => controller.abort();
  }, [reloadKey]);

  useEffect(() => {
    const t = setTimeout(() => setLive(true), 30);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => () => clearTimeout(closeTimer.current), []);

  // ล็อกการเลื่อนพื้นหลังตอนเปิดแผ่นเลือกระดับ
  useEffect(() => {
    if (sheet === 'closed') return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onEsc = (e) => e.key === 'Escape' && closeSheet();
    window.addEventListener('keydown', onEsc);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onEsc);
    };
  }, [sheet]);

  const categories = data?.categories ?? ARENA_CATEGORIES;
  const arenas = useMemo(() => data?.arenas ?? [], [data]);
  const filtered = useMemo(
    () => (category === 'all' ? arenas : arenas.filter((a) => a.category === category)),
    [arenas, category]
  );
  const points = useCountUp(data?.reflexPoints ?? 0);

  /** ปิดแผ่นแบบมีจังหวะเลื่อนลง แทนการหายวับ */
  function closeSheet() {
    setSheet((s) => (s === 'open' ? 'closing' : s));
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setSheet('closed'), 320);
  }

  function handleArenaClick(arena) {
    if (arena.locked) return;
    setSelectedArena(arena);
    clearTimeout(closeTimer.current);
    setSheet('open');
  }

  const chosenDifficulty = DIFFICULTY.find((d) => d.key === mode) ?? DIFFICULTY[1];

  return (
    <div className={`arena${live ? ' is-live' : ''}`}>
      <div className="arena__glow" aria-hidden="true" />

      <div className="arena__col">
        {/* Header */}
        <header className="arena-header" style={{ '--d': '.05s' }}>
          <button type="button" className="arena-back" aria-label="ย้อนกลับ" onClick={onBack}>
            <Icon name="back" />
          </button>
          <div className="arena-header__title">
            <h1>
              เลือกสนามประลองทักษะ <Icon name="spark" className="arena-spark" />
            </h1>
            <p>เลือกรอบที่ต้องการขัดเกลา<br />แล้วก้าวข้ามขีดจำกัดความประหม่าในพื้นที่ปลอดภัย</p>
          </div>
          <div className="arena-header__points">
            <Icon name="coin" className="arena-points__icon" />
            <b>{points.toLocaleString('th-TH')}</b>
            <span>Reflex Points</span>
            <button type="button" className="arena-points__add" aria-label="เพิ่ม">+</button>
          </div>
          <div className="arena-mascot" aria-hidden="true">
            <Mascot className="arena-mascot__bot" />
          </div>
        </header>

        {/* Filter chips */}
        <div className="arena-filters" role="tablist" aria-label="หมวดหมู่สนาม">
          {categories.map((cat, i) => (
            <button
              key={cat.key}
              type="button"
              role="tab"
              aria-selected={category === cat.key}
              className={`arena-chip${category === cat.key ? ' is-on' : ''}`}
              style={{ '--d': `${0.12 + i * 0.06}s` }}
              onClick={() => setCategory(cat.key)}
              disabled={status !== 'ready'}
            >
              <Icon name={CATEGORY_ICON[cat.key] ?? 'apps'} />
              {cat.label}
            </button>
          ))}
        </div>

        {/* Arena list — โหลด / ผิดพลาด / ว่าง / ข้อมูลจริง */}
        {status === 'loading' && (
          <div className="arena-list" aria-busy="true" aria-label="กำลังโหลดสนาม">
            {[0, 1, 2].map((i) => (
              <div key={i} className="arena-skel" style={{ '--d': `${i * 0.09}s` }}>
                <span className="arena-skel__cover" />
                <span className="arena-skel__main">
                  <i style={{ width: '62%' }} />
                  <i style={{ width: '90%' }} />
                  <i style={{ width: '44%' }} />
                </span>
                <span className="arena-skel__right" />
              </div>
            ))}
          </div>
        )}

        {status === 'error' && (
          <div className="arena-state arena-state--error" role="alert">
            <span className="arena-state__icon"><Icon name="info" /></span>
            <b>โหลดสนามไม่สำเร็จ</b>
            <p>{error}</p>
            <button type="button" className="arena-state__retry" onClick={() => setReloadKey((k) => k + 1)}>
              ลองใหม่
            </button>
          </div>
        )}

        {status === 'ready' && (
          <div className="arena-list" key={category}>
            {filtered.map((arena, i) => (
              <ArenaCard key={arena.id} arena={arena} index={i} onClick={() => handleArenaClick(arena)} />
            ))}
            {filtered.length === 0 && (
              <div className="arena-state">
                <span className="arena-state__icon"><Icon name="flag" /></span>
                <b>ยังไม่มีสนามในหมวดนี้</b>
                <p>ลองเลือกหมวดอื่น หรือกลับมาดูใหม่เมื่อมีสนามเพิ่ม</p>
                <button type="button" className="arena-state__retry" onClick={() => setCategory('all')}>
                  ดูทั้งหมด
                </button>
              </div>
            )}
          </div>
        )}

        <div className="arena-bottom-spacer" />
      </div>

      {/* Difficulty bottom sheet */}
      {sheet !== 'closed' && (
        <div className={`sheet-overlay${sheet === 'closing' ? ' is-closing' : ''}`} onClick={closeSheet}>
          <div
            className={`sheet${sheet === 'closing' ? ' closing' : ''}`}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="เลือกระดับความท้าทาย"
          >
            <div className="sheet__handle" aria-hidden="true" />
            <div className="sheet__head">
              <h3>
                <span className="sheet__target"><Icon name="target" /></span> เลือกระดับความท้าทาย{' '}
                <button type="button" className="sheet__info" aria-label="ข้อมูล"><Icon name="info" /></button>
              </h3>
              <span className="sheet__recommend">แนะนำสำหรับคุณ: Normal <Icon name="star" /></span>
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
                  <b className="sheet-card__name" style={{ color: d.color }}>{d.name}</b>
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
                    <span className="sheet-card__footer sheet-card__footer--empty" aria-hidden="true">&nbsp;</span>
                  )}
                  {d.bonus && <span className="sheet-card__bonus">{d.bonus} <Icon name="star" /></span>}
                </button>
              ))}
            </div>

            <div className="sheet__action">
              <div className="sheet__cost">
                <Icon name="coin" className="sheet__costIcon" />
                <span>
                  <b>{chosenDifficulty.costNote}</b>
                  <em>{chosenDifficulty.costSub}</em>
                </span>
              </div>
              <div className="sheet__xp">
                <span>คาดว่าจะได้รับ</span>
                <b>{chosenDifficulty.xp} <Icon name="coin" className="sheet__xpIcon" /></b>
              </div>
              <button
                type="button"
                className="sheet__cta"
                onClick={() => {
                  onEnter?.(selectedArena, mode);
                  closeSheet();
                }}
              >
                เข้าสู่ห้องสัมภาษณ์ <Icon name="chevron" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ArenaCard({ arena, index, onClick }) {
  const delay = `${0.06 + index * 0.09}s`;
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
          <span className="arena-card__coverLabel">{COVER_LABEL[arena.no] ?? 'ARENA'}</span>
        </div>
      </div>

      <div className="arena-card__main">
        <h3 className="arena-card__title">
          {arena.title} <Icon name="chevron" />
        </h3>
        <p className="arena-card__desc">{arena.desc}</p>

        <div className="arena-card__tags">
          {arena.tags.map((t) => (
            <span key={t.label} className={`tag tag--${t.tone}`}>
              {t.label}
            </span>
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
            <Icon key={k} name="star" className={k < Math.min(arena.level, 5) ? 'is-on' : ''} />
          ))}
        </span>
        <span className="arena-card__arrow">
          {arena.locked ? <Icon name="lock" /> : <Icon name="chevron" />}
        </span>
      </div>
    </button>
  );
}
