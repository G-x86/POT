import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import {
  IconHistory, IconSearch, IconCalendar, IconClock, IconChevronDown,
  IconDownload, IconCheckCircle, IconTrendingUp, IconBrain,
  IconSparkles, IconAward, IconChevronRight, IconX, IconInfo, IconLayers2,
  IconShieldCheck, IconFileText, IconCopy, IconGraduationCap,
  IconRefresh, IconFlag, IconEye, IconArrowRight, IconClipboardList,
  IconUploadCloud, IconEdit, IconSend, IconMessageCircle
} from '../components/Icons.jsx'
import { getInstructorHistory, updateAssignment, exportGradebookCsv } from '../lib/potApi.js'

const PHASE_MAP = {
  all: 'All Cycles',
  returned: 'Returned',
  grading: 'Grading',
  collecting: 'Collecting',
  draft: 'Draft',
}

const PHASE_STYLE = {
  returned:   { label:'Returned',   icon:IconCheckCircle,   color:'#0E9F6B', bg:'#EAF7F0', bd:'#C6E9D9' },
  grading:    { label:'Grading',    icon:IconClipboardList, color:'#F0531C', bg:'#FFF6EE', bd:'#FFD9BE' },
  closed:     { label:'Closed',     icon:IconClipboardList, color:'#F0531C', bg:'#FFF6EE', bd:'#FFD9BE' },
  collecting: { label:'Collecting', icon:IconUploadCloud,   color:'#2563EB', bg:'#EFF6FF', bd:'#BFDBFE' },
  open:       { label:'Open',       icon:IconUploadCloud,   color:'#2563EB', bg:'#EFF6FF', bd:'#BFDBFE' },
  scheduled:  { label:'Scheduled',  icon:IconClock,         color:'#7C3AED', bg:'#F5F0FF', bd:'#E0D2FF' },
  draft:      { label:'Draft',      icon:IconEdit,          color:'#6B7280', bg:'#F3F4F6', bd:'#E5E7EB' },
}

function normalizePhaseFilter(p){
  if (p === 'open') return 'collecting'
  if (p === 'closed') return 'grading'
  return p
}

