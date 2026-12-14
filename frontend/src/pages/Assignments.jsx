import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import {
  IconClipboardList, IconSearch, IconX, IconChevronDown, IconPlus, IconTrash,
  IconEdit, IconCheck, IconGrip, IconArrowUp, IconMessageCircle, IconCalendar,
  IconClock, IconSparkles, IconInfo, IconBrain, IconEye, IconSend, IconLightbulb,
  IconAlertTriangle, IconRefresh, IconTarget, IconFileText, IconBotSmall,
  IconCheckCircle, IconUploadCloud, IconLayers2
} from '../components/Icons.jsx'
import { QUESTION_TYPES, DIFFICULTIES, getType, getDifficulty } from '../questions.js'
import {
  getAssignments, updateAssignment, deleteAssignment, reorderAssignments,
  addQuestion, updateQuestion, deleteQuestion, reorderQuestions, generateAiQuestions,
} from '../lib/potApi.js'
import './Assignments.css'

const PHASE_STYLE = {
  draft:     { label:'Draft',     icon:IconEdit,        color:'#6B7280', bg:'#F3F4F6', bd:'#E5E7EB' },
  scheduled: { label:'Scheduled', icon:IconClock,       color:'#7C3AED', bg:'#F5F0FF', bd:'#E0D2FF' },
  open:      { label:'Open',      icon:IconUploadCloud, color:'#2563EB', bg:'#EFF6FF', bd:'#BFDBFE' },
  closed:    { label:'Closed',    icon:IconCheckCircle, color:'#0E9F6B', bg:'#EAF7F0', bd:'#C6E9D9' },
  returned:  { label:'Returned',  icon:IconCheckCircle, color:'#0E9F6B', bg:'#EAF7F0', bd:'#C6E9D9' },
}
const PHASE_FILTERS = [
  ['all', 'All'], ['draft', 'Draft'], ['scheduled', 'Scheduled'], ['open', 'Open'], ['closed', 'Closed'],
]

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

function formatDue(rawDeadline, fallback){
  if(fallback) return fallback
  if(!rawDeadline) return 'ยังไม่กำหนด'
  const d = new Date(rawDeadline)
  if(Number.isNaN(d.getTime())) return String(rawDeadline)
  return d.toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' })
}

function formatUpdated(raw){
  if(!raw) return 'อัปเดตล่าสุด'
  const d = new Date(raw)
  if(Number.isNaN(d.getTime())) return String(raw)
  return `อัปเดต ${d.toLocaleDateString('th-TH', { day:'numeric', month:'short' })}`
}

function normalizeQuestion(q, idx = 0){
  return {
    id: q?.id || `q_${idx}`,
    text: q?.text || '',
    type: q?.type || 'socratic',
    level: q?.level || 'core',
    sortOrder: q?.sortOrder ?? q?.sort_order ?? idx,
    createdAt: q?.createdAt || q?.created_at || null,
  }
}

function normalizeAssignment(a, idx = 0){
  const deadline = a?.deadline || null
  const dueTs = deadline ? (new Date(deadline).getTime() || 0) : (a?.dueTs || 0)
  const maxRounds = a?.maxRounds ?? a?.max_rounds ?? 3
  const questions = Array.isArray(a?.questions) ? a.questions.map(normalizeQuestion) : []
  return {
    id: a.id,
    code: a.code || `A${idx}`,
    courseId: a.courseId || a.course_id || 'CS211',
    title: a.title || 'Untitled Assignment',
    topic: a.topic || 'General',
    phase: a.phase || 'open',
    deadline,
    due: formatDue(deadline, a.due),
    dueTs,
    updated: a.updated || formatUpdated(a.updatedAt || a.updated_at),
    rubric: a.rubricName || (typeof a.rubric === 'string' ? a.rubric : '') || a.rubricVersion || a.rubric_version || 'Custom Rubric',
    rounds: a.rounds || `0 / ${maxRounds}`,
    maxRounds,
    summary: a.summary || a.goal || a.statement || 'ยังไม่มีคำอธิบายสรุป',
    goal: a.goal || '',
    statement: a.statement || '',
    steps: Array.isArray(a.steps) ? a.steps : [],
    constraints: Array.isArray(a.constraints) ? a.constraints : [],
    starterPrompt: a.starterPrompt || a.starter_prompt || '',
    rubricCriteria: Array.isArray(a.rubricCriteria || a.rubric_criteria) ? (a.rubricCriteria || a.rubric_criteria) : [],
    sortOrder: a.sortOrder ?? a.sort_order ?? idx,
    questions,
  }
}

