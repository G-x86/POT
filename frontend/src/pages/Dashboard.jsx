import React, { useEffect, useMemo, useRef, useState } from 'react';
import Mascot from '../components/Mascot.jsx';
import Icon from '../components/dashboard/Icon.jsx';
import SkillRadar from '../components/dashboard/SkillRadar.jsx';
import TrendChart from '../components/dashboard/TrendChart.jsx';
import { VaultArt, TargetArt } from '../components/dashboard/Illustrations.jsx';
import { fetchDashboard } from '../services/dashboardApi.js';
import './Dashboard.css';

/* ── ตัวช่วยจัดรูปแบบ ───────────────────────────────────── */

const thDate = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: '2-digit' });
const thTime = new Intl.DateTimeFormat('th-TH', { hour: '2-digit', minute: '2-digit' });
const num = new Intl.NumberFormat('th-TH');

/** ป้ายชื่อโหมดที่ใช้ทั้งในรายการเซสชันและปุ่มเลือกความยาก */
const MODE_LABEL = { chill: 'Chill', normal: 'Normal', boss: 'Boss Fight' };
const MODE_ICON = { chill: 'leaf', normal: 'star', boss: 'fire' };
const SESSION_ICON = { interview: 'interview', group: 'group', pitch: 'pitch' };

const RANGES = [30, 14, 7];

const TABS = [
  { key: 'home', label: 'หน้าหลัก', icon: 'home' },
  { key: 'scenario', label: 'สถานการณ์', icon: 'flag' },
  { key: 'quests', label: 'ภารกิจ', icon: 'medal' },
  { key: 'profile', label: 'โปรไฟล์', icon: 'user' },
];

/* ── หน้า Dashboard ────────────────────────────────────── */

