import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  IconClipboardList, IconSearch, IconX, IconChevronDown, IconPlus, IconTrash,
  IconEdit, IconCheck, IconGrip, IconArrowUp, IconMessageCircle, IconCalendar,
  IconClock, IconSparkles, IconInfo, IconBrain, IconEye, IconSend, IconLightbulb,
  IconAlertTriangle, IconRefresh, IconTarget, IconFileText, IconArrowRight,
  IconCheckCircle, IconUploadCloud, IconLayers2, IconSave
} from '../components/Icons.jsx'
import CohortTopBar from '../components/CohortTopBar.jsx'
import CohortSidebar from '../components/CohortSidebar.jsx'
import {
  QUESTION_TYPES, DIFFICULTIES, getType, getDifficulty,
  loadBank, saveBank, loadOrder, saveOrder, loadSort, saveSort, makeQuestion,
} from '../questions.js'
import './Assignments.css'

/* Instructor-side assignment library. Ids match the cycles History.jsx shows
   and the seed keys in questions.js, so the same A2 is the same A2 everywhere. */

const PHASE_STYLE = {
  draft:     { label:'Draft',     icon:IconEdit,        color:'#6B7280', bg:'#F3F4F6', bd:'#E5E7EB' },
  scheduled: { label:'Scheduled', icon:IconClock,       color:'#7C3AED', bg:'#F5F0FF', bd:'#E0D2FF' },
  open:      { label:'Open',      icon:IconUploadCloud, color:'#2563EB', bg:'#EFF6FF', bd:'#BFDBFE' },
  closed:    { label:'Closed',    icon:IconCheckCircle, color:'#0E9F6B', bg:'#EAF7F0', bd:'#C6E9D9' },
}
const PHASE_FILTERS = [
  ['all', 'All'], ['draft', 'Draft'], ['scheduled', 'Scheduled'], ['open', 'Open'], ['closed', 'Closed'],
]

const ASSIGNMENTS = [
  {
    id:'a5', code:'A5', title:'Consensus Under Partition', topic:'Distributed',
    phase:'scheduled', due:'10 Oct 2025', dueTs:20251010, updated:'ตั้งเวลาเผยแพร่ 28 ก.ย.',
    rubric:'CS211 · HW03 — Concurrency', rounds:'0 / 3',
    summary:'รอบต่อไปของเทอม — เปิดอัตโนมัติหลัง A4 ปิดรับ ยังเพิ่มคำถามได้จนถึงวันเผยแพร่',
  },
  {
    id:'a4', code:'A4', title:'Distributed Consensus Sketch', topic:'Distributed',
    phase:'draft', due:'26 Sep 2025', dueTs:20250926, updated:'แก้ไขล่าสุด 2 วันก่อน',
    rubric:'v2.1 draft', rounds:'0 / 3',
    summary:'ยังเป็นร่าง — โจทย์พร้อมแล้ว แต่ยังไม่มีคำถามนำในชุดนี้เลย',
  },
  {
    id:'a2', code:'A2', title:'Concurrent Task Scheduler', topic:'Concurrency',
    phase:'open', due:'12 Sep 2025', dueTs:20250912, updated:'กำลังรับงาน · ปิดรับใน 3 วัน',
    rubric:'CS211 · HW03 — Concurrency', rounds:'2 / 3',
    summary:'68% ของห้องสะดุดที่ shared resource เดิม — เพิ่มคำถามชี้เป้าได้ทันทีระหว่างรอบยังเปิด',
  },
  {
    id:'a3', code:'A3', title:'Cache Eviction Policy', topic:'Cache',
    phase:'closed', due:'05 Sep 2025', dueTs:20250905, updated:'ตรวจแล้ว 88 / 143 ฉบับ',
    rubric:'v2.0', rounds:'3 / 3',
    summary:'ปิดรับแล้วกำลังตรวจ — คำถามที่เพิ่มตอนนี้จะถูกใช้เป็น template ของรอบหน้า',
  },
  {
    id:'a1', code:'A1', title:'Graph Traversal Trade-offs', topic:'Graph',
    phase:'closed', due:'29 Aug 2025', dueTs:20250829, updated:'คืนคะแนนครบทุกคนแล้ว',
    rubric:'v1.3', rounds:'3 / 3',
    summary:'ห้องเลือก BFS/DFS ถูกจังหวะขึ้น แต่ยังอธิบายต้นทุนหน่วยความจำได้ไม่ชัด',
  },
  {
    id:'a0', code:'A0', title:'Complexity Warm-up', topic:'Complexity',
    phase:'closed', due:'18 Aug 2025', dueTs:20250818, updated:'คืนคะแนนครบทุกคนแล้ว',
    rubric:'v1.2', rounds:'2 / 2',
    summary:'งานอุ่นเครื่องของเทอม ใช้เป็น baseline ของ cohort นี้',
  },
]