export default function Assignments(){
  const navigate = useNavigate()
  const outlet = useOutletContext() || {}
  const selectedCourseId = outlet.selectedCourseId || 'CS211'
  const composerRef = useRef(null)
  const toastTimer = useRef(null)

  const [assignments, setAssignments] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [toast, setToast] = useState('')
  const [query, setQuery] = useState('')
  const [phase, setPhase] = useState('all')
  const [sort, setSort] = useState('custom')
  const [openId, setOpenId] = useState(null)

  const [draft, setDraft] = useState(emptyDraft)
  const [editing, setEditing] = useState(null)       // { id, text }
  const [busyAction, setBusyAction] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [previewAssignment, setPreviewAssignment] = useState(null)
  const [aiByAssignment, setAiByAssignment] = useState({})

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  const say = useCallback((msg) => {
    setToast(msg)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 2400)
  }, [])

  const loadAssignments = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const res = await getAssignments({ includeDrafts: true, courseId: selectedCourseId })
      const raw = Array.isArray(res) ? res : (res?.assignments || [])
      const normalized = raw.map(normalizeAssignment)
      setAssignments(normalized)
      setOpenId(prev => {
        if(prev && normalized.some(a => a.id === prev)) return prev
        const openOne = normalized.find(a => a.phase === 'open') || normalized[0]
        return openOne ? openOne.id : null
      })
    } catch (err) {
      setLoadError(err?.message || 'โหลดรายการงานไม่สำเร็จ')
    } finally {
      setLoading(false)
    }
  }, [selectedCourseId])

  useEffect(() => {
    setOpenId(null)
    setEditing(null)
    setConfirmDeleteId(null)
    setDraft(emptyDraft)
    loadAssignments()
  }, [loadAssignments])

  useEffect(() => {
    if(!previewAssignment) return undefined
    const onKey = (e) => { if(e.key === 'Escape') setPreviewAssignment(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [previewAssignment])

  const byId = useMemo(
    () => Object.fromEntries(assignments.map(a => [a.id, a])),
    [assignments]
  )

  const stats = useMemo(() => ({
    total: assignments.length,
    open: assignments.filter(a => a.phase === 'open').length,
    questions: assignments.reduce((n, a) => n + (a.questions?.length || 0), 0),
    bare: assignments.filter(a => !(a.questions?.length)).length,
  }), [assignments])

  const list = useMemo(() => {
    let rows = [...assignments]
    const low = query.trim().toLowerCase()
    if(low){
      rows = rows.filter(a =>
        a.title.toLowerCase().includes(low) ||
        a.code.toLowerCase().includes(low) ||
        a.topic.toLowerCase().includes(low) ||
        a.questions.some(q => q.text.toLowerCase().includes(low))
      )
    }
    if(phase !== 'all') rows = rows.filter(a => a.phase === phase)

    const count = (a) => a.questions?.length || 0
    if(sort === 'due')          rows = [...rows].sort((a, b) => b.dueTs - a.dueTs)
    else if(sort === 'due-asc') rows = [...rows].sort((a, b) => a.dueTs - b.dueTs)
    else if(sort === 'title')   rows = [...rows].sort((a, b) => a.title.localeCompare(b.title))
    else if(sort === 'most')    rows = [...rows].sort((a, b) => count(b) - count(a))
    else if(sort === 'least')   rows = [...rows].sort((a, b) => count(a) - count(b))
    return rows
  }, [assignments, query, phase, sort])

  const moveAssignment = async (id, dir) => {
    const idx = assignments.findIndex(a => a.id === id)
    const target = idx + dir
    if(idx < 0 || target < 0 || target >= assignments.length) return

    const previous = assignments
    const next = [...assignments]
    const moved = next[idx]
    next[idx] = next[target]
    next[target] = moved

    setAssignments(next)
    if(sort !== 'custom') setSort('custom')

    try {
      await reorderAssignments(next.map(a => a.id))
      await outlet.refreshAssignments?.()
      say('บันทึกลำดับงานแล้ว')
    } catch (err) {
      setAssignments(previous)
      say(err?.message || 'เปลี่ยนลำดับงานไม่สำเร็จ')
    }
  }

  const openAssignment = (id, focus = false) => {
    setOpenId(prev => (prev === id && !focus ? null : id))
    setDraft(emptyDraft)
    setEditing(null)
    setConfirmDeleteId(null)
    if(focus) window.setTimeout(() => composerRef.current?.focus(), 60)
  }

  const handleAddQuestion = async (assignmentId, customQuestion = null) => {
    const payload = customQuestion
      ? {
          text: String(customQuestion.text || '').trim(),
          type: customQuestion.type || 'socratic',
          level: customQuestion.level || 'core',
        }
      : {
          text: draft.text.trim(),
          type: draft.type,
          level: draft.level,
        }
    if(!payload.text) return say('พิมพ์คำถามก่อนกดเพิ่ม')
    if(busyAction) return

    setBusyAction(`add-q-${assignmentId}`)
    try {
      const res = await addQuestion(assignmentId, payload)
      const created = normalizeQuestion(res?.question || res)
      setAssignments(prev => prev.map(a => (
        a.id === assignmentId
          ? { ...a, questions: [...a.questions, created] }
          : a
      )))
      if(customQuestion){
        setAiByAssignment(prev => {
          const cur = prev[assignmentId]
          if(!cur) return prev
          return {
            ...prev,
            [assignmentId]: {
              ...cur,
              items: cur.items.filter(item => item.text !== customQuestion.text),
            },
          }
        })
      } else {
        setDraft({ ...emptyDraft, type: draft.type, level: draft.level })
        window.setTimeout(() => composerRef.current?.focus(), 40)
      }
      const nextCount = (byId[assignmentId]?.questions?.length || 0) + 1
      say(`เพิ่มคำถามใน ${byId[assignmentId]?.code || ''} แล้ว — รวม ${nextCount} ข้อ`)
    } catch (err) {
      say(err?.message || 'เพิ่มคำถามไม่สำเร็จ')
    } finally {
      setBusyAction('')
    }
  }

  const handleGenerateAiQuestions = async (assignment) => {
    if(!assignment) return
    setAiByAssignment(prev => ({
      ...prev,
      [assignment.id]: {
        ...(prev[assignment.id] || {}),
        loading: true,
        error: '',
      },
    }))
    try {
      const res = await generateAiQuestions({
        title: assignment.title,
        topic: assignment.topic,
        goal: assignment.goal,
        statement: assignment.statement || assignment.summary,
        constraints: assignment.constraints,
        count: 3,
      })
      const items = Array.isArray(res?.questions) ? res.questions : []
      setAiByAssignment(prev => ({
        ...prev,
        [assignment.id]: {
          loading: false,
          items,
          isLiveAI: Boolean(res?.isLiveAI),
          error: items.length ? '' : 'ไม่พบคำถามแนะนำ',
        },
      }))
      if(items.length){
        say(res?.isLiveAI ? 'Gemini ช่วยคิดคำถามนำให้แล้ว' : 'สร้างคำถามแนะนำแล้ว (Local fallback)')
      }
    } catch (err) {
      setAiByAssignment(prev => ({
        ...prev,
        [assignment.id]: {
          loading: false,
          items: [],
          isLiveAI: false,
          error: err?.message || 'สร้างคำถามด้วย AI ไม่สำเร็จ',
        },
      }))
      say(err?.message || 'สร้างคำถามด้วย AI ไม่สำเร็จ')
    }
  }

  const handleRemoveQuestion = async (assignmentId, qid) => {
    if(busyAction) return
    setBusyAction(`del-q-${qid}`)
    try {
      await deleteQuestion(assignmentId, qid)
      setAssignments(prev => prev.map(a => (
        a.id === assignmentId
          ? { ...a, questions: a.questions.filter(q => q.id !== qid) }
          : a
      )))
      if(editing?.id === qid) setEditing(null)
      say('ลบคำถามแล้ว')
    } catch (err) {
      say(err?.message || 'ลบคำถามไม่สำเร็จ')
    } finally {
      setBusyAction('')
    }
  }

  const handleSaveEdit = async (assignmentId) => {
    if(!editing) return
    const text = editing.text.trim()
    if(!text) return say('คำถามว่างไม่ได้')
    if(busyAction) return

    setBusyAction(`edit-q-${editing.id}`)
    try {
      const res = await updateQuestion(assignmentId, editing.id, { text })
      const updated = res?.question ? normalizeQuestion(res.question) : null
      setAssignments(prev => prev.map(a => (
        a.id === assignmentId
          ? {
              ...a,
              questions: a.questions.map(q => (
                q.id === editing.id ? (updated || { ...q, text }) : q
              )),
            }
          : a
      )))
      setEditing(null)
      say('แก้ไขคำถามแล้ว')
    } catch (err) {
      say(err?.message || 'แก้ไขคำถามไม่สำเร็จ')
    } finally {
      setBusyAction('')
    }
  }

  const handleMoveQuestion = async (assignmentId, index, dir) => {
    const targetAssignment = byId[assignmentId]
    if(!targetAssignment) return
    const qs = [...targetAssignment.questions]
    const j = index + dir
    if(j < 0 || j >= qs.length) return

    const previousQs = targetAssignment.questions
    const moved = qs[index]
    qs[index] = qs[j]
    qs[j] = moved

    setAssignments(prev => prev.map(a => (a.id === assignmentId ? { ...a, questions: qs } : a)))
    try {
      await reorderQuestions(assignmentId, qs.map(q => q.id))
    } catch (err) {
      setAssignments(prev => prev.map(a => (a.id === assignmentId ? { ...a, questions: previousQs } : a)))
      say(err?.message || 'เรียงคำถามไม่สำเร็จ')
    }
  }

  const handlePhaseChange = async (assignment, nextPhase) => {
    if(busyAction) return
    setBusyAction(`phase-${assignment.id}`)
    try {
      const res = await updateAssignment(assignment.id, { phase: nextPhase })
      const updated = res?.assignment ? normalizeAssignment(res.assignment) : null
      setAssignments(prev => prev.map(a => (
        a.id === assignment.id
          ? (updated ? { ...updated, questions: a.questions } : { ...a, phase: nextPhase })
          : a
      )))
      await outlet.refreshAssignments?.()
      say(
        nextPhase === 'open'
          ? `เผยแพร่ ${assignment.code} ให้นักศึกษาแล้ว`
          : `ปิดรับงาน ${assignment.code} แล้ว`
      )
    } catch (err) {
      say(err?.message || 'อัปเดตสถานะงานไม่สำเร็จ')
    } finally {
      setBusyAction('')
    }
  }

  const handleDeleteAssignment = async (assignment) => {
    if(busyAction) return
    setBusyAction(`del-a-${assignment.id}`)
    try {
      await deleteAssignment(assignment.id)
      setAssignments(prev => prev.filter(a => a.id !== assignment.id))
      setConfirmDeleteId(null)
      if(openId === assignment.id) setOpenId(null)
      await outlet.refreshAssignments?.()
      say(`ลบงาน ${assignment.code} เรียบร้อยแล้ว`)
    } catch (err) {
      say(err?.message || 'ลบงานไม่สำเร็จ')
    } finally {
      setBusyAction('')
    }
  }

  const headerPreviewTarget = (openId && byId[openId]) || list[0] || assignments[0] || null

  return (
    <>
      <main className="main asg-main">
          {/* HEAD */}
          <header className="asg-head">
            <div className="asg-head__text">
              <div className="asg-kicker">
                <span className="asg-kicker__dot"/><IconClipboardList size={12}/> Assignment Library · {selectedCourseId}
              </div>
              <h1>Assignments <span>— เรียงงาน &amp; เพิ่มคำถาม</span></h1>
              <p>จัดลำดับงานทั้งเทอม แล้วกดเข้าไปเพิ่มคำถามนำของแต่ละงานได้ในหน้าเดียว</p>
            </div>
            <div className="asg-head__actions">
              <button
                className="asg-btn"
                disabled={!headerPreviewTarget}
                onClick={() => headerPreviewTarget && setPreviewAssignment(headerPreviewTarget)}
              >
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
                  {label}{k !== 'all' && <em>{assignments.filter(a => a.phase === k).length}</em>}
                </button>
              ))}
            </div>
            <label className="asg-select">
              <IconCalendar size={12}/>
              <select value={sort} onChange={e => setSort(e.target.value)} aria-label="Sort assignments">
                <option value="custom">เรียงตามลำดับที่จัดไว้</option>
                <option value="due">กำหนดส่ง — ใหม่ก่อน</option>
                <option value="due-asc">กำหนดส่ง — เก่าก่อน</option>
                <option value="title">ชื่อ A–Z</option>
                <option value="most">คำถามมากสุด</option>
                <option value="least">คำถามน้อยสุด</option>
              </select>
              <IconChevronDown size={12}/>
            </label>
          </div>

          {/* LIST */}
          <div className="asg-list">
            {loading ? (
              <div className="asg-empty">
                <span className="asg-empty__icon"><IconClock size={20}/></span>
                <h3>กำลังโหลดคลังงาน…</h3>
                <p>กำลังดึงรายการงานและคำถามจากฐานข้อมูล</p>
              </div>
            ) : loadError ? (
              <div className="asg-empty">
                <span className="asg-empty__icon"><IconAlertTriangle size={20}/></span>
                <h3>โหลดข้อมูลไม่สำเร็จ</h3>
                <p>{loadError}</p>
                <button className="asg-btn asg-btn--primary" onClick={loadAssignments}>ลองใหม่</button>
              </div>
            ) : list.length === 0 ? (
              <div className="asg-empty">
                <span className="asg-empty__icon"><IconSearch size={20}/></span>
                <h3>{assignments.length === 0 ? `ยังไม่มีการบ้านในวิชา ${selectedCourseId}` : 'ไม่พบงานที่ตรงกับเงื่อนไข'}</h3>
                <p>{assignments.length === 0 ? `เริ่มต้นสร้างโจทย์แรกของวิชา ${selectedCourseId} เพื่อให้ AI ติวเตอร์ใช้งาน` : 'ลองล้างตัวกรอง หรือค้นด้วยคำอื่น'}</p>
                {assignments.length === 0 ? (
                  <button className="asg-btn asg-btn--primary" onClick={() => navigate('/assignments/new')}>
                    <IconPlus size={14}/> + สร้างการบ้านแรกของ {selectedCourseId}
                  </button>
                ) : (
                  <button className="asg-btn" onClick={() => { setQuery(''); setPhase('all') }}>ล้างตัวกรอง</button>
                )}
              </div>
            ) : list.map((a, idx) => {
              const p = PHASE_STYLE[a.phase] || PHASE_STYLE.open
              const PhaseIcon = p.icon
              const qs = a.questions || []
              const isOpen = openId === a.id
              const pos = assignments.findIndex(item => item.id === a.id)
              const isConfirmingDelete = confirmDeleteId === a.id
              return (
                <article key={a.id} className={`asg-card ${isOpen ? 'is-open' : ''}`} style={{ '--d':`${90 + idx * 60}ms` }}>
                  <div className="asg-row">
                    <div className="asg-move">
                      <span className="asg-move__grip" aria-hidden="true"><IconGrip size={13}/></span>
                      <button onClick={() => moveAssignment(a.id, -1)} disabled={pos <= 0}
                        aria-label={`Move ${a.code} up`}><IconArrowUp size={11}/></button>
                      <button className="asg-move__down" onClick={() => moveAssignment(a.id, 1)}
                        disabled={pos < 0 || pos === assignments.length - 1} aria-label={`Move ${a.code} down`}><IconArrowUp size={11}/></button>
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
                                        {q.createdAt && <span className="asg-q__new"><IconSparkles size={9}/> บันทึกแล้ว</span>}
                                      </div>
                                      {isEditing ? (
                                        <div className="asg-q__edit">
                                          <textarea rows={2} value={editing.text} autoFocus
                                            onChange={e => setEditing({ ...editing, text:e.target.value })}
                                            onKeyDown={e => {
                                              if(e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSaveEdit(a.id)
                                              if(e.key === 'Escape') setEditing(null)
                                            }} />
                                          <div className="asg-q__edit-actions">
                                            <button className="asg-btn asg-btn--sm" onClick={() => setEditing(null)}>ยกเลิก</button>
                                            <button
                                              className="asg-btn asg-btn--sm asg-btn--primary"
                                              disabled={busyAction === `edit-q-${q.id}`}
                                              onClick={() => handleSaveEdit(a.id)}
                                            >
                                              <IconCheck size={12}/> บันทึก
                                            </button>
                                          </div>
                                        </div>
                                      ) : <p className="asg-q__text">{q.text}</p>}
                                    </div>
                                    <div className="asg-q__actions">
                                      <button onClick={() => handleMoveQuestion(a.id, i, -1)} disabled={i === 0}
                                        aria-label="Move question up"><IconArrowUp size={11}/></button>
                                      <button className="asg-q__down" onClick={() => handleMoveQuestion(a.id, i, 1)}
                                        disabled={i === qs.length - 1} aria-label="Move question down"><IconArrowUp size={11}/></button>
                                      <button onClick={() => setEditing({ id:q.id, text:q.text })}
                                        aria-label="Edit question"><IconEdit size={11}/></button>
                                      <button
                                        className="asg-q__del"
                                        disabled={busyAction === `del-q-${q.id}`}
                                        onClick={() => handleRemoveQuestion(a.id, q.id)}
                                        aria-label="Delete question"
                                      ><IconTrash size={11}/></button>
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
                            ref={isOpen ? composerRef : undefined}
                            className="asg-input"
                            rows={4}
                            value={draft.text}
                            placeholder={`เขียนคำถามสำหรับ ${a.code}…`}
                            onChange={e => setDraft(d => ({ ...d, text:e.target.value }))}
                            onKeyDown={e => { if(e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleAddQuestion(a.id) }}
                          />

                          <div className="asg-composer__foot">
                            <small><IconInfo size={10}/> Ctrl / ⌘ + Enter เพื่อเพิ่มเร็ว ๆ</small>
                            <button
                              className="asg-btn asg-btn--primary"
                              onClick={() => handleAddQuestion(a.id)}
                              disabled={!draft.text.trim() || busyAction === `add-q-${a.id}`}
                            >
                              <IconPlus size={13}/> {busyAction === `add-q-${a.id}` ? 'กำลังเพิ่ม…' : 'เพิ่มคำถาม'}
                            </button>
                          </div>

                          <div className="asg-ai-box">
                            <button
                              type="button"
                              className="asg-btn asg-btn--sm asg-ai-btn"
                              disabled={Boolean(aiByAssignment[a.id]?.loading)}
                              onClick={() => handleGenerateAiQuestions(a)}
                            >
                              <IconSparkles size={12}/>
                              {aiByAssignment[a.id]?.loading ? 'กำลังให้ Gemini คิดคำถาม…' : '✨ AI ช่วยคิดคำถาม (Gemini)'}
                            </button>

                            {aiByAssignment[a.id]?.error && (
                              <span style={{ fontSize:11, color:'#C53030' }}>{aiByAssignment[a.id].error}</span>
                            )}

                            {aiByAssignment[a.id]?.items?.length > 0 && (
                              <div className="asg-ai-list">
                                <span className={`asg-ai-badge ${aiByAssignment[a.id].isLiveAI ? '' : 'is-local'}`}>
                                  <IconSparkles size={10}/>
                                  {aiByAssignment[a.id].isLiveAI ? 'Gemini Live Suggestions' : 'Local Fallback Suggestions'}
                                </span>
                                {aiByAssignment[a.id].items.map((item, sIdx) => (
                                  <div key={`${item.text}-${sIdx}`} className="asg-ai-item">
                                    <button
                                      type="button"
                                      className="asg-ai-item__text"
                                      title="คลิกเพื่อนำไปแก้ไขในช่องพิมพ์"
                                      onClick={() => {
                                        setDraft({
                                          text: item.text,
                                          type: item.type || 'socratic',
                                          level: item.level || 'core',
                                        })
                                        composerRef.current?.focus()
                                      }}
                                    >
                                      {item.text}
                                    </button>
                                    <div className="asg-ai-item__meta">
                                      <span>{getType(item.type).label} · {getDifficulty(item.level).label}</span>
                                      <button
                                        type="button"
                                        className="asg-btn asg-btn--sm asg-btn--primary"
                                        disabled={busyAction === `add-q-${a.id}`}
                                        onClick={() => handleAddQuestion(a.id, item)}
                                      >
                                        <IconPlus size={11}/> เพิ่มเลย
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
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
                          <button
                            type="button"
                            className="asg-btn asg-btn--sm"
                            onClick={() => setPreviewAssignment(a)}
                          >
                            <IconEye size={12}/> Preview
                          </button>

                          {isConfirmingDelete ? (
                            <>
                              <button
                                type="button"
                                className="asg-btn asg-btn--sm"
                                onClick={() => setConfirmDeleteId(null)}
                              >
                                ยกเลิก
                              </button>
                              <button
                                type="button"
                                className="asg-btn asg-btn--sm asg-btn--danger-solid"
                                disabled={busyAction === `del-a-${a.id}`}
                                onClick={() => handleDeleteAssignment(a)}
                              >
                                <IconTrash size={12}/> {busyAction === `del-a-${a.id}` ? 'กำลังลบ…' : `ยืนยันลบ ${a.code}`}
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              className="asg-btn asg-btn--sm asg-btn--danger"
                              onClick={() => setConfirmDeleteId(a.id)}
                            >
                              <IconTrash size={12}/> ลบงาน
                            </button>
                          )}

                          {(a.phase === 'draft' || a.phase === 'scheduled') && (
                            <button
                              type="button"
                              className="asg-btn asg-btn--sm asg-btn--success"
                              disabled={busyAction === `phase-${a.id}`}
                              onClick={() => handlePhaseChange(a, 'open')}
                            >
                              <IconSend size={12}/> {busyAction === `phase-${a.id}` ? 'กำลังเผยแพร่…' : 'เผยแพร่ให้นักศึกษา (Publish)'}
                            </button>
                          )}

                          {a.phase === 'open' && (
                            <button
                              type="button"
                              className="asg-btn asg-btn--sm asg-btn--primary"
                              disabled={busyAction === `phase-${a.id}`}
                              onClick={() => handlePhaseChange(a, 'closed')}
                            >
                              <IconCheckCircle size={12}/> {busyAction === `phase-${a.id}` ? 'กำลังปิด…' : 'ปิดรับงาน (Close)'}
                            </button>
                          )}

                          {(a.phase === 'closed' || a.phase === 'returned') && (
                            <button
                              type="button"
                              className="asg-btn asg-btn--sm"
                              disabled={busyAction === `phase-${a.id}`}
                              onClick={() => handlePhaseChange(a, 'open')}
                            >
                              <IconRefresh size={12}/> เปิดรับอีกครั้ง
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
      </main>

      {previewAssignment && (
        <div
          className="asg-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewAssignment.code}`}
          onClick={() => setPreviewAssignment(null)}
        >
          <div className="asg-modal" onClick={e => e.stopPropagation()}>
            <div className="asg-modal__head">
              <h3>
                <IconEye size={15}/> Student View Preview — {previewAssignment.code}
              </h3>
              <button type="button" className="asg-btn asg-btn--sm" onClick={() => setPreviewAssignment(null)}>
                <IconX size={13}/> ปิด
              </button>
            </div>
            <div className="asg-modal__body">
              <div className="asg-modal__card">
                <div style={{ display:'flex', alignItems:'center', gap:8, flexWrap:'wrap' }}>
                  <span className="asg-code" style={{ background:'#FFF6EE', color:'#F0531C', borderColor:'#FFD9BE' }}>
                    {previewAssignment.code}
                  </span>
                  <strong>{previewAssignment.title}</strong>
                  <span className="asg-topic">{previewAssignment.topic}</span>
                  <span style={{ marginLeft:'auto', fontSize:11, color:'var(--muted)' }}>
                    กำหนดส่ง {previewAssignment.due}
                  </span>
                </div>
                {previewAssignment.goal && (
                  <div className="asg-modal__goal">เป้าหมาย: {previewAssignment.goal}</div>
                )}
                <p style={{ fontSize:12.5, lineHeight:1.6 }}>
                  {previewAssignment.statement || previewAssignment.summary}
                </p>

                {(previewAssignment.steps.length > 0 || previewAssignment.constraints.length > 0) && (
                  <div className="asg-modal__cols">
                    <div className="asg-modal__box">
                      <h4>ขั้นตอนการคิด</h4>
                      <ol>
                        {previewAssignment.steps.map((s, idx) => <li key={idx}>{s}</li>)}
                      </ol>
                    </div>
                    <div className="asg-modal__box">
                      <h4>ข้อจำกัด</h4>
                      <ul>
                        {previewAssignment.constraints.map((c, idx) => <li key={idx}>{c}</li>)}
                      </ul>
                    </div>
                  </div>
                )}

                {previewAssignment.starterPrompt && (
                  <div className="asg-modal__box" style={{ background:'#FFFBF5', borderColor:'#FFE1C2' }}>
                    <h4 style={{ display:'flex', alignItems:'center', gap:5 }}>
                      <IconBotSmall size={14}/> คำถามเริ่มต้นจาก AI Tutor
                    </h4>
                    <p style={{ fontSize:12.5 }}>{previewAssignment.starterPrompt}</p>
                  </div>
                )}
              </div>
            </div>
            <div className="asg-modal__foot">
              <button
                type="button"
                className="asg-btn"
                onClick={() => { setPreviewAssignment(null); navigate('/assignments/new') }}
              >
                <IconPlus size={13}/> สร้างงานใหม่
              </button>
              <button type="button" className="asg-btn asg-btn--primary" onClick={() => setPreviewAssignment(null)}>
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="asg-toast">{toast}</div>}
    </>
  )
}
