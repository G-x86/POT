import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  IconBarChart2, IconBrain, IconCheckCircle, IconRefresh, IconFlag,
  IconDownload, IconInfo, IconArrowUp, IconArrowRight,
  IconSparkles, IconAlertTriangle, IconTrendingUp, IconClock, IconTarget,
  IconMessageCircle, IconLightbulb, IconClipboardList, IconLayers2, IconCalendar,
} from '../components/Icons.jsx'
import CohortTopBar from '../components/CohortTopBar.jsx'
import CohortSidebar from '../components/CohortSidebar.jsx'
import {
  cohort, scopeOptions, segmentOptions, kpis, depthTrend, depthBins, bandMeta,
  conceptRows, conceptCols, rubricBars, funnel, questionTypes, topQuestions,
  activityHours, timing, movers, takeaways, actions,
} from '../analytics.js'
import './Analytics.css'

/* Instructor-side analytics. Reads from analytics.js only — the page owns the
   presentation, the module owns the numbers, so a real API can replace one
   without touching the other.

   Chart discipline (see Analytics.css header): one filter row above everything,
   never two y-scales on one plot, hue follows the entity, sequential is one hue,
   and every chart carries a table twin for the values a mark can't spell out. */

const TONE = {
  brand: { c: '#F0531C', bg: '#FDECE4', l: '#FFD9BE' },
  green: { c: '#0E9F6B', bg: '#EAF7F0', l: '#C6E9D9' },
  blue:  { c: '#2563EB', bg: '#EFF6FF', l: '#BFDBFE' },
  red:   { c: '#E5484D', bg: '#FDEDEC', l: '#F8D2D0' },
  amber: { c: '#B45309', bg: '#FFFBEB', l: '#FDE68A' },
  slate: { c: '#4B5563', bg: '#F3F4F6', l: '#E5E7EB' },
}

const KPI_ICON = { brain: IconBrain, check: IconCheckCircle, refresh: IconRefresh, flag: IconFlag }

const TAKE_TONE = {
  good: { key: 'green', label: 'ไปได้ดี', Icon: IconTrendingUp },
  warn: { key: 'amber', label: 'ต้องจับตา', Icon: IconAlertTriangle },
  bad:  { key: 'red',   label: 'ต้องแก้',  Icon: IconFlag },
  info: { key: 'blue',  label: 'ข้อสังเกต', Icon: IconLightbulb },
}

/* Sequential ramp for the friction heatmap — one hue, light to dark.
   Index 0 is the "never encountered" neutral, kept off the hue entirely so it
   can't be misread as a low-but-real value. */
const HEAT = ['#FFF1E4', '#FFDFC4', '#FFC79B', '#FFA666', '#F97D2E', '#E5551A']
const HEAT_NONE = '#F7F5F1'
/* Ordinal ramp for the funnel — stages have a natural order, so a ramp is right. */
const FUNNEL_RAMP = ['#FFC79B', '#FFA666', '#F97D2E', '#E5551A', '#C93C0D']

const pct = (a, b) => Math.round((a / b) * 100)
const avatarFor = (name) => `https://i.pravatar.cc/100?img=${(name.charCodeAt(0) % 70) + 1}`

/* Keep a tooltip inside its card: flip it below the mark when the mark sits near
   the top of the plot, and anchor it to whichever edge it would otherwise cross. */
function tipStyle(leftPct, topPct) {
  const below = topPct < 24
  const x = leftPct > 78 ? '-100%' : leftPct < 22 ? '0%' : '-50%'
  return {
    left: `${leftPct}%`,
    top: `${topPct}%`,
    transform: `translate(${x}, ${below ? '0' : '-100%'})`,
    marginTop: below ? 14 : -12,
  }
}

function heatStep(v) {
  if (v <= 0) return -1
  if (v < 10) return 0
  if (v < 20) return 1
  if (v < 30) return 2
  if (v < 45) return 3
  if (v < 60) return 4
  return 5
}

/* ── shared shell ─────────────────────────────────────────────────────────── */

function Panel({ title, sub, span, delay = 0, table, children }) {
  const [view, setView] = useState('chart')
  return (
    <section className={`an-panel an-in ${span || ''}`} style={{ '--d': `${delay}ms` }}>
      <header className="an-panel__head">
        <div className="an-panel__text">
          <h3>{title}</h3>
          {sub && <p>{sub}</p>}
        </div>
        {table && (
          <div className="an-toggle" role="group" aria-label={`มุมมองของ ${title}`}>
            <button aria-pressed={view === 'chart'} onClick={() => setView('chart')}>
              <IconBarChart2 size={11} /> กราฟ
            </button>
            <button aria-pressed={view === 'table'} onClick={() => setView('table')}>
              <IconLayers2 size={11} /> ตาราง
            </button>
          </div>
        )}
      </header>
      <div className="an-panel__body">{view === 'table' && table ? table : children}</div>
    </section>
  )
}

function Delta({ value, goodWhenDown = false }) {
  const up = value > 0
  const good = goodWhenDown ? !up : up
  return (
    <span className={`an-delta ${good ? 'an-delta--up' : 'an-delta--down'}`}>
      <span style={{ display: 'inline-flex', transform: up ? 'none' : 'rotate(180deg)' }}>
        <IconArrowUp size={10} />
      </span>
      {up ? '+' : '−'}{Math.abs(value)}%
    </span>
  )
}

