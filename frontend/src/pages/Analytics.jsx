import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import {
  IconBarChart2, IconBrain, IconCheckCircle, IconRefresh, IconFlag,
  IconDownload, IconInfo, IconArrowUp, IconArrowRight,
  IconSparkles, IconAlertTriangle, IconTrendingUp, IconClock, IconTarget,
  IconMessageCircle, IconLightbulb, IconClipboardList, IconLayers2, IconCalendar,
} from '../components/Icons.jsx'
import { getInstructorAnalytics, exportGradebookCsv } from '../lib/potApi.js'
import './Analytics.css'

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

const HEAT = ['#FFF1E4', '#FFDFC4', '#FFC79B', '#FFA666', '#F97D2E', '#E5551A']
const HEAT_NONE = '#F7F5F1'
const FUNNEL_RAMP = ['#FFC79B', '#FFA666', '#F97D2E', '#E5551A', '#C93C0D']

const pct = (a, b) => {
  const num = Number(a)
  const den = Number(b)
  if (!Number.isFinite(num) || !Number.isFinite(den) || den <= 0) return 0
  return Math.round((num / den) * 100)
}

function initialsOf(name) {
  const parts = String(name || 'S').trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return (parts[0] || 'S').slice(0, 2).toUpperCase()
}

function tipStyle(leftPct, topPct) {
  const l = Number.isFinite(leftPct) ? leftPct : 50
  const t = Number.isFinite(topPct) ? topPct : 50
  const below = t < 24
  const x = l > 78 ? '-100%' : l < 22 ? '0%' : '-50%'
  return {
    left: `${l}%`,
    top: `${t}%`,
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

function EmptyNote({ text }) {
  return (
    <div style={{ padding:'22px 12px', textAlign:'center', fontSize:12.5, color:'var(--muted)' }}>
      {text}
    </div>
  )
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
  const num = Number(value) || 0
  const up = num >= 0
  const good = goodWhenDown ? num <= 0 : num >= 0
  return (
    <span className={`an-delta ${good ? 'an-delta--up' : 'an-delta--down'}`}>
      <span style={{ display: 'inline-flex', transform: up ? 'none' : 'rotate(180deg)' }}>
        <IconArrowUp size={10} />
      </span>
      {up ? '+' : '−'}{Math.abs(num)}%
    </span>
  )
}

function Sparkline({ data, color }) {
  if (!Array.isArray(data) || data.length === 0) return null
  const vals = data.map((v) => (Number.isFinite(Number(v)) ? Number(v) : 0))
  const w = 92, h = 26, p = 3
  const lo = Math.min(...vals), hi = Math.max(...vals)
  const span = hi - lo || 1
  const denom = Math.max(1, vals.length - 1)
  const pts = vals.map((v, i) => [
    vals.length === 1 ? w / 2 : p + (i * (w - p * 2)) / denom,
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

function DepthTrend({ depthTrend }) {
  const [hover, setHover] = useState(null)
  const pts = Array.isArray(depthTrend?.points) ? depthTrend.points : []
  if (pts.length === 0) return <EmptyNote text="ยังไม่มีข้อมูลแนวโน้มในขอบเขตนี้" />

  const target = Number.isFinite(Number(depthTrend?.target)) ? Number(depthTrend.target) : 70
  const W = 600, H = 250, L = 34, R = 14, T = 16, B = 40
  const lo = 40, hi = 100
  const x = (i) => (pts.length <= 1 ? (L + W - R) / 2 : L + (i * (W - L - R)) / (pts.length - 1))
  const y = (v) => {
    const n = Number(v)
    const val = Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : lo
    return T + (1 - (val - lo) / (hi - lo)) * (H - T - B)
  }
  const ticks = [40, 55, 70, 85]

  const line = pts.map((p, i) => `${i ? 'L' : 'M'} ${x(i)} ${y(p.avg)}`).join(' ')
  const band = [
    ...pts.map((p, i) => `${i ? 'L' : 'M'} ${x(i)} ${y(p.p75 ?? p.avg)}`),
    ...pts.slice().reverse().map((p, i) => `L ${x(pts.length - 1 - i)} ${y(p.p25 ?? p.avg)}`),
    'Z',
  ].join(' ')

  const h = hover === null ? null : pts[hover]
  const lastPt = pts[pts.length - 1]
  const slotW = (W - L - R) / Math.max(1, pts.length)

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

          <line x1={L} x2={W - R} y1={y(target)} y2={y(target)}
            stroke="#0E9F6B" strokeWidth="1.5" strokeDasharray="5 5" opacity=".55" />
          <text className="an-axis-text" x={L + 6} y={y(target) - 7} textAnchor="start" fill="#0B7F55">
            เป้าหมายรายวิชา {target}
          </text>

          {pts.length > 1 && <path d={band} fill="#F0531C" opacity=".10" />}
          {pts.length > 1 && (
            <path d={line} fill="none" stroke="#F0531C" strokeWidth="2.5"
              strokeLinecap="round" strokeLinejoin="round"
              style={{ strokeDasharray: 1400, strokeDashoffset: 1400, animation: 'an-draw 1s .15s cubic-bezier(.22,.68,.28,1) forwards' }} />
          )}

          {pts.map((p, i) => (
            <g key={`${p.code}-${i}`}>
              {hover === i && <line className="an-grid-line" x1={x(i)} x2={x(i)} y1={T} y2={H - B} stroke="#D8D2C8" />}
              <circle cx={x(i)} cy={y(p.avg)} r={hover === i ? 6 : 4.5}
                fill="#F0531C" stroke="#fff" strokeWidth="2" style={{ transition: 'r .14s ease' }} />
              <text className={`an-axis-text ${i === pts.length - 1 ? 'an-axis-text--strong' : ''}`}
                x={x(i)} y={H - B + 18} textAnchor="middle">{p.code}</text>
              <text className="an-axis-text" x={x(i)} y={H - B + 32} textAnchor="middle" fontSize="9.5">{p.due || ''}</text>
              <rect className="an-hit" x={x(i) - slotW / 2} y={T}
                width={slotW} height={H - T - B}
                onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0} />
            </g>
          ))}

          <text x={x(pts.length - 1)} y={y(lastPt.avg) - 13} textAnchor="end"
            fontSize="13" fontWeight="800" fill="#C93C0D">{lastPt.avg ?? 0}</text>
        </svg>

        {h && (
          <div className="an-tip" style={tipStyle((x(hover) / W) * 100, (y(h.avg) / H) * 100)}>
            <div className="an-tip__row"><b>{h.code}</b> <span className="an-tip__sub">{h.label}</span></div>
            <div className="an-tip__row">
              <span className="an-tip__dot" style={{ background: '#F0531C' }} />
              ค่าเฉลี่ย <b>{h.avg ?? 0}</b>
            </div>
            <div className="an-tip__sub">ช่วงกลาง 50% : {h.p25 ?? 0}–{h.p75 ?? 0} · ส่ง {h.n ?? 0} คน</div>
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

/* ── 2. distribution ──────────────────────────────────────────────────────── */

function Distribution({ depthBins, bandMeta }) {
  const [hover, setHover] = useState(null)
  const bins = Array.isArray(depthBins) ? depthBins : []
  if (bins.length === 0) return <EmptyNote text="ยังไม่มีข้อมูลการกระจายคะแนน" />

  const W = 420, H = 220, L = 26, R = 8, T = 14, B = 34
  const maxRaw = Math.max(1, ...bins.map((b) => Number(b.n) || 0))
  const step = Math.max(1, Math.ceil(maxRaw / 3))
  const scaleMax = step * 3
  const ticks = [0, step, step * 2, scaleMax]
  const slot = (W - L - R) / Math.max(1, bins.length)
  const bw = Math.max(4, slot - 6)
  const y = (v) => T + (1 - (Number(v) || 0) / scaleMax) * (H - T - B)

  const getBand = (key) => bandMeta?.[key] || { label: key || 'Other', color: '#8B91A0', n: 0 }

  return (
    <>
      <div className="an-plot" onMouseLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="การกระจายของ Cognitive Depth">
          {ticks.map((t) => (
            <g key={t}>
              <line className="an-grid-line" x1={L} x2={W - R} y1={y(t)} y2={y(t)} />
              <text className="an-axis-text" x={L - 6} y={y(t) + 4} textAnchor="end" fontSize="9.5">{t}</text>
            </g>
          ))}
          {bins.map((b, i) => {
            const count = Number(b.n) || 0
            const bx = L + i * slot + 3
            const by = y(count)
            const bh = Math.max(2, H - B - by)
            const bm = getBand(b.band)
            return (
              <g key={b.from ?? i}>
                <rect className="an-bar-col" x={bx} y={by} width={bw} height={bh}
                  rx="4" fill={bm.color}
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

        {hover !== null && bins[hover] && (
          <div className="an-tip" style={tipStyle(((L + hover * slot + slot / 2) / W) * 100, (y(bins[hover].n) / H) * 100)}>
            <div className="an-tip__row">
              <span className="an-tip__dot" style={{ background: getBand(bins[hover].band).color }} />
              <b>{bins[hover].n ?? 0}</b> คน
            </div>
            <div className="an-tip__sub">
              depth {bins[hover].from}–{bins[hover].to} · {getBand(bins[hover].band).label}
            </div>
          </div>
        )}
      </div>

      <div className="an-legend">
        {['green', 'growth', 'flagged'].map((k) => {
          const bm = getBand(k)
          return (
            <span key={k} className="an-legend__item">
              <i className="an-legend__swatch" style={{ background: bm.color }} />
              {bm.label} <b>{bm.n ?? 0}</b>
            </span>
          )
        })}
      </div>
    </>
  )
}

/* ── 3. concept friction heatmap ──────────────────────────────────────────── */

function Heatmap({ conceptCols, conceptRows }) {
  const [tip, setTip] = useState(null)
  const colsList = Array.isArray(conceptCols) ? conceptCols : []
  const rowsList = Array.isArray(conceptRows) ? conceptRows : []
  if (colsList.length === 0 || rowsList.length === 0) {
    return <EmptyNote text="ยังไม่มีข้อมูลจุดสะดุดรายแนวคิด" />
  }
  const cols = `minmax(120px, 1.4fr) repeat(${colsList.length}, minmax(38px, 1fr)) minmax(96px, 1.2fr)`

  return (
    <>
      <div className="an-plot an-heat-scroll" onMouseLeave={() => setTip(null)}>
        <div className="an-heat" style={{ gridTemplateColumns: cols }}>
          <span />
          {colsList.map((c) => <span key={c} className="an-heat__head">{c}</span>)}
          <span className="an-heat__head" style={{ textAlign: 'left', paddingLeft: 8 }}>ความเข้าใจสะสม</span>

          {rowsList.map((r) => (
            <React.Fragment key={r.concept}>
              <span className="an-heat__label">{r.concept}</span>
              {(r.values || []).map((v, i) => {
                const val = Number(v) || 0
                const s = heatStep(val)
                return (
                  <div
                    key={colsList[i] ?? i}
                    className="an-heat__cell"
                    style={{
                      background: s < 0 ? HEAT_NONE : HEAT[s],
                      color: s >= 3 ? '#fff' : s < 0 ? '#C3BDB3' : '#8a4b16',
                    }}
                    title={`${r.concept} · ${colsList[i] ?? ''}`}
                    onMouseEnter={() => setTip({ r: r.concept, c: colsList[i] ?? '', v: val })}
                    onFocus={() => setTip({ r: r.concept, c: colsList[i] ?? '', v: val })}
                    tabIndex={0}
                  >
                    {val === 0 ? '–' : `${val}%`}
                  </div>
                )
              })}
              <div className="an-heat__mastery">
                <span className="an-heat__mbar">
                  <i style={{ width: `${Math.min(100, Math.max(0, Number(r.mastery) || 0))}%`, background: r.mastery < 50 ? '#E5484D' : r.mastery < 70 ? '#FF8A2E' : '#0E9F6B' }} />
                </span>
                <span className="an-heat__mval">{r.mastery ?? 0}%</span>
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

/* ── 4. rubric ────────────────────────────────────────────────────────────── */

function RubricBars({ rubricBars, scopeLabel }) {
  const list = Array.isArray(rubricBars) ? rubricBars : []
  if (list.length === 0) return <EmptyNote text="ยังไม่มีคะแนนแยกตามเกณฑ์ rubric" />
  return (
    <>
      <div className="an-rub">
        {list.map((r, i) => {
          const now = Number(r.now) || 0
          const prev = Number(r.prev) || 0
          const down = now < prev
          return (
            <div key={r.label} className="an-rub__row">
              <div className="an-rub__top">
                <span className="an-rub__name">{r.label}<span>น้ำหนัก {r.weight ?? 0}%</span></span>
                <span className="an-rub__val">
                  {now}%
                  <span style={{ fontSize: 11, fontWeight: 700, color: down ? '#C53030' : '#0B7F55' }}>
                    {down ? '▼' : '▲'} {Math.abs(now - prev)}
                  </span>
                </span>
              </div>
              <div className="an-rub__track">
                <i className={`an-rub__fill ${down ? 'an-rub__fill--down' : ''}`}
                  style={{ width: `${Math.min(100, Math.max(0, now))}%`, animationDelay: `${i * 70}ms` }} />
                <i className="an-rub__prev" style={{ left: `calc(${Math.min(100, Math.max(0, prev))}% - 1px)` }} title={`งานก่อนหน้า ${prev}%`} />
              </div>
            </div>
          )
        })}
      </div>
      <div className="an-legend">
        <span className="an-legend__item"><i className="an-legend__swatch" style={{ background: 'linear-gradient(90deg,#FF8A2E,#F0531C)' }} /> {scopeLabel || 'งานปัจจุบัน'}</span>
        <span className="an-legend__item"><i className="an-legend__swatch an-legend__swatch--line" style={{ background: '#8A94A6', width: 3, height: 12 }} /> ระดับของงานก่อนหน้า</span>
      </div>
    </>
  )
}

/* ── 5. reasoning funnel ──────────────────────────────────────────────────── */

function Funnel({ funnel }) {
  const list = Array.isArray(funnel) ? funnel : []
  if (list.length === 0) return <EmptyNote text="ยังไม่มีข้อมูลลำดับขั้นการคิด" />
  const max = Math.max(1, Number(list[0]?.n) || 0)
  return (
    <div className="an-fun">
      {list.map((f, i) => {
        const count = Number(f.n) || 0
        const prev = i ? (Number(list[i - 1]?.n) || 0) : null
        const drop = prev !== null ? Math.max(0, prev - count) : 0
        return (
          <div key={f.stage} className="an-fun__row">
            <div className="an-fun__top">
              <span className="an-fun__name">{f.stage}</span>
              <span className="an-fun__n">{count}<small>{pct(count, list[0]?.n || 0)}% ของผู้ส่ง</small></span>
            </div>
            <div className="an-fun__bar"
              style={{ width: `${Math.min(100, (count / max) * 100)}%`, background: FUNNEL_RAMP[i % FUNNEL_RAMP.length], animationDelay: `${i * 80}ms` }} />
            <span className="an-fun__hint">{f.hint}</span>
            {drop > 0 && <span className="an-fun__drop">หลุดไป {drop} คน (−{pct(drop, prev)}%)</span>}
          </div>
        )
      })}
    </div>
  )
}

/* ── 6. question effectiveness ────────────────────────────────────────────── */

function QuestionTypes({ questionTypes }) {
  const list = Array.isArray(questionTypes) ? questionTypes : []
  if (list.length === 0) return <EmptyNote text="ยังไม่มีข้อมูลประสิทธิผลคำถาม" />
  return (
    <>
      <div className="an-q">
        {list.map((q, i) => {
          const br = Number(q.breakthrough) || 0
          return (
            <div key={q.id || q.label} className="an-q__row">
              <div className="an-q__top">
                <span className="an-q__dot" style={{ background: q.color || '#F0531C' }} />
                <span className="an-q__name">{q.label}</span>
                <span className="an-q__meta">ถาม {q.asked ?? 0} ครั้ง</span>
                <span className="an-q__val">{br}%</span>
              </div>
              <div className="an-q__track">
                <i className="an-q__fill" style={{ width: `${Math.min(100, Math.max(0, br))}%`, background: q.color || '#F0531C', animationDelay: `${i * 70}ms` }} />
              </div>
            </div>
          )
        })}
      </div>
      <div className="an-foot" style={{ marginTop: 12 }}>
        <IconInfo size={12} /> <b>Breakthrough</b> = คำถามที่ตามด้วยการแก้แนวคิดจริงภายในรอบเดียวกัน
      </div>
    </>
  )
}

function TopQuestions({ topQuestions, questionTypes }) {
  const list = Array.isArray(topQuestions) ? topQuestions : []
  const types = Array.isArray(questionTypes) ? questionTypes : []
  if (list.length === 0) return <EmptyNote text="ยังไม่มีคำถามที่สร้าง breakthrough ในขอบเขตนี้" />
  const meta = Object.fromEntries(types.map((q) => [q.id, q]))
  return (
    <div className="an-qlist">
      {list.map((q, i) => {
        const m = meta[q.type] || { color: '#F0531C', label: q.type || 'Socratic' }
        return (
          <div key={`${q.text}-${i}`} className="an-qlist__item">
            <span className="an-qlist__rank">{i + 1}</span>
            <span className="an-qlist__text">
              <span className="an-qlist__q">{q.text}</span>
              <span className="an-qlist__tag" style={{ color: m.color, borderColor: `${m.color}44`, background: `${m.color}12` }}>
                {m.label} · ถาม {q.asked ?? 0} ครั้ง
              </span>
            </span>
            <span className="an-qlist__rate">
              <b style={{ color: m.color }}>{q.rate ?? 0}%</b>
              <span>breakthrough</span>
            </span>
          </div>
        )
      })}
    </div>
  )
}

/* ── 7. engagement ────────────────────────────────────────────────────────── */

function Activity({ activityHours, timing, totalSubmitted }) {
  const [hover, setHover] = useState(null)
  const hours = Array.isArray(activityHours) ? activityHours : []
  const timingList = Array.isArray(timing) ? timing : []
  if (hours.length === 0 && timingList.length === 0) {
    return <EmptyNote text="ยังไม่มีข้อมูลช่วงเวลาการทำงาน" />
  }

  const W = 340, H = 110, T = 10, B = 22
  const max = Math.max(1, ...hours.map((a) => Number(a.v) || 0))
  const slot = W / Math.max(1, hours.length)
  const bw = Math.max(4, slot - 6)
  const peak = hours.length > 0 ? hours.findIndex((a) => (Number(a.v) || 0) === Math.max(...hours.map((x) => Number(x.v) || 0))) : -1
  const peakHour = peak >= 0 ? hours[peak].h : null
  const denom = totalSubmitted > 0 ? totalSubmitted : Math.max(1, timingList.reduce((s, t) => s + (Number(t.v) || 0), 0))

  return (
    <>
      {hours.length > 0 && (
        <div className="an-plot" onMouseLeave={() => setHover(null)}>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="ช่วงเวลาที่นักศึกษาทำงานจริง">
            <line className="an-grid-line" x1="0" x2={W} y1={H - B} y2={H - B} />
            {hours.map((a, i) => {
              const val = Number(a.v) || 0
              const bh = Math.max(2, (val / max) * (H - T - B))
              const on = i === peak && val > 0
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
          {hover !== null && hours[hover] && (
            <div className="an-tip" style={tipStyle(((hover * slot + slot / 2) / W) * 100, ((H - B - ((Number(hours[hover].v) || 0) / max) * (H - T - B)) / H) * 100)}>
              <div className="an-tip__row"><b>{hours[hover].h}:00</b></div>
              <div className="an-tip__sub">กิจกรรม {hours[hover].v ?? 0} เซสชัน</div>
            </div>
          )}
        </div>
      )}
      {peakHour && (
        <p className="an-foot" style={{ marginTop: 6 }}>
          <IconClock size={12} /> จุดสูงสุดคือ <b>{peakHour}:00</b> — ช่วงที่ห้องมีเซสชันการคิดหนาแน่นที่สุด
        </p>
      )}

      {timingList.length > 0 && (
        <div className="an-time" style={{ marginTop: 14 }}>
          {timingList.map((t, i) => {
            const count = Number(t.v) || 0
            const depth = Number(t.depth) || 0
            return (
              <div key={t.k} className="an-time__row">
                <span className="an-time__k">{t.k}</span>
                <span className="an-time__v">{count}<small>คน</small></span>
                <span className="an-time__track">
                  <i className="an-time__fill"
                    style={{
                      width: `${pct(count, denom)}%`,
                      background: depth < 55 ? '#E5484D' : depth < 72 ? '#FF8A2E' : '#0E9F6B',
                      animationDelay: `${i * 80}ms`,
                    }} />
                </span>
                <span className="an-time__depth">
                  depth เฉลี่ยของกลุ่มนี้ <b style={{ color: depth < 55 ? '#C53030' : depth < 72 ? '#B45309' : '#0B7F55' }}>{depth}</b>
                </span>
              </div>
            )
          })}
        </div>
      )}
    </>
  )
}

/* ── 8. movers ────────────────────────────────────────────────────────────── */

function MoverList({ items, up }) {
  const color = up ? '#0E9F6B' : '#E5484D'
  const list = Array.isArray(items) ? items : []
  return (
    <div className="an-mov__col">
      <span className="an-mov__title" style={{ color }}>
        <span style={{ display: 'inline-flex', transform: up ? 'none' : 'rotate(180deg)' }}><IconTrendingUp size={13} /></span>
        {up ? 'ขยับขึ้นมากที่สุด' : 'ตกลงมากที่สุด'}
      </span>
      {list.length === 0 ? (
        <div style={{ fontSize:11.5, color:'var(--muted)', padding:'6px 0' }}>ยังไม่มีข้อมูลเปรียบเทียบ</div>
      ) : list.map((s) => (
        <div key={s.userId || s.id || s.name} className="an-mov__item">
          <span
            className="an-mov__avatar"
            aria-hidden="true"
            style={{
              display:'grid', placeItems:'center', fontSize:11, fontWeight:800,
              background: up ? '#EAF7F0' : '#FDEDEC',
              color: up ? '#0B7F55' : '#C53030',
              border: `1px solid ${up ? '#C6E9D9' : '#F8D2D0'}`,
            }}
          >
            {initialsOf(s.name)}
          </span>
          <span style={{ minWidth: 0, flex: 1 }}>
            <span className="an-mov__name" style={{ display: 'block' }}>{s.name}</span>
            <span className="an-mov__note">{s.note}</span>
          </span>
          <span className="an-mov__jump">
            <b style={{ color }}>{up ? '+' : '−'}{Math.abs((Number(s.to) || 0) - (Number(s.from) || 0))}</b>
            <span>{s.from ?? 0} → {s.to ?? 0}</span>
          </span>
        </div>
      ))}
    </div>
  )
}

/* ── page ─────────────────────────────────────────────────────────────────── */

export default function Analytics() {
  const navigate = useNavigate()
  const { selectedCourseId = 'CS211' } = useOutletContext() || {}
  const [toastMsg, setToastMsg] = useState('')
  const toastTimer = useRef(null)
  const [scope, setScope] = useState('all')
  const [segment, setSegment] = useState('all')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)

  const toast = useCallback((msg) => {
    setToastMsg(msg)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToastMsg(''), 2200)
  }, [])

  useEffect(() => () => clearTimeout(toastTimer.current), [])

  useEffect(() => {
    setScope('all')
    setSegment('all')
  }, [selectedCourseId])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    getInstructorAnalytics({ courseId: selectedCourseId, scope, segment })
      .then((res) => {
        if (!cancelled) setData(res)
      })
      .catch((err) => {
        if (!cancelled) toast(err?.message || 'โหลดข้อมูล Analytics ไม่สำเร็จ')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [selectedCourseId, scope, segment, toast])

  const cohort = data?.cohort || { course: selectedCourseId, enrolled: 0, submitted: 0 }
  const scopeOptions = Array.isArray(data?.scopeOptions) ? data.scopeOptions : [{ id: 'all', label: 'ทั้งเทอม' }]
  const segmentOptions = Array.isArray(data?.segmentOptions) ? data.segmentOptions : [{ id: 'all', label: 'ทั้งห้อง', n: cohort.submitted ?? 0 }]
  const takeaways = Array.isArray(data?.takeaways) ? data.takeaways : []
  const kpis = Array.isArray(data?.kpis) ? data.kpis : []
  const depthTrend = data?.depthTrend || { points: [], target: 70 }
  const depthBins = Array.isArray(data?.depthBins) ? data.depthBins : []
  const bandMeta = data?.bandMeta || {
    flagged: { label: 'Flagged', color: '#E5484D', n: 0 },
    growth: { label: 'Growth', color: '#FF6B11', n: 0 },
    green: { label: 'Green Pass', color: '#0E9F6B', n: 0 },
  }
  const conceptCols = Array.isArray(data?.conceptCols) ? data.conceptCols : []
  const conceptRows = Array.isArray(data?.conceptRows) ? data.conceptRows : []
  const rubricBars = Array.isArray(data?.rubricBars) ? data.rubricBars : []
  const funnel = Array.isArray(data?.funnel) ? data.funnel : []
  const questionTypes = Array.isArray(data?.questionTypes) ? data.questionTypes : []
  const topQuestions = Array.isArray(data?.topQuestions) ? data.topQuestions : []
  const activityHours = Array.isArray(data?.activityHours) ? data.activityHours : []
  const timing = Array.isArray(data?.timing) ? data.timing : []
  const movers = data?.movers || { up: [], down: [] }
  const actions = Array.isArray(data?.actions) ? data.actions : []

  const totalSubmitted = Number(cohort.submitted) || 0

  const scopeLabel = useMemo(
    () => scopeOptions.find((s) => s.id === scope)?.label ?? '',
    [scopeOptions, scope],
  )
  const segmentN = useMemo(
    () => segmentOptions.find((s) => s.id === segment)?.n ?? totalSubmitted,
    [segmentOptions, segment, totalSubmitted],
  )

  const handleExportCsv = async () => {
    if (exporting) return
    setExporting(true)
    try {
      await exportGradebookCsv({ courseId: selectedCourseId })
      toast('ดาวน์โหลดไฟล์ CSV แล้ว')
    } catch (err) {
      toast(err?.message || 'สร้างไฟล์ CSV ไม่สำเร็จ')
    } finally {
      setExporting(false)
    }
  }

  const depthTrendTable = (
    <div className="an-table-wrap">
      <table className="an-table">
        <thead>
          <tr><th>งาน</th><th>กำหนดส่ง</th><th className="an-td-num">ค่าเฉลี่ย</th><th className="an-td-num">p25</th><th className="an-td-num">p75</th><th className="an-td-num">ผู้ส่ง</th></tr>
        </thead>
        <tbody>
          {(depthTrend.points || []).map((p, idx) => (
            <tr key={`${p.code}-${idx}`}>
              <td><b>{p.code}</b> · {p.label}</td>
              <td>{p.due}</td>
              <td className="an-td-num">{p.avg ?? 0}</td>
              <td className="an-td-num">{p.p25 ?? 0}</td>
              <td className="an-td-num">{p.p75 ?? 0}</td>
              <td className="an-td-num">{p.n ?? 0}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )

  const distributionTable = (
    <div className="an-table-wrap">
      <table className="an-table">
        <thead><tr><th>ช่วงคะแนน</th><th>กลุ่ม</th><th className="an-td-num">จำนวน</th><th className="an-td-num">สัดส่วน</th></tr></thead>
        <tbody>
          {depthBins.map((b, idx) => (
            <tr key={b.from ?? idx}>
              <td>{b.from}–{b.to}</td>
              <td>{bandMeta[b.band]?.label || b.band}</td>
              <td className="an-td-num">{b.n ?? 0}</td>
              <td className="an-td-num">{pct(b.n, totalSubmitted)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )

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
              {(r.values || []).map((v, i) => <td key={conceptCols[i] ?? i} className="an-td-num">{v === 0 ? '–' : `${v}%`}</td>)}
              <td className="an-td-num">{r.mastery ?? 0}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )

  const rubricTable = (
    <div className="an-table-wrap">
      <table className="an-table">
        <thead><tr><th>เกณฑ์</th><th className="an-td-num">น้ำหนัก</th><th className="an-td-num">งานนี้</th><th className="an-td-num">งานก่อน</th><th className="an-td-num">เปลี่ยนแปลง</th></tr></thead>
        <tbody>
          {rubricBars.map((r) => (
            <tr key={r.label}>
              <td>{r.label}</td>
              <td className="an-td-num">{r.weight ?? 0}%</td>
              <td className="an-td-num">{r.now ?? 0}%</td>
              <td className="an-td-num">{r.prev ?? 0}%</td>
              <td className="an-td-num" style={{ color: (r.now ?? 0) < (r.prev ?? 0) ? '#C53030' : '#0B7F55' }}>
                {(r.now ?? 0) < (r.prev ?? 0) ? '−' : '+'}{Math.abs((r.now ?? 0) - (r.prev ?? 0))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )

  const funnelTable = (
    <div className="an-table-wrap">
      <table className="an-table">
        <thead><tr><th>ขั้นการคิด</th><th className="an-td-num">คน</th><th className="an-td-num">% ของผู้ส่ง</th><th className="an-td-num">หลุดจากขั้นก่อน</th></tr></thead>
        <tbody>
          {funnel.map((f, i) => (
            <tr key={f.stage}>
              <td>{f.stage}</td>
              <td className="an-td-num">{f.n ?? 0}</td>
              <td className="an-td-num">{pct(f.n, funnel[0]?.n || 0)}%</td>
              <td className="an-td-num">{i ? Math.max(0, (funnel[i - 1]?.n ?? 0) - (f.n ?? 0)) : '–'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )

  const questionTable = (
    <div className="an-table-wrap">
      <table className="an-table">
        <thead><tr><th>ชนิดคำถาม</th><th className="an-td-num">ถาม (ครั้ง)</th><th className="an-td-num">Breakthrough</th><th className="an-td-num">ครั้งที่ได้ผล</th></tr></thead>
        <tbody>
          {questionTypes.map((q) => (
            <tr key={q.id || q.label}>
              <td>{q.label}</td>
              <td className="an-td-num">{q.asked ?? 0}</td>
              <td className="an-td-num">{q.breakthrough ?? 0}%</td>
              <td className="an-td-num">{Math.round(((Number(q.asked) || 0) * (Number(q.breakthrough) || 0)) / 100)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )

  const timingDenom = totalSubmitted > 0 ? totalSubmitted : Math.max(1, timing.reduce((s, t) => s + (Number(t.v) || 0), 0))
  const activityTable = (
    <div className="an-table-wrap">
      <table className="an-table">
        <thead><tr><th>กลุ่มตามเวลาส่ง</th><th className="an-td-num">จำนวน</th><th className="an-td-num">สัดส่วน</th><th className="an-td-num">depth เฉลี่ย</th></tr></thead>
        <tbody>
          {timing.map((t) => (
            <tr key={t.k}>
              <td>{t.k}</td>
              <td className="an-td-num">{t.v ?? 0}</td>
              <td className="an-td-num">{pct(t.v, timingDenom)}%</td>
              <td className="an-td-num">{t.depth ?? 0}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )

  const moversTable = (
    <div className="an-table-wrap">
      <table className="an-table">
        <thead><tr><th>นักศึกษา</th><th>รหัส</th><th className="an-td-num">ก่อน</th><th className="an-td-num">หลัง</th><th className="an-td-num">เปลี่ยน</th><th>หมายเหตุ</th></tr></thead>
        <tbody>
          {[...(movers.up || []), ...(movers.down || [])].map((s) => (
            <tr key={s.userId || s.id || s.name}>
              <td>{s.name}</td>
              <td>{s.studentId || s.id}</td>
              <td className="an-td-num">{s.from ?? 0}</td>
              <td className="an-td-num">{s.to ?? 0}</td>
              <td className="an-td-num" style={{ color: (s.to ?? 0) > (s.from ?? 0) ? '#0B7F55' : '#C53030' }}>
                {(s.to ?? 0) > (s.from ?? 0) ? '+' : '−'}{Math.abs((s.to ?? 0) - (s.from ?? 0))}
              </td>
              <td style={{ whiteSpace: 'normal' }}>{s.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )

  return (
    <>
      <main className="main an-main">
          {/* ── head ── */}
          <div className="an-head an-in">
            <div className="an-head__text">
              <span className="an-kicker"><i className="an-kicker__dot" /> Analytics · {selectedCourseId}</span>
              <h1>Learning Analytics <span>· {cohort.course || selectedCourseId}</span></h1>
              <p>
                ห้องนี้คิดลึกขึ้นไหม ติดตรงไหน และควรแก้อะไรก่อน — สรุปจาก {cohort.submitted ?? 0} จาก {cohort.enrolled ?? 0} ฉบับที่ส่งแล้ว
              </p>
            </div>
            <div className="an-head__actions">
              <button className="an-btn" onClick={handleExportCsv} disabled={exporting}>
                <IconDownload size={14} /> {exporting ? 'กำลังสร้าง…' : 'CSV'}
              </button>
              <button className="an-btn an-btn--primary" onClick={handleExportCsv} disabled={exporting}>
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
                    {o.label}{o.n !== undefined ? <small>{o.n}</small> : null}
                  </button>
                ))}
              </div>
            </div>

            <span className="an-scope__spacer" />
            <span className="an-scope__note">
              <IconCalendar size={12} /> {scopeLabel || scope} · {segmentN} คน · {loading ? 'กำลังโหลด…' : 'อัปเดตล่าสุด'}
            </span>
          </div>

          {!loading && totalSubmitted === 0 && (
            <div className="card" style={{
              padding:'22px 20px', textAlign:'center',
              background:'linear-gradient(180deg, #fff, #FFF9F3)',
              border:'1px dashed #FFD9BE', display:'grid', placeItems:'center', gap:6,
            }}>
              <strong style={{ fontSize:15, fontWeight:800 }}>ยังไม่มีงานที่ส่งในวิชา {selectedCourseId}</strong>
              <span style={{ fontSize:12.5, color:'var(--muted)' }}>
                เมื่อนักศึกษาส่ง Thought Canvas ในรายวิชานี้ กราฟแนวโน้ม จุดสะดุด และข้อมูล Rubric จะแสดงที่นี่โดยอัตโนมัติ
              </span>
            </div>
          )}

          {/* ── สรุปสิบวินาที ── */}
          <div className="an-sec an-in" style={{ '--d': '90ms' }}>
            <span style={{ color: '#FF8A1A', display: 'inline-flex' }}><IconSparkles size={16} /></span>
            <h2>สรุปสั้น</h2>
            <p>สี่เรื่องที่ควรรู้ก่อนเปิดกราฟ</p>
            <span className="an-sec__rule" />
          </div>

          <div className="an-take">
            {takeaways.map((t, i) => {
              const tone = TAKE_TONE[t.tone] || TAKE_TONE.info
              const c = TONE[tone.key] || TONE.blue
              return (
                <article key={`${t.title}-${i}`} className="an-take__card an-in"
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
              const c = TONE[k.tone] || TONE.brand
              const Icon = KPI_ICON[k.icon] || IconBrain
              return (
                <article key={k.id} className="an-kpi an-in"
                  style={{ '--tone': c.c, '--tone-bg': c.bg, '--tone-line': c.l, '--d': `${180 + i * 60}ms` }}>
                  <div className="an-kpi__top">
                    <span className="an-kpi__icon"><Icon size={16} /></span>
                    <span className="an-kpi__label">{k.label}</span>
                  </div>
                  <div className="an-kpi__val">{k.value ?? 0} <small>{k.unit}</small></div>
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
            <p>แนวโน้มตลอดเทอม และการกระจายของงานที่เลือก</p>
            <span className="an-sec__rule" />
          </div>

          <div className="an-grid">
            <Panel
              span="an-col-2" delay={240}
              title={<>แนวโน้ม Cognitive Depth <span style={{ color: 'var(--muted)', display: 'inline-flex' }}><IconInfo size={12} /></span></>}
              sub="ค่าเฉลี่ยของห้องพร้อมช่วงกลาง 50% — ช่วงที่แคบลงแปลว่าห้องตามกันติดขึ้น"
              table={depthTrendTable}
            >
              <DepthTrend depthTrend={depthTrend} />
            </Panel>

            <Panel
              delay={300}
              title={`การกระจาย (${scopeLabel || 'ทั้งห้อง'})`}
              sub="นักศึกษาแต่ละคนตกอยู่ช่วงคะแนนไหน"
              table={distributionTable}
            >
              <Distribution depthBins={depthBins} bandMeta={bandMeta} />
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
              <Heatmap conceptCols={conceptCols} conceptRows={conceptRows} />
            </Panel>

            <Panel
              delay={420}
              title="คะแนนตามเกณฑ์ rubric"
              sub="คิดเป็น % ของน้ำหนักเต็มในแต่ละเกณฑ์"
              table={rubricTable}
            >
              <RubricBars rubricBars={rubricBars} scopeLabel={scopeLabel} />
            </Panel>

            <Panel
              delay={460}
              title="ขั้นการคิดที่ไปถึง"
              sub="แต่ละขั้นเหลือคนเท่าไร — จุดที่หายไปมากที่สุดคือจุดที่ควรแทรก"
              table={funnelTable}
            >
              <Funnel funnel={funnel} />
            </Panel>

            <Panel
              delay={500}
              title="คำถามแบบไหนได้ผล"
              sub="สัดส่วนคำถามที่ทำให้เกิดการแก้แนวคิดจริง"
              table={questionTable}
            >
              <QuestionTypes questionTypes={questionTypes} />
            </Panel>

            <Panel
              delay={540}
              title="ช่วงเวลาที่ห้องนี้คิดจริง"
              sub="กิจกรรมรายชั่วโมง และความสัมพันธ์ระหว่างเวลาส่งกับความลึก"
              table={activityTable}
            >
              <Activity activityHours={activityHours} timing={timing} totalSubmitted={totalSubmitted} />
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
              <TopQuestions topQuestions={topQuestions} questionTypes={questionTypes} />
            </Panel>

            <Panel
              delay={620}
              title="คนที่ขยับมากที่สุด"
              sub="เทียบ depth ระหว่างรอบก่อนหน้ากับปัจจุบัน"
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
              {actions.length === 0 ? (
                <EmptyNote text="ยังไม่มีรายการแนะนำเพิ่มเติม" />
              ) : actions.map((a, i) => (
                <button key={a.label} className="an-act__item" onClick={() => navigate(a.to || '/dashboard')}>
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
            ไม่ใช่ความถูกของคำตอบสุดท้าย · ตัวเลขทั้งหมดคิดจากผู้ส่งจริง {totalSubmitted} คน
          </p>
      </main>

      {toastMsg && (
        <div style={{
          position: 'fixed', bottom: 18, left: '50%', transform: 'translateX(-50%)',
          background: 'var(--text)', color: '#fff', padding: '10px 16px', borderRadius: 999,
          fontSize: 13, fontWeight: 600, boxShadow: '0 8px 24px rgba(0,0,0,.2)', zIndex: 50,
        }}>{toastMsg}</div>
      )}
    </>
  )
}