const IDS = ASSIGNMENTS.map(a => a.id)
const byId = Object.fromEntries(ASSIGNMENTS.map(a => [a.id, a]))

/* Starter questions the composer can prefill — plain templates, not AI output. */
const STARTERS = [
  { type:'socratic', level:'core',    text:'อะไรคือสมมติฐานที่คุณยังไม่ได้ตรวจสอบในแนวทางนี้?' },
  { type:'edge',     level:'stretch', text:'มีเคสไหนที่ทำให้วิธีของคุณพังทั้งที่ผลลัพธ์ยังดูถูกต้อง?' },
  { type:'reflect',  level:'core',    text:'เทียบกับรอบก่อนหน้า อะไรคือหลักฐานที่ทำให้คุณเปลี่ยนใจ?' },
]

const TYPE_ICON = {
  socratic: IconMessageCircle,
  concept:  IconTarget,
  edge:     IconAlertTriangle,
  reflect:  IconRefresh,
}

const emptyDraft = { text:'', type:'socratic', level:'core' }

export default function Assignments(){
  const navigate = useNavigate()
  const composerRef = useRef(null)
  const toastTimer = useRef(null)

  const [menuOpen, setMenuOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [query, setQuery] = useState('')
  const [phase, setPhase] = useState('all')
  const [sort, setSort] = useState(() => loadSort('due'))
  const [openId, setOpenId] = useState('a2')

  const [bank, setBank] = useState(() => loadBank())
  const [order, setOrder] = useState(() => loadOrder(IDS))
  const [draft, setDraft] = useState(emptyDraft)
  const [editing, setEditing] = useState(null)   // { id, text }

  useEffect(() => { saveBank(bank) }, [bank])
  useEffect(() => { saveOrder(order) }, [order])
  useEffect(() => { saveSort(sort) }, [sort])

  const say = (msg) => {
    setToast(msg)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 2200)
  }
  const questionsOf = (id) => bank[id] || []

  const stats = useMemo(() => ({
    total: ASSIGNMENTS.length,
    open: ASSIGNMENTS.filter(a => a.phase === 'open').length,
    questions: IDS.reduce((n, id) => n + (bank[id]?.length || 0), 0),
    bare: IDS.filter(id => !(bank[id]?.length)).length,
  }), [bank])

  const list = useMemo(() => {
    let rows = order.map(id => byId[id]).filter(Boolean)
    const low = query.trim().toLowerCase()
    if(low){
      rows = rows.filter(a =>
        a.title.toLowerCase().includes(low) ||
        a.code.toLowerCase().includes(low) ||
        a.topic.toLowerCase().includes(low) ||
        (bank[a.id] || []).some(q => q.text.toLowerCase().includes(low))
      )
    }
    if(phase !== 'all') rows = rows.filter(a => a.phase === phase)

    const count = (a) => bank[a.id]?.length || 0
    if(sort === 'due')          rows = [...rows].sort((a, b) => b.dueTs - a.dueTs)
    else if(sort === 'due-asc') rows = [...rows].sort((a, b) => a.dueTs - b.dueTs)
    else if(sort === 'title')   rows = [...rows].sort((a, b) => a.title.localeCompare(b.title))
    else if(sort === 'most')    rows = [...rows].sort((a, b) => count(b) - count(a))
    else if(sort === 'least')   rows = [...rows].sort((a, b) => count(a) - count(b))
    return rows                                   /* sort === 'custom' keeps `order` */
  }, [order, query, phase, sort, bank])

  /* Reordering only makes sense against the stored order, so a move switches
     the sort back to Custom rather than fighting a comparator. */
  const moveAssignment = (id, dir) => {
    setOrder(prev => {
      const i = prev.indexOf(id)
      const j = i + dir
      if(i < 0 || j < 0 || j >= prev.length) return prev
      const next = [...prev]
      next[i] = prev[j]
      next[j] = prev[i]
      return next
    })
    if(sort !== 'custom'){
      setSort('custom')
      say('สลับเป็นการเรียงเอง — ลำดับนี้ถูกบันทึกไว้')
    }
  }

  const openAssignment = (id, focus = false) => {
    setOpenId(prev => (prev === id && !focus ? null : id))
    setDraft(emptyDraft)
    setEditing(null)
    if(focus) window.setTimeout(() => composerRef.current?.focus(), 60)
  }

  const addQuestion = (id) => {
    if(!draft.text.trim()) return say('พิมพ์คำถามก่อนกดเพิ่ม')
    const q = makeQuestion(draft)
    setBank(prev => ({ ...prev, [id]: [...(prev[id] || []), q] }))
    setDraft({ ...emptyDraft, type: draft.type, level: draft.level })
    say(`เพิ่มคำถามใน ${byId[id].code} แล้ว — รวม ${questionsOf(id).length + 1} ข้อ`)
    window.setTimeout(() => composerRef.current?.focus(), 40)
  }
  const removeQuestion = (id, qid) => {
    setBank(prev => ({ ...prev, [id]: (prev[id] || []).filter(q => q.id !== qid) }))
    if(editing?.id === qid) setEditing(null)
    say('ลบคำถามแล้ว')
  }
  const saveEdit = (id) => {
    const text = editing.text.trim()
    if(!text) return say('คำถามว่างไม่ได้')
    setBank(prev => ({ ...prev, [id]: (prev[id] || []).map(q => (q.id === editing.id ? { ...q, text } : q)) }))
    setEditing(null)
    say('แก้ไขคำถามแล้ว')
  }
  const moveQuestion = (id, index, dir) => {
    setBank(prev => {
      const qs = [...(prev[id] || [])]
      const j = index + dir
      if(j < 0 || j >= qs.length) return prev
      const moved = qs[index]
      qs[index] = qs[j]
      qs[j] = moved
      return { ...prev, [id]: qs }
    })
  }

  return (
    <div className="app-shell asg-shell">
      <CohortTopBar menuOpen={menuOpen} onToggleMenu={() => setMenuOpen(v => !v)} onToast={say} />

      <div className="body-row">
        <CohortSidebar open={menuOpen} onToast={say} onClose={() => setMenuOpen(false)} />

        <main className="main asg-main">
          {/* HEAD */}
          <header className="asg-head">
            <div className="asg-head__text">
              <div className="asg-kicker">
                <span className="asg-kicker__dot"/><IconClipboardList size={12}/> Assignment Library · CS211
              </div>
              <h1>Assignments <span>— เรียงงาน &amp; เพิ่มคำถาม</span></h1>
              <p>จัดลำดับงานทั้งเทอม แล้วกดเข้าไปเพิ่มคำถามนำของแต่ละงานได้ในหน้าเดียว</p>
            </div>
            <div className="asg-head__actions">
              <button className="asg-btn" onClick={() => say('Preview student view — coming soon')}>
                <IconEye size={14}/> Preview
              </button>
              <button className="asg-btn asg-btn--primary" onClick={() => navigate('/assignments/new')}>
                <IconPlus size={14}/> New Assignment
              </button>
            </div>
          </header>

          {/* STATS */}
          <div className="asg-stats">
            {[
              { k:'Assignments', v:stats.total,     sub:'ในเทอมนี้',     icon:IconFileText,      tone:'slate'  },
              { k:'Open now',    v:stats.open,      sub:'กำลังรับงาน',   icon:IconUploadCloud,   tone:'blue'   },
              { k:'Questions',   v:stats.questions, sub:'ในคลังทั้งหมด', icon:IconMessageCircle, tone:'orange' },
              { k:'Needs work',  v:stats.bare,      sub:'ยังไม่มีคำถาม', icon:IconAlertTriangle, tone:'amber'  },
            ].map((s, i) => (
              <div key={s.k} className="asg-stat" style={{ '--d':`${80 + i * 70}ms` }}>
                <span className={`asg-stat__icon asg-stat__icon--${s.tone}`}><s.icon size={15}/></span>
                <div>
                  <div className="asg-stat__k">{s.k}</div>
                  <div className="asg-stat__v">{s.v} <small>{s.sub}</small></div>
                </div>
              </div>
            ))}
          </div>

          {/* TOOLBAR */}
          <div className="asg-toolbar">
            <div className="asg-search">
              <span className="asg-search__icon"><IconSearch size={14}/></span>
              <input value={query} onChange={e => setQuery(e.target.value)}
                placeholder="ค้นหางาน หัวข้อ หรือข้อความในคำถาม…" />
              {query && (
                <button className="asg-search__clear" onClick={() => setQuery('')} aria-label="clear search">
                  <IconX size={12}/>
                </button>
              )}
            </div>
            <div className="asg-chips">
              {PHASE_FILTERS.map(([k, label]) => (
                <button key={k} className={`asg-chip ${phase === k ? 'is-on' : ''}`} onClick={() => setPhase(k)}>
                  {label}{k !== 'all' && <em>{ASSIGNMENTS.filter(a => a.phase === k).length}</em>}
                </button>
              ))}
            </div>
            <label className="asg-select">
              <IconCalendar size={12}/>
              <select value={sort} onChange={e => setSort(e.target.value)} aria-label="Sort assignments">
                <option value="due">กำหนดส่ง — ใหม่ก่อน</option>
                <option value="due-asc">กำหนดส่ง — เก่าก่อน</option>
                <option value="title">ชื่อ A–Z</option>
                <option value="most">คำถามมากสุด</option>
                <option value="least">คำถามน้อยสุด</option>
                <option value="custom">เรียงเอง</option>
              </select>
              <IconChevronDown size={12}/>
            </label>
          </div>

          {/* LIST */}
          <div className="asg-list">
            {list.length === 0 ? (
              <div className="asg-empty">
                <span className="asg-empty__icon"><IconSearch size={20}/></span>
                <h3>ไม่พบงานที่ตรงกับเงื่อนไข</h3>
                <p>ลองล้างตัวกรอง หรือค้นด้วยคำอื่น</p>
                <button className="asg-btn" onClick={() => { setQuery(''); setPhase('all') }}>ล้างตัวกรอง</button>
              </div>
            ) : list.map((a, idx) => {
              const p = PHASE_STYLE[a.phase]
              const PhaseIcon = p.icon
              const qs = questionsOf(a.id)
              const isOpen = openId === a.id
              const pos = order.indexOf(a.id)
              return (
                <article key={a.id} className={`asg-card ${isOpen ? 'is-open' : ''}`} style={{ '--d':`${90 + idx * 60}ms` }}>
                  <div className="asg-row">
                    <div className="asg-move">
                      <span className="asg-move__grip" aria-hidden="true"><IconGrip size={13}/></span>
                      <button onClick={() => moveAssignment(a.id, -1)} disabled={pos === 0}
                        aria-label={`Move ${a.code} up`}><IconArrowUp size={11}/></button>
                      <button className="asg-move__down" onClick={() => moveAssignment(a.id, 1)}
                        disabled={pos === order.length - 1} aria-label={`Move ${a.code} down`}><IconArrowUp size={11}/></button>
                    </div>

                    <span className="asg-code" style={{ background:p.bg, color:p.color, borderColor:p.bd }}>{a.code}</span>

                    <button className="asg-title-wrap" onClick={() => openAssignment(a.id)} aria-expanded={isOpen}>
                      <div className="asg-title">{a.title}<span className="asg-topic">{a.topic}</span></div>
                      <div className="asg-meta">
                        <span><IconCalendar size={10}/> {a.due}</span><i/>
                        <span><IconRefresh size={10}/> {a.rounds} rounds</span><i/>
                        <span><IconLayers2 size={10}/> {a.rubric}</span><i/>
                        <span className="asg-meta__soft">{a.updated}</span>
                      </div>
                    </button>

                    <span className={`asg-qcount ${qs.length === 0 ? 'is-empty' : ''}`}>
                      <IconMessageCircle size={11}/> {qs.length} <small>questions</small>
                    </span>
                    <span className="asg-phase" style={{ background:p.bg, color:p.color, borderColor:p.bd }}>
                      <PhaseIcon size={11}/> {p.label}
                    </span>

                    <button className="asg-add-quick" onClick={() => openAssignment(a.id, true)}>
                      <IconPlus size={12}/> เพิ่มคำถาม
                    </button>
                    <button className={`asg-expand ${isOpen ? 'is-open' : ''}`} onClick={() => openAssignment(a.id)}
                      aria-label={`Toggle ${a.code}`}><IconChevronDown size={16}/></button>
                  </div>

                  <div className="asg-panel" data-open={isOpen}>
                    <div className="asg-panel__inner">
                      <p className="asg-summary"><IconInfo size={12}/> {a.summary}</p>

                      <div className="asg-panel__cols">
                        {/* QUESTION LIST */}
                        <div className="asg-qlist">
                          <div className="asg-qlist__head">
                            <h3><IconMessageCircle size={13}/> คำถามในงานนี้</h3>
                            <span>{qs.length} ข้อ</span>
                          </div>

                          {qs.length === 0 ? (
                            <div className="asg-qempty">
                              <IconBrain size={18}/>
                              <b>ยังไม่มีคำถามในงานนี้</b>
                              <span>เพิ่มคำถามแรกทางขวา — PoT จะใช้เป็นจุดตั้งต้นของบทสนทนา</span>
                            </div>
                          ) : (
                            <ol className="asg-qs">
                              {qs.map((q, i) => {
                                const t = getType(q.type)
                                const QIcon = TYPE_ICON[q.type] || IconMessageCircle
                                const isEditing = editing?.id === q.id
                                return (
                                  <li key={q.id} className="asg-q" style={{ '--c':t.color, '--tint':t.bg, '--edge':t.bd }}>
                                    <span className="asg-q__n">{i + 1}</span>
                                    <div className="asg-q__body">
                                      <div className="asg-q__tags">
                                        <span className="asg-q__type"><QIcon size={10}/> {t.label}</span>
                                        <span className="asg-q__level">{getDifficulty(q.level).label}</span>
                                        {q.createdAt && <span className="asg-q__new"><IconSparkles size={9}/> เพิ่มใหม่</span>}
                                      </div>
                                      {isEditing ? (
                                        <div className="asg-q__edit">
                                          <textarea rows={2} value={editing.text} autoFocus
                                            onChange={e => setEditing({ ...editing, text:e.target.value })}
                                            onKeyDown={e => {
                                              if(e.key === 'Enter' && (e.metaKey || e.ctrlKey)) saveEdit(a.id)
                                              if(e.key === 'Escape') setEditing(null)
                                            }} />
                                          <div className="asg-q__edit-actions">
                                            <button className="asg-btn asg-btn--sm" onClick={() => setEditing(null)}>ยกเลิก</button>
                                            <button className="asg-btn asg-btn--sm asg-btn--primary" onClick={() => saveEdit(a.id)}>
                                              <IconCheck size={12}/> บันทึก
                                            </button>
                                          </div>
                                        </div>
                                      ) : <p className="asg-q__text">{q.text}</p>}
                                    </div>
                                    <div className="asg-q__actions">
                                      <button onClick={() => moveQuestion(a.id, i, -1)} disabled={i === 0}
                                        aria-label="Move question up"><IconArrowUp size={11}/></button>
                                      <button className="asg-q__down" onClick={() => moveQuestion(a.id, i, 1)}
                                        disabled={i === qs.length - 1} aria-label="Move question down"><IconArrowUp size={11}/></button>
                                      <button onClick={() => setEditing({ id:q.id, text:q.text })}
                                        aria-label="Edit question"><IconEdit size={11}/></button>
                                      <button className="asg-q__del" onClick={() => removeQuestion(a.id, q.id)}
                                        aria-label="Delete question"><IconTrash size={11}/></button>
                                    </div>
                                  </li>
                                )
                              })}
                            </ol>
                          )}
                        </div>

                        {/* COMPOSER */}
                        <aside className="asg-composer">
                          <div className="asg-composer__head"><IconPlus size={13}/> เพิ่มคำถามใหม่</div>

                          <div className="asg-types">
                            {QUESTION_TYPES.map(t => {
                              const TIcon = TYPE_ICON[t.key] || IconMessageCircle
                              const on = draft.type === t.key
                              return (
                                <button key={t.key} type="button"
                                  className={`asg-type ${on ? 'is-on' : ''}`}
                                  style={{ '--c':t.color, '--tint':t.bg, '--edge':t.bd }}
                                  aria-pressed={on}
                                  onClick={() => setDraft(d => ({ ...d, type:t.key }))}>
                                  <TIcon size={11}/> {t.label}
                                </button>
                              )
                            })}
                          </div>
                          <p className="asg-type-hint"><IconLightbulb size={11}/> {getType(draft.type).hint}</p>

                          <div className="asg-levels">
                            {DIFFICULTIES.map(d => (
                              <button key={d.key} type="button"
                                className={`asg-level ${draft.level === d.key ? 'is-on' : ''}`}
                                aria-pressed={draft.level === d.key}
                                onClick={() => setDraft(v => ({ ...v, level:d.key }))}>{d.label}</button>
                            ))}
                          </div>

                          <textarea
                            ref={composerRef}
                            className="asg-input"
                            rows={4}
                            value={draft.text}
                            placeholder={`เขียนคำถามสำหรับ ${a.code}…`}
                            onChange={e => setDraft(d => ({ ...d, text:e.target.value }))}
                            onKeyDown={e => { if(e.key === 'Enter' && (e.metaKey || e.ctrlKey)) addQuestion(a.id) }}
                          />

                          <div className="asg-composer__foot">
                            <small><IconInfo size={10}/> Ctrl / ⌘ + Enter เพื่อเพิ่มเร็ว ๆ</small>
                            <button className="asg-btn asg-btn--primary" onClick={() => addQuestion(a.id)}
                              disabled={!draft.text.trim()}>
                              <IconPlus size={13}/> เพิ่มคำถาม
                            </button>
                          </div>

                          <div className="asg-starters">
                            <span className="asg-starters__label"><IconSparkles size={11}/> เริ่มจากแบบสำเร็จรูป</span>
                            {STARTERS.map(s => (
                              <button key={s.text} type="button" className="asg-starter"
                                onClick={() => { setDraft({ ...s }); composerRef.current?.focus() }}>
                                {s.text}
                              </button>
                            ))}
                          </div>
                        </aside>
                      </div>

                      <div className="asg-panel__foot">
                        <span><IconBrain size={11}/> PoT จะถามต่อยอดจากคำถามเหล่านี้ ไม่เฉลยคำตอบตรง ๆ</span>
                        <div className="asg-panel__foot-actions">
                          <button className="asg-btn asg-btn--sm" onClick={() => say(`บันทึกร่างคำถามของ ${a.code} แล้ว`)}>
                            <IconSave size={12}/> Save draft
                          </button>
                          <button className="asg-btn asg-btn--sm asg-btn--primary"
                            onClick={() => say(qs.length ? `ส่ง ${qs.length} คำถามของ ${a.code} เข้ารอบถัดไปแล้ว` : 'ยังไม่มีคำถามให้ส่ง')}>
                            <IconSend size={12}/> ใช้ในรอบถัดไป <IconArrowRight size={12}/>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </main>
      </div>

      {toast && <div className="asg-toast">{toast}</div>}
    </div>
  )
}