/* A sparkline is trend-shape only; the tile's own number carries the value. */
function Sparkline({ data, color }) {
  const w = 92, h = 26, p = 3
  const lo = Math.min(...data), hi = Math.max(...data)
  const span = hi - lo || 1
  const pts = data.map((v, i) => [
    p + (i * (w - p * 2)) / (data.length - 1),
    p + (1 - (v - lo) / span) * (h - p * 2),
  ])
  const d = pts.map((pt, i) => `${i ? 'L' : 'M'} ${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(' ')
  const last = pts[pts.length - 1]
  return (
    <svg className="an-kpi__spark" viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true">
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity=".85" />
      <circle cx={last[0]} cy={last[1]} r="3.5" fill={color} stroke="#fff" strokeWidth="2" />
    </svg>
  )
}

/* ── 1. depth trend ───────────────────────────────────────────────────────── */

function DepthTrend() {
  const [hover, setHover] = useState(null)
  const pts = depthTrend.points
  const W = 600, H = 250, L = 34, R = 14, T = 16, B = 40
  const lo = 40, hi = 95
  const x = (i) => L + (i * (W - L - R)) / (pts.length - 1)
  const y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B)
  const ticks = [40, 55, 70, 85]

  const line = pts.map((p, i) => `${i ? 'L' : 'M'} ${x(i)} ${y(p.avg)}`).join(' ')
  const band = [
    ...pts.map((p, i) => `${i ? 'L' : 'M'} ${x(i)} ${y(p.p75)}`),
    ...pts.slice().reverse().map((p, i) => `L ${x(pts.length - 1 - i)} ${y(p.p25)}`),
    'Z',
  ].join(' ')

  const h = hover === null ? null : pts[hover]

  return (
    <>
      <div className="an-plot" onMouseLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="แนวโน้ม Cognitive Depth รายงาน">
          {ticks.map((t) => (
            <g key={t}>
              <line className="an-grid-line" x1={L} x2={W - R} y1={y(t)} y2={y(t)} />
              <text className="an-axis-text" x={L - 8} y={y(t) + 4} textAnchor="end">{t}</text>
            </g>
          ))}

          {/* target is a threshold, not a gridline — dashed reads correctly here */}
          <line x1={L} x2={W - R} y1={y(depthTrend.target)} y2={y(depthTrend.target)}
            stroke="#0E9F6B" strokeWidth="1.5" strokeDasharray="5 5" opacity=".55" />
          <text className="an-axis-text" x={L + 6} y={y(depthTrend.target) - 7} textAnchor="start" fill="#0B7F55">
            เป้าหมายรายวิชา 70
          </text>

          <path d={band} fill="#F0531C" opacity=".10" />
          <path d={line} fill="none" stroke="#F0531C" strokeWidth="2.5"
            strokeLinecap="round" strokeLinejoin="round"
            style={{ strokeDasharray: 1400, strokeDashoffset: 1400, animation: 'an-draw 1s .15s cubic-bezier(.22,.68,.28,1) forwards' }} />

          {pts.map((p, i) => (
            <g key={p.code}>
              {hover === i && <line className="an-grid-line" x1={x(i)} x2={x(i)} y1={T} y2={H - B} stroke="#D8D2C8" />}
              <circle cx={x(i)} cy={y(p.avg)} r={hover === i ? 6 : 4.5}
                fill="#F0531C" stroke="#fff" strokeWidth="2" style={{ transition: 'r .14s ease' }} />
              <text className={`an-axis-text ${i === pts.length - 1 ? 'an-axis-text--strong' : ''}`}
                x={x(i)} y={H - B + 18} textAnchor="middle">{p.code}</text>
              <text className="an-axis-text" x={x(i)} y={H - B + 32} textAnchor="middle" fontSize="9.5">{p.due}</text>
              <rect className="an-hit" x={x(i) - (W - L - R) / (pts.length * 2)} y={T}
                width={(W - L - R) / pts.length} height={H - T - B}
                onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0} />
            </g>
          ))}

          {/* selective direct label — the endpoint only, never every point */}
          <text x={x(pts.length - 1)} y={y(pts[pts.length - 1].avg) - 13} textAnchor="end"
            fontSize="13" fontWeight="800" fill="#C93C0D">74</text>
        </svg>

        {h && (
          <div className="an-tip" style={tipStyle((x(hover) / W) * 100, (y(h.avg) / H) * 100)}>
            <div className="an-tip__row"><b>{h.code}</b> <span className="an-tip__sub">{h.label}</span></div>
            <div className="an-tip__row">
              <span className="an-tip__dot" style={{ background: '#F0531C' }} />
              ค่าเฉลี่ย <b>{h.avg}</b>
            </div>
            <div className="an-tip__sub">ช่วงกลาง 50% : {h.p25}–{h.p75} · ส่ง {h.n} คน</div>
          </div>
        )}
      </div>

      <div className="an-legend">
        <span className="an-legend__item"><i className="an-legend__swatch an-legend__swatch--line" style={{ background: '#F0531C' }} /> ค่าเฉลี่ยห้อง</span>
        <span className="an-legend__item"><i className="an-legend__swatch" style={{ background: '#F0531C', opacity: .18 }} /> ช่วงกลาง 50% (p25–p75)</span>
        <span className="an-legend__item"><i className="an-legend__swatch an-legend__swatch--line" style={{ background: '#0E9F6B' }} /> เป้าหมายรายวิชา</span>
      </div>
    </>
  )
}

const depthTrendTable = (
  <div className="an-table-wrap">
    <table className="an-table">
      <thead>
        <tr><th>งาน</th><th>กำหนดส่ง</th><th className="an-td-num">ค่าเฉลี่ย</th><th className="an-td-num">p25</th><th className="an-td-num">p75</th><th className="an-td-num">ผู้ส่ง</th></tr>
      </thead>
      <tbody>
        {depthTrend.points.map((p) => (
          <tr key={p.code}>
            <td><b>{p.code}</b> · {p.label}</td>
            <td>{p.due}</td>
            <td className="an-td-num">{p.avg}</td>
            <td className="an-td-num">{p.p25}</td>
            <td className="an-td-num">{p.p75}</td>
            <td className="an-td-num">{p.n}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

/* ── 2. distribution ──────────────────────────────────────────────────────── */

function Distribution() {
  const [hover, setHover] = useState(null)
  const W = 420, H = 220, L = 26, R = 8, T = 14, B = 34
  const max = Math.max(...depthBins.map((b) => b.n))
  const slot = (W - L - R) / depthBins.length
  const bw = slot - 6 /* the 2px surface gap, in viewBox units */
  const y = (v) => T + (1 - v / max) * (H - T - B)

  return (
    <>
      <div className="an-plot" onMouseLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="การกระจายของ Cognitive Depth">
          {[0, 10, 20, 30].map((t) => (
            <g key={t}>
              <line className="an-grid-line" x1={L} x2={W - R} y1={y(t)} y2={y(t)} />
              <text className="an-axis-text" x={L - 6} y={y(t) + 4} textAnchor="end" fontSize="9.5">{t}</text>
            </g>
          ))}
          {depthBins.map((b, i) => {
            const bx = L + i * slot + 3
            const bh = Math.max(2, H - B - y(b.n))
            return (
              <g key={b.from}>
                <rect className="an-bar-col" x={bx} y={y(b.n)} width={bw} height={bh}
                  rx="4" fill={bandMeta[b.band].color}
                  opacity={hover === null || hover === i ? 1 : .38}
                  style={{ animationDelay: `${i * 45}ms`, transition: 'opacity .14s ease' }} />
                <text className="an-axis-text" x={bx + bw / 2} y={H - B + 15} textAnchor="middle" fontSize="9.5">
                  {b.from}
                </text>
                <rect className="an-hit" x={bx - 3} y={T} width={slot} height={H - T - B}
                  onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0} />
              </g>
            )
          })}
          <text className="an-axis-text" x={(L + W - R) / 2} y={H - 4} textAnchor="middle" fontSize="9.5">
            คะแนน Cognitive Depth
          </text>
        </svg>

        {hover !== null && (
          <div className="an-tip" style={tipStyle(((L + hover * slot + slot / 2) / W) * 100, (y(depthBins[hover].n) / H) * 100)}>
            <div className="an-tip__row">
              <span className="an-tip__dot" style={{ background: bandMeta[depthBins[hover].band].color }} />
              <b>{depthBins[hover].n}</b> คน
            </div>
            <div className="an-tip__sub">
              depth {depthBins[hover].from}–{depthBins[hover].to} · {bandMeta[depthBins[hover].band].label}
            </div>
          </div>
        )}
      </div>

      <div className="an-legend">
        {['green', 'growth', 'flagged'].map((k) => (
          <span key={k} className="an-legend__item">
            <i className="an-legend__swatch" style={{ background: bandMeta[k].color }} />
            {bandMeta[k].label} <b>{bandMeta[k].n}</b>
          </span>
        ))}
      </div>
    </>
  )
}

const distributionTable = (
  <div className="an-table-wrap">
    <table className="an-table">
      <thead><tr><th>ช่วงคะแนน</th><th>กลุ่ม</th><th className="an-td-num">จำนวน</th><th className="an-td-num">สัดส่วน</th></tr></thead>
      <tbody>
        {depthBins.map((b) => (
          <tr key={b.from}>
            <td>{b.from}–{b.to}</td>
            <td>{bandMeta[b.band].label}</td>
            <td className="an-td-num">{b.n}</td>
            <td className="an-td-num">{pct(b.n, 142)}%</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

/* ── 3. concept friction heatmap ──────────────────────────────────────────── */

function Heatmap() {
  const [tip, setTip] = useState(null)
  const cols = `minmax(120px, 1.4fr) repeat(${conceptCols.length}, minmax(38px, 1fr)) minmax(96px, 1.2fr)`

  return (
    <>
      <div className="an-plot an-heat-scroll" onMouseLeave={() => setTip(null)}>
        <div className="an-heat" style={{ gridTemplateColumns: cols }}>
          <span />
          {conceptCols.map((c) => <span key={c} className="an-heat__head">{c}</span>)}
          <span className="an-heat__head" style={{ textAlign: 'left', paddingLeft: 8 }}>ความเข้าใจสะสม</span>

          {conceptRows.map((r) => (
            <React.Fragment key={r.concept}>
              <span className="an-heat__label">{r.concept}</span>
              {r.values.map((v, i) => {
                const s = heatStep(v)
                return (
                  <div
                    key={conceptCols[i]}
                    className="an-heat__cell"
                    style={{
                      background: s < 0 ? HEAT_NONE : HEAT[s],
                      color: s >= 3 ? '#fff' : s < 0 ? '#C3BDB3' : '#8a4b16',
                    }}
                    title={`${r.concept} · ${conceptCols[i]}`}
                    onMouseEnter={() => setTip({ r: r.concept, c: conceptCols[i], v })}
                    onFocus={() => setTip({ r: r.concept, c: conceptCols[i], v })}
                    tabIndex={0}
                  >
                    {v === 0 ? '–' : `${v}%`}
                  </div>
                )
              })}
              <div className="an-heat__mastery">
                <span className="an-heat__mbar">
                  <i style={{ width: `${r.mastery}%`, background: r.mastery < 50 ? '#E5484D' : r.mastery < 70 ? '#FF8A2E' : '#0E9F6B' }} />
                </span>
                <span className="an-heat__mval">{r.mastery}%</span>
              </div>
            </React.Fragment>
          ))}
        </div>
      </div>

      <div className="an-scale">
        <span>สะดุดน้อย</span>
        <span className="an-scale__ramp">{HEAT.map((c) => <i key={c} style={{ background: c }} />)}</span>
        <span>สะดุดมาก</span>
        <span style={{ marginLeft: 10, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <i style={{ width: 14, height: 9, borderRadius: 3, background: HEAT_NONE, border: '1px solid #E8E3DA', display: 'block' }} />
          ยังไม่เจอแนวคิดนี้
        </span>
      </div>

      {tip && (
        <div className="an-foot" style={{ marginTop: 8 }}>
          <IconInfo size={12} /> <b>{tip.r}</b> ใน {tip.c} — {tip.v === 0 ? 'ยังไม่ปรากฏในงานนี้' : `${tip.v}% ของห้องสะดุดที่แนวคิดนี้`}
        </div>
      )}
    </>
  )
}

const heatmapTable = (
  <div className="an-table-wrap">
    <table className="an-table">
      <thead>
        <tr>
          <th>แนวคิด</th>
          {conceptCols.map((c) => <th key={c} className="an-td-num">{c}</th>)}
          <th className="an-td-num">ความเข้าใจ</th>
        </tr>
      </thead>
      <tbody>
        {conceptRows.map((r) => (
          <tr key={r.concept}>
            <td>{r.concept}</td>
            {r.values.map((v, i) => <td key={conceptCols[i]} className="an-td-num">{v === 0 ? '–' : `${v}%`}</td>)}
            <td className="an-td-num">{r.mastery}%</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

/* ── 4. rubric ────────────────────────────────────────────────────────────── */

function RubricBars() {
  return (
    <>
      <div className="an-rub">
        {rubricBars.map((r, i) => {
          const down = r.now < r.prev
          return (
            <div key={r.label} className="an-rub__row">
              <div className="an-rub__top">
                <span className="an-rub__name">{r.label}<span>น้ำหนัก {r.weight}%</span></span>
                <span className="an-rub__val">
                  {r.now}%
                  <span style={{ fontSize: 11, fontWeight: 700, color: down ? '#C53030' : '#0B7F55' }}>
                    {down ? '▼' : '▲'} {Math.abs(r.now - r.prev)}
                  </span>
                </span>
              </div>
              <div className="an-rub__track">
                <i className={`an-rub__fill ${down ? 'an-rub__fill--down' : ''}`}
                  style={{ width: `${r.now}%`, animationDelay: `${i * 70}ms` }} />
                <i className="an-rub__prev" style={{ left: `calc(${r.prev}% - 1px)` }} title={`งานก่อนหน้า ${r.prev}%`} />
              </div>
            </div>
          )
        })}
      </div>
      <div className="an-legend">
        <span className="an-legend__item"><i className="an-legend__swatch" style={{ background: 'linear-gradient(90deg,#FF8A2E,#F0531C)' }} /> งานปัจจุบัน (A2)</span>
        <span className="an-legend__item"><i className="an-legend__swatch an-legend__swatch--line" style={{ background: '#8A94A6', width: 3, height: 12 }} /> ระดับของงานก่อนหน้า</span>
      </div>
    </>
  )
}

const rubricTable = (
  <div className="an-table-wrap">
    <table className="an-table">
      <thead><tr><th>เกณฑ์</th><th className="an-td-num">น้ำหนัก</th><th className="an-td-num">งานนี้</th><th className="an-td-num">งานก่อน</th><th className="an-td-num">เปลี่ยนแปลง</th></tr></thead>
      <tbody>
        {rubricBars.map((r) => (
          <tr key={r.label}>
            <td>{r.label}</td>
            <td className="an-td-num">{r.weight}%</td>
            <td className="an-td-num">{r.now}%</td>
            <td className="an-td-num">{r.prev}%</td>
            <td className="an-td-num" style={{ color: r.now < r.prev ? '#C53030' : '#0B7F55' }}>
              {r.now < r.prev ? '−' : '+'}{Math.abs(r.now - r.prev)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

/* ── 5. reasoning funnel ──────────────────────────────────────────────────── */

function Funnel() {
  const max = funnel[0].n
  return (
    <div className="an-fun">
      {funnel.map((f, i) => {
        const prev = i ? funnel[i - 1].n : null
        const drop = prev ? prev - f.n : 0
        return (
          <div key={f.stage} className="an-fun__row">
            <div className="an-fun__top">
              <span className="an-fun__name">{f.stage}</span>
              <span className="an-fun__n">{f.n}<small>{pct(f.n, max)}% ของผู้ส่ง</small></span>
            </div>
            <div className="an-fun__bar"
              style={{ width: `${(f.n / max) * 100}%`, background: FUNNEL_RAMP[i], animationDelay: `${i * 80}ms` }} />
            <span className="an-fun__hint">{f.hint}</span>
            {drop > 0 && <span className="an-fun__drop">หลุดไป {drop} คน (−{pct(drop, prev)}%)</span>}
          </div>
        )
      })}
    </div>
  )
}

const funnelTable = (
  <div className="an-table-wrap">
    <table className="an-table">
      <thead><tr><th>ขั้นการคิด</th><th className="an-td-num">คน</th><th className="an-td-num">% ของผู้ส่ง</th><th className="an-td-num">หลุดจากขั้นก่อน</th></tr></thead>
      <tbody>
        {funnel.map((f, i) => (
          <tr key={f.stage}>
            <td>{f.stage}</td>
            <td className="an-td-num">{f.n}</td>
            <td className="an-td-num">{pct(f.n, funnel[0].n)}%</td>
            <td className="an-td-num">{i ? funnel[i - 1].n - f.n : '–'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

/* ── 6. question effectiveness ────────────────────────────────────────────── */

function QuestionTypes() {
  return (
    <>
      <div className="an-q">
        {questionTypes.map((q, i) => (
          <div key={q.id} className="an-q__row">
            <div className="an-q__top">
              <span className="an-q__dot" style={{ background: q.color }} />
              <span className="an-q__name">{q.label}</span>
              <span className="an-q__meta">ถาม {q.asked} ครั้ง</span>
              <span className="an-q__val">{q.breakthrough}%</span>
            </div>
            <div className="an-q__track">
              <i className="an-q__fill" style={{ width: `${q.breakthrough}%`, background: q.color, animationDelay: `${i * 70}ms` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="an-foot" style={{ marginTop: 12 }}>
        <IconInfo size={12} /> <b>Breakthrough</b> = คำถามที่ตามด้วยการแก้แนวคิดจริงภายในรอบเดียวกัน
      </div>
    </>
  )
}

const questionTable = (
  <div className="an-table-wrap">
    <table className="an-table">
      <thead><tr><th>ชนิดคำถาม</th><th className="an-td-num">ถาม (ครั้ง)</th><th className="an-td-num">Breakthrough</th><th className="an-td-num">ครั้งที่ได้ผล</th></tr></thead>
      <tbody>
        {questionTypes.map((q) => (
          <tr key={q.id}>
            <td>{q.label}</td>
            <td className="an-td-num">{q.asked}</td>
            <td className="an-td-num">{q.breakthrough}%</td>
            <td className="an-td-num">{Math.round((q.asked * q.breakthrough) / 100)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

function TopQuestions() {
  const meta = Object.fromEntries(questionTypes.map((q) => [q.id, q]))
  return (
    <div className="an-qlist">
      {topQuestions.map((q, i) => {
        const m = meta[q.type]
        return (
          <div key={q.text} className="an-qlist__item">
            <span className="an-qlist__rank">{i + 1}</span>
            <span className="an-qlist__text">
              <span className="an-qlist__q">{q.text}</span>
              <span className="an-qlist__tag" style={{ color: m.color, borderColor: `${m.color}44`, background: `${m.color}12` }}>
                {m.label} · ถาม {q.asked} ครั้ง
              </span>
            </span>
            <span className="an-qlist__rate">
              <b style={{ color: m.color }}>{q.rate}%</b>
              <span>breakthrough</span>
            </span>
          </div>
        )
      })}
    </div>
  )
}

/* ── 7. engagement ────────────────────────────────────────────────────────── */

function Activity() {
  const [hover, setHover] = useState(null)
  const W = 340, H = 110, T = 10, B = 22
  const max = Math.max(...activityHours.map((a) => a.v))
  const slot = W / activityHours.length
  const bw = slot - 6
  const peak = activityHours.findIndex((a) => a.v === max)

  return (
    <>
      <div className="an-plot" onMouseLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="ช่วงเวลาที่นักศึกษาทำงานจริง">
          <line className="an-grid-line" x1="0" x2={W} y1={H - B} y2={H - B} />
          {activityHours.map((a, i) => {
            const bh = Math.max(2, ((a.v / max) * (H - T - B)))
            const on = i === peak
            return (
              <g key={a.h}>
                <rect className="an-bar-col" x={i * slot + 3} y={H - B - bh} width={bw} height={bh} rx="4"
                  fill={on ? '#F0531C' : '#FFC79B'}
                  opacity={hover === null || hover === i ? 1 : .45}
                  style={{ animationDelay: `${i * 30}ms`, transition: 'opacity .14s ease' }} />
                <text className="an-axis-text" x={i * slot + slot / 2} y={H - 7} textAnchor="middle" fontSize="8.5">{a.h}</text>
                <rect className="an-hit" x={i * slot} y={T} width={slot} height={H - T - B}
                  onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0} />
              </g>
            )
          })}
        </svg>
        {hover !== null && (
          <div className="an-tip" style={tipStyle(((hover * slot + slot / 2) / W) * 100, ((H - B - (activityHours[hover].v / max) * (H - T - B)) / H) * 100)}>
            <div className="an-tip__row"><b>{activityHours[hover].h}:00</b></div>
            <div className="an-tip__sub">กิจกรรม {activityHours[hover].v} เซสชัน</div>
          </div>
        )}
      </div>
      <p className="an-foot" style={{ marginTop: 6 }}>
        <IconClock size={12} /> จุดสูงสุดคือ <b>22:00</b> — ห้องนี้คิดหนักที่สุดหลังสี่ทุ่ม
      </p>

      <div className="an-time" style={{ marginTop: 14 }}>
        {timing.map((t, i) => (
          <div key={t.k} className="an-time__row">
            <span className="an-time__k">{t.k}</span>
            <span className="an-time__v">{t.v}<small>คน</small></span>
            <span className="an-time__track">
              <i className="an-time__fill"
                style={{
                  width: `${pct(t.v, 142)}%`,
                  background: t.depth < 55 ? '#E5484D' : t.depth < 72 ? '#FF8A2E' : '#0E9F6B',
                  animationDelay: `${i * 80}ms`,
                }} />
            </span>
            <span className="an-time__depth">
              depth เฉลี่ยของกลุ่มนี้ <b style={{ color: t.depth < 55 ? '#C53030' : t.depth < 72 ? '#B45309' : '#0B7F55' }}>{t.depth}</b>
            </span>
          </div>
        ))}
      </div>
    </>
  )
}

const activityTable = (
  <div className="an-table-wrap">
    <table className="an-table">
      <thead><tr><th>กลุ่มตามเวลาส่ง</th><th className="an-td-num">จำนวน</th><th className="an-td-num">สัดส่วน</th><th className="an-td-num">depth เฉลี่ย</th></tr></thead>
      <tbody>
        {timing.map((t) => (
          <tr key={t.k}>
            <td>{t.k}</td>
            <td className="an-td-num">{t.v}</td>
            <td className="an-td-num">{pct(t.v, 142)}%</td>
            <td className="an-td-num">{t.depth}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

/* ── 8. movers ────────────────────────────────────────────────────────────── */

function MoverList({ items, up }) {
  const color = up ? '#0E9F6B' : '#E5484D'
  return (
    <div className="an-mov__col">
      <span className="an-mov__title" style={{ color }}>
        <span style={{ display: 'inline-flex', transform: up ? 'none' : 'rotate(180deg)' }}><IconTrendingUp size={13} /></span>
        {up ? 'ขยับขึ้นมากที่สุด' : 'ตกลงมากที่สุด'}
      </span>
      {items.map((s) => (
        <div key={s.id} className="an-mov__item">
          <img className="an-mov__avatar" src={avatarFor(s.name)} alt="" />
          <span style={{ minWidth: 0, flex: 1 }}>
            <span className="an-mov__name" style={{ display: 'block' }}>{s.name}</span>
            <span className="an-mov__note">{s.note}</span>
          </span>
          <span className="an-mov__jump">
            <b style={{ color }}>{up ? '+' : '−'}{Math.abs(s.to - s.from)}</b>
            <span>{s.from} → {s.to}</span>
          </span>
        </div>
      ))}
    </div>
  )
}

const moversTable = (
  <div className="an-table-wrap">
    <table className="an-table">
      <thead><tr><th>นักศึกษา</th><th>รหัส</th><th className="an-td-num">ก่อน</th><th className="an-td-num">หลัง</th><th className="an-td-num">เปลี่ยน</th><th>หมายเหตุ</th></tr></thead>
      <tbody>
        {[...movers.up, ...movers.down].map((s) => (
          <tr key={s.id}>
            <td>{s.name}</td>
            <td>{s.id}</td>
            <td className="an-td-num">{s.from}</td>
            <td className="an-td-num">{s.to}</td>
            <td className="an-td-num" style={{ color: s.to > s.from ? '#0B7F55' : '#C53030' }}>
              {s.to > s.from ? '+' : '−'}{Math.abs(s.to - s.from)}
            </td>
            <td style={{ whiteSpace: 'normal' }}>{s.note}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

/* ── page ─────────────────────────────────────────────────────────────────── */

export default function Analytics() {
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [toastMsg, setToastMsg] = useState('')
  const [scope, setScope] = useState('all')
  const [segment, setSegment] = useState('all')

  const toast = (msg) => { setToastMsg(msg); setTimeout(() => setToastMsg(''), 2200) }

  const scopeLabel = useMemo(
    () => scopeOptions.find((s) => s.id === scope)?.label ?? '',
    [scope],
  )
  const segmentN = useMemo(
    () => segmentOptions.find((s) => s.id === segment)?.n ?? cohort.submitted,
    [segment],
  )

  return (
    <div className="app-shell an-shell">
      <CohortTopBar menuOpen={menuOpen} onToggleMenu={() => setMenuOpen((v) => !v)} onToast={toast} />

      <div className="body-row">
        <CohortSidebar open={menuOpen} onToast={toast} onClose={() => setMenuOpen(false)} />

        <main className="main an-main">
          {/* ── head ── */}
          <div className="an-head an-in">
            <div className="an-head__text">
              <span className="an-kicker"><i className="an-kicker__dot" /> Analytics</span>
              <h1>Learning Analytics <span>· {cohort.course}</span></h1>
              <p>
                ห้องนี้คิดลึกขึ้นไหม ติดตรงไหน และควรแก้อะไรก่อน — สรุปจาก {cohort.submitted} จาก {cohort.enrolled} ฉบับที่ส่งแล้ว
              </p>
            </div>
            <div className="an-head__actions">
              <button className="an-btn" onClick={() => toast('กำลังสร้างไฟล์ CSV…')}>
                <IconDownload size={14} /> CSV
              </button>
              <button className="an-btn an-btn--primary" onClick={() => toast('กำลังสร้างรายงาน PDF…')}>
                <IconDownload size={14} /> Export รายงาน
              </button>
            </div>
          </div>

          {/* ── the one filter row, above everything it scopes ── */}
          <div className="an-scope an-in" style={{ '--d': '60ms' }}>
            <div className="an-scope__group">
              <span className="an-scope__label">ขอบเขต</span>
              <div className="an-segmented" role="group" aria-label="เลือกงาน">
                {scopeOptions.map((o) => (
                  <button key={o.id} className={`an-seg ${scope === o.id ? 'an-seg--on' : ''}`}
                    aria-pressed={scope === o.id} onClick={() => setScope(o.id)}>
                    {o.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="an-scope__group">
              <span className="an-scope__label">กลุ่ม</span>
              <div className="an-segmented" role="group" aria-label="เลือกกลุ่มนักศึกษา">
                {segmentOptions.map((o) => (
                  <button key={o.id} className={`an-seg ${segment === o.id ? 'an-seg--on' : ''}`}
                    aria-pressed={segment === o.id} onClick={() => setSegment(o.id)}>
                    {o.label}<small>{o.n}</small>
                  </button>
                ))}
              </div>
            </div>

            <span className="an-scope__spacer" />
            <span className="an-scope__note">
              <IconCalendar size={12} /> {scopeLabel} · {segmentN} คน · อัปเดตเมื่อสักครู่
            </span>
          </div>

          {/* ── สรุปสิบวินาที ── */}
          <div className="an-sec an-in" style={{ '--d': '90ms' }}>
            <span style={{ color: '#FF8A1A', display: 'inline-flex' }}><IconSparkles size={16} /></span>
            <h2>สรุปสั้น</h2>
            <p>สี่เรื่องที่ควรรู้ก่อนเปิดกราฟ</p>
            <span className="an-sec__rule" />
          </div>

          <div className="an-take">
            {takeaways.map((t, i) => {
              const tone = TAKE_TONE[t.tone]
              const c = TONE[tone.key]
              return (
                <article key={t.title} className="an-take__card an-in"
                  style={{ '--tone': c.c, '--tone-bg': c.bg, '--tone-line': c.l, '--d': `${120 + i * 60}ms` }}>
                  <div className="an-take__top">
                    <span className="an-take__chip"><tone.Icon size={10} /> {tone.label}</span>
                  </div>
                  <h3>{t.title}</h3>
                  <p>{t.body}</p>
                  <div className="an-take__metric">{t.metric}</div>
                </article>
              )
            })}
          </div>

          {/* ── ตัวเลขหลัก ── */}
          <div className="an-sec an-in" style={{ '--d': '150ms' }}>
            <span style={{ color: 'var(--muted)', display: 'inline-flex' }}><IconTarget size={15} /></span>
            <h2>ตัวเลขหลัก</h2>
            <p>เทียบกับงานก่อนหน้า</p>
            <span className="an-sec__rule" />
          </div>

          <div className="an-kpis">
            {kpis.map((k, i) => {
              const c = TONE[k.tone]
              const Icon = KPI_ICON[k.icon]
              return (
                <article key={k.id} className="an-kpi an-in"
                  style={{ '--tone': c.c, '--tone-bg': c.bg, '--tone-line': c.l, '--d': `${180 + i * 60}ms` }}>
                  <div className="an-kpi__top">
                    <span className="an-kpi__icon"><Icon size={16} /></span>
                    <span className="an-kpi__label">{k.label}</span>
                  </div>
                  <div className="an-kpi__val">{k.value} <small>{k.unit}</small></div>
                  <div className="an-kpi__row">
                    <Delta value={k.delta} goodWhenDown={k.id === 'integrity'} />
                    <Sparkline data={k.spark} color={c.c} />
                  </div>
                  <p className="an-kpi__note">{k.note}</p>
                </article>
              )
            })}
          </div>

          {/* ── แนวโน้ม ── */}
          <div className="an-sec an-in" style={{ '--d': '210ms' }}>
            <span style={{ color: 'var(--muted)', display: 'inline-flex' }}><IconTrendingUp size={15} /></span>
            <h2>ห้องนี้คิดลึกขึ้นไหม</h2>
            <p>แนวโน้มตลอดเทอม และการกระจายของงานล่าสุด</p>
            <span className="an-sec__rule" />
          </div>

          <div className="an-grid">
            <Panel
              span="an-col-2" delay={240}
              title={<>แนวโน้ม Cognitive Depth <span style={{ color: 'var(--muted)', display: 'inline-flex' }}><IconInfo size={12} /></span></>}
              sub="ค่าเฉลี่ยของห้องพร้อมช่วงกลาง 50% — ช่วงที่แคบลงแปลว่าห้องตามกันติดขึ้น"
              table={depthTrendTable}
            >
              <DepthTrend />
            </Panel>

            <Panel
              delay={300}
              title="การกระจายของ A2"
              sub="นักศึกษาแต่ละคนตกอยู่ช่วงคะแนนไหน"
              table={distributionTable}
            >
              <Distribution />
            </Panel>
          </div>

          {/* ── ติดตรงไหน ── */}
          <div className="an-sec an-in" style={{ '--d': '330ms' }}>
            <span style={{ color: 'var(--muted)', display: 'inline-flex' }}><IconAlertTriangle size={15} /></span>
            <h2>ห้องติดตรงไหน</h2>
            <p>แนวคิดที่เป็นคอขวด และเกณฑ์ที่คะแนนสวนทาง</p>
            <span className="an-sec__rule" />
          </div>

          <div className="an-grid">
            <Panel
              span="an-col-2" delay={360}
              title="แนวคิดที่ห้องสะดุด"
              sub="ยิ่งเข้ม = ยิ่งมีคนสะดุดมาก · แถวขวาคือความเข้าใจสะสมของแนวคิดนั้นทั้งเทอม"
              table={heatmapTable}
            >
              <Heatmap />
            </Panel>

            <Panel
              delay={420}
              title="คะแนนตามเกณฑ์ rubric"
              sub="คิดเป็น % ของน้ำหนักเต็มในแต่ละเกณฑ์"
              table={rubricTable}
            >
              <RubricBars />
            </Panel>

            <Panel
              delay={460}
              title="ขั้นการคิดที่ไปถึง"
              sub="แต่ละขั้นเหลือคนเท่าไร — จุดที่หายไปมากที่สุดคือจุดที่ควรแทรก"
              table={funnelTable}
            >
              <Funnel />
            </Panel>

            <Panel
              delay={500}
              title="คำถามแบบไหนได้ผล"
              sub="สัดส่วนคำถามที่ทำให้เกิดการแก้แนวคิดจริง"
              table={questionTable}
            >
              <QuestionTypes />
            </Panel>

            <Panel
              delay={540}
              title="ช่วงเวลาที่ห้องนี้คิดจริง"
              sub="กิจกรรมรายชั่วโมง และความสัมพันธ์ระหว่างเวลาส่งกับความลึก"
              table={activityTable}
            >
              <Activity />
            </Panel>
          </div>

          {/* ── รายคำถาม / รายคน ── */}
          <div className="an-sec an-in" style={{ '--d': '560ms' }}>
            <span style={{ color: 'var(--muted)', display: 'inline-flex' }}><IconMessageCircle size={15} /></span>
            <h2>ลงรายละเอียด</h2>
            <p>คำถามที่ได้ผลที่สุด และคนที่ขยับมากที่สุด</p>
            <span className="an-sec__rule" />
          </div>

          <div className="an-grid">
            <Panel
              span="an-col-2" delay={580}
              title="คำถามที่ทำให้เกิด breakthrough มากที่สุด"
              sub="เรียงตามสัดส่วนครั้งที่ตามด้วยการแก้แนวคิดจริง"
            >
              <TopQuestions />
            </Panel>

            <Panel
              delay={620}
              title="คนที่ขยับมากที่สุด"
              sub="เทียบ depth ระหว่าง A3 กับ A2"
              table={moversTable}
            >
              <div className="an-mov" style={{ gridTemplateColumns: '1fr' }}>
                <MoverList items={movers.up} up />
                <MoverList items={movers.down} />
              </div>
            </Panel>
          </div>

          {/* ── ทำอะไรต่อ ── */}
          <div className="an-sec an-in" style={{ '--d': '660ms' }}>
            <span style={{ color: '#FF8A1A', display: 'inline-flex' }}><IconClipboardList size={15} /></span>
            <h2>แล้วทำอะไรต่อ</h2>
            <p>ข้อเสนอที่ผูกกับตัวเลขด้านบนโดยตรง</p>
            <span className="an-sec__rule" />
          </div>

          <Panel delay={680} span="an-col-3" title="งานที่ควรทำก่อน" sub="กดเพื่อไปยังหน้าที่เกี่ยวข้อง">
            <div className="an-act">
              {actions.map((a, i) => (
                <button key={a.label} className="an-act__item" onClick={() => navigate(a.to)}>
                  <span className="an-act__num">{i + 1}</span>
                  <span className="an-act__label">{a.label}</span>
                  <span className={`an-act__impact ${a.impact === 'สูง' ? 'an-act__impact--hi' : 'an-act__impact--mid'}`}>
                    ผลกระทบ {a.impact}
                  </span>
                  <span style={{ display: 'inline-flex', color: 'var(--muted2)' }}><IconArrowRight size={14} /></span>
                </button>
              ))}
            </div>
          </Panel>

          <p className="an-foot">
            <IconInfo size={12} />
            <b>Cognitive Depth</b> คำนวณจากจำนวนขั้นเหตุผล จุดสะดุดที่แก้ได้เอง และคุณภาพการอธิบาย —
            ไม่ใช่ความถูกของคำตอบสุดท้าย · ตัวเลขทั้งหมดคิดจากผู้ส่งจริง {cohort.submitted} คน
          </p>
        </main>
      </div>

      {toastMsg && (
        <div style={{
          position: 'fixed', bottom: 18, left: '50%', transform: 'translateX(-50%)',
          background: 'var(--text)', color: '#fff', padding: '10px 16px', borderRadius: 999,
          fontSize: 13, fontWeight: 600, boxShadow: '0 8px 24px rgba(0,0,0,.2)', zIndex: 50,
        }}>{toastMsg}</div>
      )}
    </div>
  )
}