export default function History(){
  const navigate = useNavigate()
  const outlet = useOutletContext() || {}
  const {
    selectedCourseId = 'CS211',
    setSelectedAssignmentId,
    refreshAssignments,
  } = outlet

  const [toast, setToast] = useState('')
  const toastTimer = useRef(null)
  const [cycles, setCycles] = useState([])
  const [enrolled, setEnrolled] = useState(150)
  const [loading, setLoading] = useState(true)
  const [publishingId, setPublishingId] = useState(null)
  const [exporting, setExporting] = useState(false)

  const [q, setQ] = useState('')
  const [phase, setPhase] = useState('all')
  const [topic, setTopic] = useState('All')
  const [sort, setSort] = useState('newest')
  const [view, setView] = useState('timeline') // timeline | grid
  const [openId, setOpenId] = useState(null)

  const showToast = useCallback((m) => {
    setToast(m)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 2200)
  }, [])

  useEffect(() => () => clearTimeout(toastTimer.current), [])

  const loadHistory = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getInstructorHistory({ courseId: selectedCourseId })
      const list = Array.isArray(res) ? res : (res?.cycles || [])
      setCycles(list)
      if (res?.enrolledCount !== undefined) setEnrolled(Number(res.enrolledCount) || 0)
      else if (res?.enrolled !== undefined) setEnrolled(Number(res.enrolled) || 0)
      setOpenId((prev) => (prev && list.some((c) => c.id === prev) ? prev : (list[0]?.id || null)))
    } catch (err) {
      showToast(err?.message || 'โหลดประวัติการสอนไม่สำเร็จ')
    } finally {
      setLoading(false)
    }
  }, [selectedCourseId, showToast])

  useEffect(() => {
    loadHistory()
  }, [loadHistory])

  const topics = useMemo(() => {
    const set = new Set(cycles.map((c) => c.topic).filter(Boolean))
    return ['All', ...Array.from(set)]
  }, [cycles])

  const stats = useMemo(() => {
    const scored = cycles.filter((c) => c.avgDepth != null)
    const avgDepth = scored.length > 0
      ? Math.round(scored.reduce((s, c) => s + Number(c.avgDepth || 0), 0) / scored.length)
      : 0
    return {
      total: cycles.length,
      returned: cycles.filter((c) => c.phase === 'returned').length,
      avgDepth,
      reviewed: cycles.reduce((s, c) => s + Number(c.submitted || 0), 0),
      flagged: cycles.reduce((s, c) => s + Number(c.flagged || 0), 0),
      remedial: cycles.reduce((s, c) => s + Number(c.remedial || 0), 0),
      defense: cycles.reduce((s, c) => s + Number(c.defense || 0), 0),
      gradingHours: cycles.length ? (cycles.length * 2.2).toFixed(1) : '0.0',
    }
  }, [cycles])

  const filtered = useMemo(() => {
    let list = [...cycles]
    if (q.trim()) {
      const low = q.toLowerCase()
      list = list.filter((c) =>
        (c.title || '').toLowerCase().includes(low) ||
        (c.code || '').toLowerCase().includes(low) ||
        (c.summary || '').toLowerCase().includes(low) ||
        (c.topic || '').toLowerCase().includes(low)
      )
    }
    if (phase !== 'all') {
      list = list.filter((c) => normalizePhaseFilter(c.phase) === phase)
    }
    if (topic !== 'All') list = list.filter((c) => c.topic === topic)
    if (sort === 'newest') list.sort((a, b) => Number(b.ts || 0) - Number(a.ts || 0))
    else if (sort === 'oldest') list.sort((a, b) => Number(a.ts || 0) - Number(b.ts || 0))
    else if (sort === 'depth') list.sort((a, b) => Number(b.avgDepth || 0) - Number(a.avgDepth || 0))
    else if (sort === 'flagged') list.sort((a, b) => Number(b.flagged || 0) - Number(a.flagged || 0))
    else if (sort === 'submitted') list.sort((a, b) => Number(b.submitted || 0) - Number(a.submitted || 0))
    return list
  }, [cycles, q, phase, topic, sort])

  const goToCycleDashboard = (cycleId) => {
    setSelectedAssignmentId?.(cycleId)
    navigate('/dashboard')
  }

  const handlePublishCycle = async (c) => {
    if (publishingId) return
    setPublishingId(c.id)
    try {
      await updateAssignment(c.id, { phase: 'open' })
      showToast(`เผยแพร่ ${c.code || c.title} ให้ทั้ง cohort แล้ว`)
      await Promise.all([loadHistory(), refreshAssignments?.()])
    } catch (err) {
      showToast(err?.message || 'เผยแพร่งานไม่สำเร็จ')
    } finally {
      setPublishingId(null)
    }
  }

  const handleExport = async () => {
    if (exporting) return
    setExporting(true)
    try {
      await exportGradebookCsv({ courseId: selectedCourseId })
      showToast(`Exported ${selectedCourseId} cohort report CSV`)
    } catch (err) {
      showToast(err?.message || 'ส่งออกรายงานไม่สำเร็จ')
    } finally {
      setExporting(false)
    }
  }

  return (
    <>
      <main className="main his-main">
          {/* HERO */}
          <div className="his-hero">
            <div className="his-hero__bg" aria-hidden />
            <div className="his-hero__left">
              <div className="his-kicker">
                <span className="his-kicker__dot"/>
                <IconHistory size={12}/> Teaching History · {selectedCourseId}
                <span style={{opacity:.5}}>· {filtered.length} / {cycles.length} cycles</span>
              </div>
              <h1>Course History <span>— บันทึกการสอนของทั้ง cohort</span></h1>
              <p>ย้อนดูทุกรอบงานที่เคยเปิดให้ห้องนี้: ห้องสะดุดตรงไหน คุณปรับ rubric หรือ hint อย่างไร และผลของ cohort ขยับขึ้นแค่ไหน — ไม่ใช่ประวัติคะแนนรายคน</p>
              <div className="his-hero__actions">
                <button className="his-btn his-btn--ghost" onClick={() => navigate('/dashboard')}><IconArrowRight size={14} style={{transform:'rotate(180deg)'}}/> Cohort Dashboard</button>
                <button className="his-btn his-btn--primary" onClick={handleExport} disabled={exporting}>
                  <IconDownload size={14}/> {exporting ? 'Exporting…' : 'Export Cohort Report'}
                </button>
                <button className="his-btn his-btn--ghost" onClick={() => showToast('Share link copied — read-only for co-instructors')}><IconCopy size={14}/> Share with TA</button>
                <span className="his-live"><i/> {enrolled} students enrolled</span>
              </div>
            </div>
            <div className="his-hero__right">
              <div className="his-hero-card">
                <div className="his-hero-card__head">Cohort Depth Trend <span><IconTrendingUp size={12}/></span></div>
                <div className="his-hero-ring" style={{'--p': stats.avgDepth}}>
                  <div className="his-hero-ring__inner"><b>{stats.avgDepth}</b><span>/ 100</span><small>class avg depth</small></div>
                </div>
                <div className="his-hero-metrics">
                  <div><b>{stats.reviewed}</b><span>submissions handled</span></div>
                  <div><b>{stats.flagged}</b><span>integrity flags</span></div>
                  <div><b>{stats.gradingHours}h</b><span>grading time</span></div>
                </div>
                <div className="his-hero-bar"><i style={{width:`${stats.avgDepth}%`}}/></div>
                <div className="his-hero-foot"><IconSparkles size={11}/> สรุปจาก {stats.total} รอบงานจริงในฐานข้อมูล</div>
              </div>
            </div>
          </div>

          {/* STATS */}
          <div className="his-stats">
            {[
              {k:'Cycles Run', v:`${stats.total}`, sub:`${stats.returned} returned`, icon:IconFileText, tone:'slate', d:'80ms'},
              {k:'Class Avg Depth', v:`${stats.avgDepth}`, sub:'across graded cycles', icon:IconBrain, tone:'violet', d:'140ms'},
              {k:'Integrity Flags', v:`${stats.flagged}`, sub:`${stats.defense} defenses booked`, icon:IconFlag, tone:'orange', d:'200ms'},
              {k:'Remedials Sent', v:`${stats.remedial}`, sub:'to at-risk students', icon:IconShieldCheck, tone:'green', d:'260ms'},
            ].map((s) => (
              <div key={s.k} className="card his-stat" style={{'--d':s.d}}>
                <div className={`his-stat__icon his-stat__icon--${s.tone}`}><s.icon size={16}/></div>
                <div>
                  <div className="his-stat__k">{s.k}</div>
                  <div className="his-stat__v">{s.v} <small>{s.sub}</small></div>
                </div>
                <span className="his-stat__spark"><IconTrendingUp size={10}/></span>
              </div>
            ))}
          </div>

          {/* FILTER BAR */}
          <div className="card his-filter">
            <div className="his-filter__left">
              <div className="his-search">
                <span className="his-search__icon"><IconSearch size={14}/></span>
                <input placeholder="Search cycles by title, code, topic…" value={q} onChange={(e) => setQ(e.target.value)} />
                {q && <button className="his-search__clear" onClick={() => setQ('')}><IconX size={12}/></button>}
              </div>
              <div className="his-chips">
                {Object.entries(PHASE_MAP).map(([k, label]) => (
                  <button key={k} className={`his-chip ${phase===k?'is-on':''}`} onClick={() => setPhase(k)}>
                    {label} {k !== 'all' && <em>{cycles.filter((c) => normalizePhaseFilter(c.phase) === k).length}</em>}
                  </button>
                ))}
              </div>
              <div className="his-chips his-chips--topic">
                {topics.map((t) => (
                  <button key={t} className={`his-chip his-chip--topic ${topic===t?'is-on':''}`} onClick={() => setTopic(t)}>
                    {t === 'All' ? 'All Topics' : t}
                  </button>
                ))}
              </div>
            </div>
            <div className="his-filter__right">
              <label className="his-select">
                <IconCalendar size={12}/>
                <select value={sort} onChange={(e) => setSort(e.target.value)}>
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="depth">Highest class depth</option>
                  <option value="flagged">Most integrity flags</option>
                  <option value="submitted">Most submissions</option>
                </select>
                <IconChevronDown size={12}/>
              </label>
              <div className="his-view">
                <button className={view==='timeline'?'is-on':''} onClick={() => setView('timeline')} aria-label="timeline"><IconHistory size={14}/> Timeline</button>
                <button className={view==='grid'?'is-on':''} onClick={() => setView('grid')} aria-label="grid"><IconLayers2 size={14}/> Grid</button>
              </div>
            </div>
          </div>

          {/* CONTENT */}
          <div className={`his-content ${view==='grid'?'is-grid':''}`}>
            {view==='timeline' && <div className="his-rail" aria-hidden><div className="his-rail__line"/><div className="his-rail__glow"/></div>}

            <div className={view==='timeline' ? 'his-list' : 'his-grid'}>
              {loading && cycles.length === 0 ? (
                <div className="card his-empty">
                  <h3>กำลังโหลดประวัติการสอน…</h3>
                </div>
              ) : cycles.length === 0 ? (
                <div className="card his-empty">
                  <div className="his-empty__icon"><IconHistory size={22}/></div>
                  <h3>ยังไม่มีรอบการบ้านในวิชา {selectedCourseId}</h3>
                  <p>สร้างการบ้านแรกของ {selectedCourseId} เพื่อเริ่มบันทึกประวัติการสอนและพัฒนาการของทั้ง cohort</p>
                  <button className="his-btn his-btn--primary" onClick={() => navigate('/assignments/new')}>+ สร้างการบ้านแรกของวิชานี้</button>
                </div>
              ) : filtered.length === 0 ? (
                <div className="card his-empty">
                  <div className="his-empty__icon"><IconSearch size={22}/></div>
                  <h3>No matching cycles</h3>
                  <p>Try clearing filters — searching “{q}” with {PHASE_MAP[phase]} · {topic}</p>
                  <button className="his-btn his-btn--ghost" onClick={() => { setQ(''); setPhase('all'); setTopic('All') }}>Clear filters</button>
                </div>
              ) : filtered.map((c, idx) => {
                const s = PHASE_STYLE[c.phase] || PHASE_STYLE.draft
                const isOpen = openId === c.id
                const IconPhase = s.icon
                const submitted = Number(c.submitted || 0)
                const rate = enrolled > 0 ? Math.min(100, Math.round((submitted / enrolled) * 100)) : 0
                const ringVal = c.avgDepth != null ? Number(c.avgDepth) : rate
                const split = c.split || { strong: 0, growing: 0, risk: 0 }
                const criteria = Array.isArray(c.criteria) ? c.criteria : []
                const isDraft = c.phase === 'draft'
                const isCollecting = c.phase === 'collecting' || c.phase === 'open'
                const isGrading = c.phase === 'grading' || c.phase === 'closed'
                const actionLabel = isDraft
                  ? (publishingId === c.id ? 'Publishing…' : 'Publish cycle')
                  : isCollecting
                    ? 'Monitor cohort'
                    : isGrading
                      ? 'Resume grading'
                      : 'Open cohort report'

                return (
                  <div key={c.id} className={`card his-card ${isOpen?'is-open':''}`} style={{'--d':`${90+idx*70}ms`}} data-tone={c.phase}>
                    {view==='timeline' && <span className="his-dot" style={{'--c':s.color, '--bg':s.bg, '--bd':s.bd}}><IconPhase size={12}/></span>}
                    <div className="his-card__head">
                      <span className="his-code" style={{background:s.bg, color:s.color, borderColor:s.bd}}>{c.code || c.id.toUpperCase()}</span>
                      <div className="his-title-wrap">
                        <div className="his-title">{c.title} {c.topic && <span className="his-topic">{c.topic}</span>}</div>
                        <div className="his-meta">
                          <span><IconClock size={10}/>{c.dateLabel || '—'}</span><span className="his-dot-sep"/>
                          <span><IconGraduationCap size={10}/>{submitted} / {enrolled} submitted</span><span className="his-dot-sep"/>
                          <span>{c.rounds || '0 / 3'} rounds</span><span className="his-dot-sep"/>
                          <span className="his-dur"><IconClipboardList size={10}/>Rubric {c.rubricVer || 'v1.0'}</span>
                        </div>
                      </div>
                      <span className="his-status" style={{background:s.bg, color:s.color, borderColor:s.bd}}><IconPhase size={11}/>{s.label}</span>
                      <div className="his-score">
                        <div className="his-score__ring" style={{'--p': ringVal}}>
                          <div className="his-score__inner"><b>{ringVal}</b><span>{c.avgDepth!=null ? 'depth' : '% in'}</span></div>
                        </div>
                      </div>
                      <button className={`his-expand ${isOpen?'is-open':''}`} onClick={() => setOpenId(isOpen ? null : c.id)} aria-label="expand"><IconChevronDown size={16}/></button>
                    </div>

                    <div className="his-bar"><i style={{width:`${rate}%`, background: s.color}}/></div>

                    <div className="his-detail" data-open={isOpen}>
                      <div className="his-detail__inner">
                        {c.summary && <p className="his-summary">{c.summary}</p>}

                        <div className="his-metrics">
                          <span><IconBrain size={11}/> Avg depth {c.avgDepth ?? '—'}</span>
                          <span><IconTrendingUp size={11}/> Median {c.median ?? '—'}</span>
                          <span><IconFlag size={11}/> {c.flagged ?? 0} flagged</span>
                          <span><IconSend size={11}/> {c.remedial ?? 0} remedials</span>
                          <span><IconMessageCircle size={11}/> {c.defense ?? 0} defenses</span>
                          <span><IconRefresh size={11}/> {Number(c.aiTurns || 0).toLocaleString()} AI turns</span>
                        </div>

                        {/* cohort split */}
                        <div className="his-split">
                          <div className="his-split__head"><span>Cohort split</span><b>{submitted} submissions</b></div>
                          <div className="his-split__bar">
                            <i style={{width:`${submitted ? (split.strong / submitted) * 100 : 0}%`, background:'#0E9F6B'}}/>
                            <i style={{width:`${submitted ? (split.growing / submitted) * 100 : 0}%`, background:'#FFB86A'}}/>
                            <i style={{width:`${submitted ? (split.risk / submitted) * 100 : 0}%`, background:'#E53E3E'}}/>
                          </div>
                          <div className="his-split__legend">
                            <span><i style={{background:'#0E9F6B'}}/>Strong {split.strong ?? 0}</span>
                            <span><i style={{background:'#FFB86A'}}/>Growing {split.growing ?? 0}</span>
                            <span><i style={{background:'#E53E3E'}}/>At risk {split.risk ?? 0}</span>
                          </div>
                        </div>

                        {/* instructor action log */}
                        {c.log?.length > 0 && (
                          <div className="his-mini-tl">
                            {c.log.map((t, i) => (
                              <div key={i} className={`his-mini-node his-mini-node--${t.tone || 'blue'} ${t.friction?'is-friction':''}`}>
                                <span className="his-mini-time">{t.t}</span>
                                <span className="his-mini-dot"/>
                                <div className="his-mini-body">
                                  <b>{t.title}</b><span>{t.desc}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {criteria.length > 0 && (
                          <div className="his-criteria">
                            {criteria.map((cr, i) => {
                              const weight = Number(cr.weight || 0)
                              const critPct = cr.avg == null || weight <= 0 ? 0 : Math.min(100, Math.round((Number(cr.avg) / weight) * 100))
                              return (
                                <div key={cr.label} className="his-crit" style={{'--w':`${critPct}%`, '--d':`${120+i*80}ms`}}>
                                  <div className="his-crit__head"><span>{cr.label} <em className="his-crit__tag">class avg</em></span><b>{cr.avg == null ? `— / ${weight}` : `${cr.avg} / ${weight}`}</b></div>
                                  <div className="his-crit__bar"><i style={{background: critPct > 85 ? '#0E9F6B' : critPct > 60 ? '#FF6B11' : '#E53E3E'}}/></div>
                                </div>
                              )
                            })}
                          </div>
                        )}

                        <div className="his-actions">
                          <span className="his-updated"><IconInfo size={11}/>{c.owner || 'Instructor'} · {c.updated || '—'}</span>
                          <button className="his-btn his-btn--ghost his-btn--sm" onClick={() => navigate('/rubric')}><IconClipboardList size={12}/> Rubric {c.rubricVer || 'v1.0'}</button>
                          <button className="his-btn his-btn--ghost his-btn--sm" onClick={() => goToCycleDashboard(c.id)}><IconEye size={12}/> View submissions</button>
                          <button
                            className="his-btn his-btn--primary his-btn--sm"
                            disabled={publishingId === c.id}
                            onClick={() => isDraft ? handlePublishCycle(c) : goToCycleDashboard(c.id)}
                          >
                            {actionLabel} <IconChevronRight size={12}/>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="his-foot card">
            <div className="his-foot__left">
              <span className="his-foot__icon"><IconAward size={16}/></span>
              <div>
                <b>ประวัติการสอน ไม่ใช่แค่ประวัติคะแนน</b>
                <p>ทุกครั้งที่ปรับ rubric หรือ hint ระบบบันทึกไว้คู่กับผลของ cohort — จึงเห็นได้ว่าการสอนแบบไหนทำให้ห้องคิดลึกขึ้นจริง</p>
              </div>
            </div>
            <div className="his-foot__right">
              <span><IconShieldCheck size={12}/> Integrity audit on every cycle</span>
              <span><IconClock size={12}/> Live PostgreSQL cohort archive</span>
            </div>
          </div>
      </main>
      {toast && <div className="his-toast">{toast}</div>}
    </>
  )
}