export default function Dashboard({ onLogout, onOpenArena }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [live, setLive] = useState(false); // ปลุกอนิเมชันหลังข้อมูลมาถึง
  const [attempt, setAttempt] = useState(0); // เพิ่มค่าเพื่อสั่งโหลดใหม่

  const [range, setRange] = useState(RANGES[0]);
  const [mode, setMode] = useState(null);
  const [tab, setTab] = useState('home');
  const [toast, setToast] = useState('');
  const [showScenario, setShowScenario] = useState(false);

  const toastTimer = useRef(null);

  /* ยิงครั้งเดียวต่อการเข้าหน้า แล้วแจกข้อมูลให้ทุกการ์ดใช้ร่วมกัน */
  useEffect(() => {
    const controller = new AbortController();
    let alive = true;

    setError(null);
    setLive(false);

    fetchDashboard({ signal: controller.signal })
      .then((payload) => {
        if (!alive) return;
        setData(payload);
        setMode(payload.recommendation.defaultMode);
        // ติด is-live ในจังหวะเดียวกับที่การ์ดเข้า DOM แอนิเมชันจะเริ่มเองตอน paint แรก
        // (เลี่ยง requestAnimationFrame เพราะไม่ทำงานถ้าเปิดหน้าไว้ในแท็บพื้นหลัง)
        setLive(true);
      })
      .catch((err) => {
        if (!alive || err.code === 'ABORTED') return;
        setError(err.message);
      });

    return () => {
      alive = false;
      controller.abort();
    };
  }, [attempt]);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  /* ล็อคสกอลล์ + ปิดด้วย Esc เมื่อ popup สถานการณ์เปิด */
  useEffect(() => {
    if (!showScenario) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') setShowScenario(false); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [showScenario]);

  function flash(message) {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2600);
  }

  /* กรองช่วงเวลาจากข้อมูลก้อนเดิม ไม่ต้องยิง API ซ้ำ */
  const series = useMemo(() => {
    if (!data) return [];
    const all = data.growth.series;
    const last = new Date(all.at(-1).date);
    const from = new Date(last);
    from.setDate(from.getDate() - range);
    const window = all.filter((p) => new Date(p.date) >= from);
    return window.length >= 2 ? window : all.slice(-2);
  }, [data, range]);

  if (error) return <ErrorState message={error} onRetry={() => setAttempt((n) => n + 1)} />;
  if (!data) return <LoadingState />;

  const { user, stats, skills, growth, vault, sessions, recommendation, quests, notifications } = data;
  const expPercent = Math.round((user.exp.current / user.exp.next) * 100);
  const chosenMode = recommendation.modes.find((m) => m.key === mode) ?? recommendation.modes[0];

  return (
    <div className={`dash${live ? ' is-live' : ''}`}>
      <div className="dash__glow" aria-hidden="true" />

      <div className="dash__col">
        {/* ── หัวเรื่อง ─────────────────────────────── */}
        <header className="topbar" style={{ '--d': '.02s' }}>
          <div className="topbar__brand">
            <svg className="topbar__mark" viewBox="0 0 72 84" fill="none" aria-hidden="true">
              <path d="M36 6 20 40h32L36 6Z" stroke="#F0531C" strokeWidth="4.5" strokeLinejoin="round" />
              <path d="M14 50h44M10 60h52M6 70h60M12 78h48" stroke="#F0531C" strokeWidth="4.5" strokeLinecap="round" />
              <path d="M36 20v22" stroke="#FF9A55" strokeWidth="4.5" strokeLinecap="round" />
            </svg>
            <div className="topbar__type">
              <h1 className="topbar__title">AI Social Reflex<br />&amp; Dialogue Lab</h1>
              <p className="topbar__sub">SUT HACKATHON 2026</p>
            </div>
          </div>

          <div className="topbar__tools">
            <button type="button" className="iconbtn" onClick={() => flash(`มีการแจ้งเตือนใหม่ ${notifications} รายการ`)}>
              <Icon name="bell" />
              {notifications > 0 && <span className="iconbtn__dot" />}
              <span className="sr-only">การแจ้งเตือน</span>
            </button>
            <button type="button" className="iconbtn iconbtn--solid" onClick={onLogout}>
              <Icon name="exit" />
              <span className="sr-only">ออกจากระบบ</span>
            </button>
          </div>
        </header>
  {/* ── สถานการณ์ที่แนะนำ ──────────────────────── */}
        {/* <section className="card next" style={{ '--d': '.38s' }}>
          <NextScenarioContent
            recommendation={recommendation}
            mode={mode}
            setMode={setMode}
            stats={stats}
            chosenMode={chosenMode}
            onStart={() => flash(`เปิดสถานการณ์ระดับ ${chosenMode.name} แล้ว`)}
          />
        </section> */}
        {/* ── การ์ดโปรไฟล์ ───────────────────────────── */}
        <section className="card profile" style={{ '--d': '.08s' }}>
          <div className="profile__head">
            <div className="avatar">
              <Mascot className="avatar__bot" />
            </div>

            <div className="profile__id">
              <p className="profile__level">Level {user.level}</p>
              <h2 className="profile__rank">{user.rank}</h2>
              <p className="profile__who">
                {user.displayName}
                {user.studentId && <span className="profile__sid">{user.studentId}</span>}
              </p>

              <div className="exp">
                <span className="exp__label">EXP</span>
                <div className="exp__track">
                  <span className="exp__fill" style={{ '--pct': `${expPercent}%` }} />
                </div>
                <span className="exp__value">{num.format(user.exp.current)} / {num.format(user.exp.next)}</span>
              </div>
            </div>

            <button type="button" className="quests" onClick={() => flash(`ภารกิจวันนี้ทำแล้ว ${quests.done} จาก ${quests.total}`)}>
              <Icon name="quest" />
              <span className="quests__text">ภารกิจวันนี้</span>
              <span className="quests__count">{quests.done}/{quests.total}</span>
            </button>
          </div>

          <dl className="tiles">
            <Tile icon="flame" tone="flame" value={stats.streakDays} label="Day Streak" />
            <Tile icon="spark" tone="amber" value={num.format(stats.reflexPoints)} label="Reflex Points" />
            <Tile icon="shield" tone="jade" value={stats.badges} label="Badges" />
          </dl>
        </section>

        {/* ── ทักษะการสื่อสาร ────────────────────────── */}
        <section className="card skills" style={{ '--d': '.14s' }}>
          <CardHead icon="chart" title="ทักษะการสื่อสาร (ภาพรวม)" action="ดูรายละเอียด" onAction={() => flash('รายละเอียดทักษะจะเปิดในหน้าพัฒนาการ')} />

          <div className="skills__body">
            <SkillRadar skills={skills} />

            <ul className="meters">
              {skills.map((skill, i) => (
                <li key={skill.key} className="meter" data-skill={skill.key} style={{ '--d': `${0.34 + i * 0.07}s` }}>
                  <span className="meter__chip"><Icon name={['bolt', 'chat', 'craft', 'guard'][i]} /></span>
                  <span className="meter__name">{skill.label}</span>
                  <span className="meter__score">{skill.score} <em>/ 100</em></span>
                  <span className="meter__track">
                    <span className="meter__fill" style={{ '--pct': `${skill.score}%` }} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── พัฒนาการ + คลังคำตอบ ───────────────────── */}
        <div className="pair">
          <section className="card growth" style={{ '--d': '.20s' }}>
            <div className="cardhead">
              <h3 className="cardhead__title"><Icon name="trend" /> Growth &amp; Progress</h3>
              <label className="rangepick">
                <select
                  value={range}
                  onChange={(e) => setRange(Number(e.target.value))}
                  aria-label="ช่วงเวลาที่แสดงบนกราฟ"
                >
                  {RANGES.map((r) => (
                    <option key={r} value={r}>{r} วัน</option>
                  ))}
                </select>
                <Icon name="caret" />
              </label>
            </div>

            <TrendChart key={range} series={series} />

            <p className="growth__note">
              <Icon name="rise" />
              ดีขึ้น {growth.changePercent}% จากเดือนที่ผ่านมา
            </p>
          </section>

          <section className="card vault" style={{ '--d': '.26s' }}>
            <h3 className="cardhead__title"><Icon name="vault" /> Buffer Vault</h3>
            <VaultArt />
            <p className="vault__copy">
              เก็บคำตอบที่ AI ช่วยขัดเกลาไว้แล้ว <b>{vault.savedAnswers} ชุด</b> หยิบมาอ่านทวนก่อนลงสนามจริงได้ทุกเมื่อ
            </p>
            <button type="button" className="ghostbtn" onClick={() => flash('คลังคำตอบจะเปิดในเวอร์ชันถัดไป')}>
              ดูคำตอบของฉัน <Icon name="chevron" />
            </button>
          </section>
        </div>

        {/* ── เซสชันล่าสุด ───────────────────────────── */}
        <section className="card recent" style={{ '--d': '.32s' }}>
          <CardHead icon="clock" title="Recent Practice Sessions" action="ดูทั้งหมด" onAction={() => flash('ประวัติทั้งหมดจะเปิดในหน้าพัฒนาการ')} />

          <ul className="sessions">
            {sessions.map((s) => {
              const at = new Date(s.playedAt);
              const up = s.delta >= 0;
              return (
                <li key={s.id} className="session">
                  <span className={`session__icon session__icon--${s.mode}`}><Icon name={SESSION_ICON[s.type]} /></span>

                  <div className="session__main">
                    <p className="session__title">
                      {s.title}
                      <span className={`tagmode tagmode--${s.mode}`}>{MODE_LABEL[s.mode]}</span>
                    </p>
                    <p className="session__meta">{thDate.format(at)} · {thTime.format(at)} น.</p>
                  </div>

                  <div className="session__score">
                    <span className="session__scorelabel">Score</span>
                    <b>{s.score}</b><em>/100</em>
                  </div>

                  <p className={`session__delta${up ? ' is-up' : ' is-down'}`}>
                    <Icon name={up ? 'rise' : 'fall'} />
                    {up ? `ดีขึ้น ${s.delta}` : `ควรพัฒนา ${s.delta}`}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>

      
      </div>

      {/* ── แถบเมนูล่าง ──────────────────────────────── */}
      <nav className="tabbar" aria-label="เมนูหลัก">
        {TABS.slice(0, 2).map((t) => (
          <button
            key={t.key}
            type="button"
            className={`tabbar__btn${tab === t.key ? ' is-on' : ''}`}
            onClick={() => {
              setTab(t.key);
              if (t.key === 'scenario' && onOpenArena) {
                onOpenArena();
                return;
              }
              if (t.key !== 'home') flash(`หน้า${t.label}จะเปิดในเวอร์ชันถัดไป`);
            }}
            aria-current={tab === t.key ? 'page' : undefined}
          >
            <Icon name={t.icon} />
            <span>{t.label}</span>
          </button>
        ))}

        <button
          type="button"
          className="tabbar__play"
          aria-label="เล่น"
          onClick={() => (onOpenArena ? onOpenArena() : setShowScenario(true))}
        >
          <Icon name="play" />
        </button>

        {TABS.slice(2).map((t) => (
          <button
            key={t.key}
            type="button"
            className={`tabbar__btn${tab === t.key ? ' is-on' : ''}`}
            onClick={() => {
              setTab(t.key);
              if (t.key !== 'home') flash(`หน้า${t.label}จะเปิดในเวอร์ชันถัดไป`);
            }}
            aria-current={tab === t.key ? 'page' : undefined}
          >
            <Icon name={t.icon} />
            <span>{t.label}</span>
          </button>
        ))}
      </nav>

      {showScenario && (
        <div
          className="scenario-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="สถานการณ์ที่ควรฝึกต่อ"
          onClick={() => setShowScenario(false)}
        >
          <div
            className="scenario-modal card next"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="scenario-modal__close"
              aria-label="ปิด"
              onClick={() => setShowScenario(false)}
            >
              <span aria-hidden="true">×</span>
            </button>
            <NextScenarioContent
              recommendation={recommendation}
              mode={mode}
              setMode={setMode}
              stats={stats}
              chosenMode={chosenMode}
              onStart={() => {
                flash(`เปิดสถานการณ์ระดับ ${chosenMode.name} แล้ว`);
                setShowScenario(false);
              }}
            />
          </div>
        </div>
      )}

      <p className={`dashtoast${toast ? ' is-on' : ''}`} role="status">{toast}</p>
    </div>
  );
}

function NextScenarioContent({ recommendation, mode, setMode, stats, chosenMode, onStart }) {
  return (
    <>
      <div className="next__brief">
        <TargetArt />
        <div className="next__copy">
          <p className="next__eyebrow">สถานการณ์ที่ควรฝึกต่อ</p>
          <h3 className="next__title">{recommendation.title}</h3>
          <p className="next__desc">{recommendation.summary}</p>
          <p className="next__reason"><Icon name="bolt" />{recommendation.reason}</p>
        </div>
      </div>

      <div className="modes" role="group" aria-label="เลือกระดับความยาก">
        {recommendation.modes.map((m) => (
          <button
            key={m.key}
            type="button"
            className={`modebtn modebtn--${m.key}${mode === m.key ? ' is-on' : ''}`}
            onClick={() => setMode(m.key)}
            aria-pressed={mode === m.key}
          >
            <Icon name={MODE_ICON[m.key]} />
            <span className="modebtn__name">{m.name}</span>
            <span className="modebtn__caption">{m.caption}</span>
          </button>
        ))}
      </div>

      <button type="button" className="startbtn" onClick={onStart}>
        <span className="startbtn__main">เริ่มฝึกระดับ {chosenMode.name}</span>
        <span className="startbtn__sub">ใช้ {recommendation.costPoints} Reflex Points · เหลือ {num.format(stats.reflexPoints - recommendation.costPoints)}</span>
      </button>
    </>
  );
}

/* ── ชิ้นส่วนย่อยที่ใช้ซ้ำในหน้านี้ ─────────────────────── */

function CardHead({ icon, title, action, onAction }) {
  return (
    <div className="cardhead">
      <h3 className="cardhead__title"><Icon name={icon} /> {title}</h3>
      <button type="button" className="linkbtn" onClick={onAction}>
        {action} <Icon name="chevron" />
      </button>
    </div>
  );
}

function Tile({ icon, tone, value, label }) {
  return (
    <div className={`tile tile--${tone}`}>
      <dt className="tile__label"><Icon name={icon} />{label}</dt>
      <dd className="tile__value">{value}</dd>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="dash dash--busy">
      <div className="dash__col">
        <div className="skeleton skeleton--bar" />
        <div className="skeleton skeleton--hero" />
        <div className="skeleton skeleton--wide" />
        <div className="skeleton skeleton--wide" />
        <p className="dash__loading" role="status">กำลังโหลดข้อมูลของคุณ…</p>
      </div>
    </div>
  );
}

function ErrorState({ message, onRetry }) {
  return (
    <div className="dash dash--busy">
      <div className="dash__col">
        <div className="card empty">
          <span className="empty__mark"><Icon name="info" /></span>
          <h2 className="empty__title">ยังโหลดข้อมูลไม่ได้</h2>
          <p className="empty__text">{message}</p>
          <button type="button" className="startbtn" onClick={onRetry}>
            <span className="startbtn__main">ลองโหลดอีกครั้ง</span>
          </button>
        </div>
      </div>
    </div>
  );
}
