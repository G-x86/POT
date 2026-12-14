import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  IconX, IconInfo, IconClock, IconGitBranch, IconShield, IconRefresh,
  IconLightbulb, IconPencil, IconLayers, IconAlertTriangle,
  IconCheckCircle, IconChevronRight, IconCheck,
  IconPlus, IconMinus, IconMaximize, IconUnlock, IconSend
} from './Icons.jsx'
import { getSubmissionDetail, overrideGrade, sendInterventions } from '../lib/potApi.js'

function avatarFor(name){
  return `https://i.pravatar.cc/100?img=${((name || 'S').charCodeAt(0)%70)+1}`
}

function formatDuration(secOrStr){
  if (typeof secOrStr === 'string' && secOrStr.trim()) return secOrStr
  if (typeof secOrStr === 'number' && Number.isFinite(secOrStr) && secOrStr >= 0) {
    const m = Math.floor(secOrStr / 60)
    const s = Math.round(secOrStr % 60)
    return `${m}m ${String(s).padStart(2, '0')}s`
  }
  return '—'
}

function formatStepTime(raw, fallbackIndex){
  if (typeof raw === 'string' && raw.trim()) {
    const d = new Date(raw)
    if (!Number.isNaN(d.getTime()) && raw.includes('T')) {
      return d.toLocaleTimeString('th-TH', { hour:'2-digit', minute:'2-digit' })
    }
    return raw
  }
  if (typeof fallbackIndex === 'number') {
    const mins = fallbackIndex * 3
    return `${String(mins).padStart(2, '0')}:00`
  }
  return '—'
}

function mapTone(rawTone, rawType, idx, total){
  if (['blue', 'orange', 'red', 'green'].includes(rawTone)) return rawTone
  const t = String(rawType || '').toLowerCase()
  if (t.includes('dead') || t.includes('flag') || t.includes('error')) return 'red'
  if (t.includes('friction') || t.includes('challenge') || t.includes('warn')) return 'orange'
  if (t.includes('resol') || t.includes('breakthrough') || t.includes('pass')) return 'green'
  if (t.includes('revis') || t.includes('edit')) return 'blue'
  if (total > 1 && idx === total - 1) return 'green'
  return 'blue'
}

function iconForTone(tone, idx){
  if (tone === 'green') return IconCheckCircle
  if (tone === 'orange' || tone === 'red') return IconAlertTriangle
  if (idx === 0) return IconLightbulb
  if (idx % 2 === 1) return IconLayers
  return IconPencil
}

function buildSteps(detail){
  const dialogue = Array.isArray(detail?.dialogue)
    ? detail.dialogue
    : Array.isArray(detail?.messages)
      ? detail.messages
      : []
  const nodes = Array.isArray(detail?.graphNodes)
    ? detail.graphNodes
    : Array.isArray(detail?.nodes)
      ? detail.nodes
      : []

  const isStudentMsg = (m) => m?.from === 'you' || m?.from === 'user' || m?.role === 'user' || m?.role === 'student'
  const isAiMsg = (m) => m?.from === 'tutor' || m?.from === 'ai' || m?.role === 'assistant' || m?.role === 'ai' || m?.role === 'tutor' || m?.role === 'model'

  const studentTurns = dialogue.filter(isStudentMsg)
  const aiTurns = dialogue.filter(isAiMsg)

  if (nodes.length > 0) {
    return nodes.map((n, idx) => {
      const tone = mapTone(n.tone, n.type || n.nodeType || n.nodeKind || n.kind, idx, nodes.length)
      const friction = Boolean(n.friction || tone === 'orange' || tone === 'red')
      const sTurn = studentTurns[idx]
      const aTurn = aiTurns[idx]
      const quote = n.quote || n.studentText || n.evidence || sTurn?.text || sTurn?.content || '—'
      const ai = n.ai || n.aiPrompt || n.question || aTurn?.text || aTurn?.content || '—'
      return {
        id: idx + 1,
        dot: idx + 1,
        title: n.title || n.label || n.nodeLabel || `Step ${idx + 1}`,
        sub: n.sub || n.summary || n.type || n.nodeKind || 'Reasoning node',
        tone,
        friction,
        Icon: iconForTone(tone, idx),
        evidenceLabel: n.evidenceLabel || n.label || n.nodeLabel || n.title || `Node ${idx + 1}`,
        quote,
        ai,
        impact: n.impact || n.analysis || n.feedback || n.sub || 'บันทึกจากกระบวนการคิดของนักศึกษาใน Thought Canvas',
        time: formatStepTime(n.time || n.timestamp || sTurn?.time || sTurn?.timestamp, idx),
      }
    })
  }

  if (dialogue.length > 0) {
    const rounds = []
    let i = 0
    while (i < dialogue.length) {
      const cur = dialogue[i]
      if (isStudentMsg(cur)) {
        const next = dialogue[i + 1]
        const hasAi = next && isAiMsg(next)
        rounds.push({ studentMsg: cur, aiMsg: hasAi ? next : null })
        i += hasAi ? 2 : 1
      } else {
        const next = dialogue[i + 1]
        const hasStudent = next && isStudentMsg(next)
        if (hasStudent) {
          rounds.push({ studentMsg: next, aiMsg: cur })
          i += 2
        } else {
          rounds.push({ studentMsg: null, aiMsg: cur })
          i += 1
        }
      }
    }

    return rounds.map((r, idx) => {
      const sText = r.studentMsg?.text || r.studentMsg?.content || '—'
      const aText = r.aiMsg?.text || r.aiMsg?.content || '—'
      const rawType = r.aiMsg?.nodeKind || r.aiMsg?.nodeType || r.studentMsg?.nodeKind || r.studentMsg?.nodeType || (r.aiMsg?.friction ? 'friction' : '')
      const tone = mapTone(null, rawType, idx, rounds.length)
      const friction = tone === 'orange' || tone === 'red'
      return {
        id: idx + 1,
        dot: idx + 1,
        title: r.aiMsg?.nodeLabel || (idx === 0 ? 'Initial Idea' : friction ? `Friction — Round ${idx + 1}` : idx === rounds.length - 1 ? 'Final Reasoning' : `Revision ${idx + 1}`),
        sub: sText !== '—' ? (sText.length > 48 ? `${sText.slice(0, 48)}…` : sText) : (aText.length > 48 ? `${aText.slice(0, 48)}…` : aText),
        tone,
        friction,
        Icon: iconForTone(tone, idx),
        evidenceLabel: r.aiMsg?.nodeLabel || `Turn ${idx + 1}`,
        quote: sText,
        ai: aText,
        impact: r.aiMsg?.analysis || r.aiMsg?.reason || 'การโต้ตอบระหว่างนักศึกษากับ Socratic AI',
        time: formatStepTime(r.studentMsg?.time || r.studentMsg?.timestamp || r.aiMsg?.time || r.aiMsg?.timestamp, idx),
      }
    })
  }

  return []
}

function buildRubricList(detail){
  const raw = detail?.rubricBreakdown || detail?.rubricScores
  if (Array.isArray(raw)) {
    return raw.map((r) => {
      if (r.v !== undefined) {
        return { k: r.k || r.label || r.name || 'Criterion', v: Math.max(0, Math.min(100, Math.round(Number(r.v) || 0))) }
      }
      const max = Number(r.weight || r.max || 100)
      const val = Number(r.score ?? r.value ?? 0)
      const pct = r.pct !== undefined ? Number(r.pct) : (max > 0 && max <= 100 && val <= max ? Math.round((val / max) * 100) : Math.round(val))
      return { k: r.label || r.name || r.k || 'Criterion', v: Math.max(0, Math.min(100, pct)) }
    })
  }
  if (raw && typeof raw === 'object') {
    const labelMap = {
      correctness: 'Correctness',
      reasoning: 'Reasoning Depth',
      tradeOffs: 'Trade-offs & Edge Cases',
      efficiency: 'Efficiency',
      explanation: 'Explanation Quality',
    }
    return Object.entries(raw).map(([k, v]) => ({
      k: labelMap[k] || k,
      v: Math.max(0, Math.min(100, Math.round(Number(v) || 0))),
    }))
  }
  return []
}

export default function ThoughtProcessModal({ open, onClose, student, assignmentId, assignment, onUpdated }){
  const [selected, setSelected] = useState(1)
  const [score, setScore] = useState(0)
  const [aiSuggestedScore, setAiSuggestedScore] = useState(0)
  const [comment, setComment] = useState('')
  const [toast, setToast] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [detail, setDetail] = useState(null)
  const [zoom, setZoom] = useState(1)
  const panelRef = useRef(null)
  const toastTimer = useRef(null)

  /* Instructor actions on this submission. `openAction` is which inline
     composer is showing — only one at a time, so the modal never stacks. */
  const [openAction, setOpenAction] = useState(null)   // 'push' | 'deduct' | null
  const [pushText, setPushText] = useState('')
  const [deduction, setDeduction] = useState(10)
  const [deductReason, setDeductReason] = useState('')
  const [unlocked, setUnlocked] = useState(false)
  const [flagConfirmed, setFlagConfirmed] = useState(false)

  const showToast = (m) => {
    setToast(m)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 2200)
  }

  useEffect(() => () => clearTimeout(toastTimer.current), [])

  useEffect(() => {
    if (!open) {
      document.body.style.overflow = ''
      return
    }
    document.body.style.overflow = 'hidden'
    setOpenAction(null)
    setPushText('')
    setDeduction(10)
    setDeductReason('')
    setZoom(1)

    const initialScore = Number(student?.score ?? student?.depth ?? 0)
    setScore(initialScore)
    setAiSuggestedScore(initialScore)
    setComment(student?.feedback || '')
    setUnlocked(student?.status === 'returned_for_revision')
    setFlagConfirmed(Boolean(student?.flagConfirmed))
    setDetail(null)

    const uid = student?.userId || student?.id
    if (!uid || !assignmentId) return

    let cancelled = false
    setLoading(true)
    getSubmissionDetail(uid, assignmentId)
      .then((res) => {
        if (cancelled) return
        const d = res?.submission ? { ...res, ...res.submission } : res
        setDetail(d)
        const s = Number(d?.score ?? d?.aiScore ?? initialScore)
        setScore(s)
        setAiSuggestedScore(Number(d?.aiScore ?? d?.suggestedScore ?? s))
        setComment(d?.feedback || '')
        setUnlocked(d?.status === 'returned_for_revision')
        setFlagConfirmed(Boolean(d?.flagConfirmed))
      })
      .catch((err) => {
        if (!cancelled) showToast(err?.message || 'โหลดรายละเอียดการส่งไม่สำเร็จ')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => { cancelled = true; document.body.style.overflow = '' }
  }, [open, student, assignmentId])

  const steps = useMemo(() => buildSteps(detail), [detail])
  const rubricList = useMemo(() => buildRubricList(detail), [detail])

  useEffect(() => {
    if (steps.length > 0) {
      const firstFriction = steps.find((s) => s.friction)
      setSelected(firstFriction ? firstFriction.id : steps[0].id)
    } else {
      setSelected(1)
    }
  }, [steps])

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && open) onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const userId = student?.userId || student?.id
  const name = detail?.studentName || student?.name || 'Student'
  const sid = detail?.studentId || student?.studentId || student?.id || '—'
  const depth = Number(detail?.depth ?? student?.depth ?? 0)
  const flagLabel = detail?.flag || student?.flag || ''
  const category = student?.band
    || (student?.tag?.includes('Complete') ? 'green' : flagLabel ? 'flagged' : 'growth')
  const badgeText = category === 'green'
    ? 'Green Pass — Ready to approve'
    : category === 'flagged'
      ? 'Flagged — Needs review'
      : 'Growth — Strong Progress'
  const badgeClass = category === 'green' ? 'tpm-badge--green' : category === 'flagged' ? 'tpm-badge--red' : 'tpm-badge--orange'

  const activeStep = steps.find((s) => s.id === selected) || steps[0] || null

  const audit = detail?.integrity || detail?.telemetry || detail?.audit || {}
  const pasteCount = Number(audit.pasteCount ?? detail?.pasteCount ?? 0)
  const timeSpent = formatDuration(audit.timeSpent ?? detail?.timeSpent)
  const typingConsistency = audit.typingConsistency ?? detail?.typingConsistency ?? '—'
  const revisions = Number(audit.revisions ?? detail?.revisions ?? detail?.iterations ?? Math.max(0, steps.length - 1))
  const aiInteractions = Number(audit.aiInteractions ?? detail?.aiInteractions ?? (Array.isArray(detail?.dialogue) ? detail.dialogue.length : steps.length * 2))
  const frictionsResolved = Number(detail?.frictionsResolved ?? detail?.frictionCount ?? steps.filter((s) => s.friction).length)

  const handleSaveGrade = async (status = 'graded', toastLabel) => {
    if (!userId || !assignmentId || saving) return
    setSaving(true)
    try {
      await overrideGrade(userId, assignmentId, {
        score: Number(score),
        feedback: comment,
        status,
      })
      showToast(toastLabel || `Confirmed grade ${score} for ${name}`)
      onUpdated?.()
    } catch (err) {
      showToast(err?.message || 'บันทึกคะแนนไม่สำเร็จ')
    } finally {
      setSaving(false)
    }
  }

  const handleUnlockRetake = async () => {
    if (!userId || !assignmentId || saving || unlocked) return
    setSaving(true)
    try {
      await overrideGrade(userId, assignmentId, { returnForRevision: true })
      setUnlocked(true)
      setOpenAction(null)
      showToast(`Retake unlocked for ${name} — 1 more attempt`)
      onUpdated?.()
    } catch (err) {
      showToast(err?.message || 'ปลดล็อกให้ส่งซ้ำไม่สำเร็จ')
    } finally {
      setSaving(false)
    }
  }

  const sendPush = async () => {
    if (!pushText.trim() || !userId || !assignmentId || saving) return
    setSaving(true)
    try {
      await sendInterventions({
        mode: 'targeted_push',
        assignmentId,
        items: [{ studentId: userId, prompt: pushText.trim() }],
      })
      setOpenAction(null)
      setPushText('')
      showToast('Question pushed into the student’s chat')
      onUpdated?.()
    } catch (err) {
      showToast(err?.message || 'ส่งคำถามติดตามไม่สำเร็จ')
    } finally {
      setSaving(false)
    }
  }

  const confirmFlag = async () => {
    if (!deductReason.trim() || !userId || !assignmentId || saving) return
    setSaving(true)
    try {
      const nextScore = Math.max(0, Math.round(score * (1 - deduction / 100)))
      await overrideGrade(userId, assignmentId, {
        confirmFlag: true,
        flagDeduction: deduction,
        flagDeductReason: deductReason.trim(),
      })
      setScore(nextScore)
      setFlagConfirmed(true)
      setOpenAction(null)
      showToast(`Flag confirmed · −${deduction}% applied`)
      onUpdated?.()
    } catch (err) {
      showToast(err?.message || 'ยืนยันการหักคะแนนไม่สำเร็จ')
    } finally {
      setSaving(false)
    }
  }

  const courseLabel = assignment?.courseId || detail?.courseCode || 'CS211'
  const assignmentLabel = assignment?.title
    ? `${assignment.code || assignmentId.toUpperCase()} - ${assignment.title}`
    : (detail?.assignmentTitle || assignmentId || 'Assignment')

  return (
    <div className="tpm-root">
      <div className="tpm-overlay" onClick={onClose} />
      <div className="tpm-glow" aria-hidden />
      <div className="tpm-panel" ref={panelRef} role="dialog" aria-modal="true">
        {/* header */}
        <div className="tpm-header">
          <div className="tpm-header__title">
            Student Thought Process {loading ? <small style={{ fontSize:11, fontWeight:600, color:'var(--muted)', marginLeft:8 }}>กำลังโหลด…</small> : null}
          </div>
          <button className="tpm-icon-btn" onClick={onClose} aria-label="close"><IconX size={18}/></button>
        </div>

        <div className="tpm-body">
          {/* top profile + stats */}
          <div className="tpm-top">
            <div className="tpm-profile">
              <img className="tpm-avatar" src={avatarFor(name)} alt="" />
              <div>
                <div className="tpm-name">{name}</div>
                <div className="tpm-sid">{sid}</div>
              </div>
            </div>
            <div className="tpm-course">
              <div className="tpm-course__k">Course</div>
              <div className="tpm-course__v">{courseLabel}</div>
              <div className="tpm-course__k" style={{marginTop:6}}>Assignment</div>
              <div className="tpm-course__v">{assignmentLabel}</div>
            </div>
            <div className={`tpm-badge ${badgeClass}`}><IconLayers size={12}/>{badgeText}</div>
          </div>

          <div className="tpm-stats">
            <div className="tpm-stat-card tpm-stat-card--depth">
              <div className="tpm-stat-label">Cognitive Depth</div>
              <div className="tpm-stat-main">
                <span className="tpm-stat-num">{depth}<small> / 100</small></span>
                <span className="tpm-ring" style={{"--p": depth}}><span className="tpm-ring__inner"><span className="tpm-ring__num">{depth}</span></span></span>
              </div>
            </div>
            <div className="tpm-stat-card">
              <div className="tpm-stat-icon tpm-stat-icon--slate"><IconGitBranch size={16}/></div>
              <div><div className="tpm-stat-k">{steps.length}</div><div className="tpm-stat-v">Reasoning Steps</div></div>
            </div>
            <div className="tpm-stat-card">
              <div className="tpm-stat-icon tpm-stat-icon--amber"><IconShield size={16}/></div>
              <div><div className="tpm-stat-k">{frictionsResolved}</div><div className="tpm-stat-v">Frictions Resolved</div></div>
            </div>
            <div className="tpm-stat-card">
              <div className="tpm-stat-icon tpm-stat-icon--violet"><IconRefresh size={16}/></div>
              <div><div className="tpm-stat-k">{revisions}</div><div className="tpm-stat-v">Iterations</div></div>
            </div>
          </div>

          {/* main grid */}
          <div className="tpm-main-grid">
            {/* flow */}
            <div className="tpm-flow-card">
              <div className="tpm-flow-toolbar">
                <button className="tpm-tool" aria-label="reset zoom" onClick={() => setZoom(1)}><IconMaximize size={12}/></button>
                <button className="tpm-tool" aria-label="zoom in" onClick={() => setZoom((z) => Math.min(1.15, +(z + 0.08).toFixed(2)))}><IconPlus size={12}/></button>
                <button className="tpm-tool" aria-label="zoom out" onClick={() => setZoom((z) => Math.max(0.85, +(z - 0.08).toFixed(2)))}><IconMinus size={12}/></button>
              </div>

              {steps.length === 0 ? (
                <div style={{ padding:'28px 16px 20px 38px', textAlign:'center', fontSize:12, color:'var(--muted)' }}>
                  {loading ? 'กำลังโหลดลำดับความคิด…' : 'ยังไม่มีบันทึกขั้นตอนการคิดสำหรับงานนี้'}
                </div>
              ) : (
                <div className="tpm-flow" style={{ transform:`scale(${zoom})`, transformOrigin:'top left' }}>
                  {steps.map((s, idx) => (
                    <div key={s.id} className="tpm-flow-item" style={{'--d': `${90+idx*70}ms`}}>
                      <button
                        className={`tpm-node tpm-node--${s.tone} ${selected===s.id?'is-active':''} ${s.friction?'is-friction':''}`}
                        onClick={() => setSelected(s.id)}
                      >
                        <span className="tpm-node__icon"><s.Icon size={12}/></span>
                        <span className="tpm-node__body">
                          <span className="tpm-node__num">{s.dot}</span>
                          <span className="tpm-node__title">{s.title}</span>
                          <span className="tpm-node__sub">{s.sub}</span>
                        </span>
                        {s.friction && <span className="tpm-node__pulse" aria-hidden />}
                      </button>
                      {idx < steps.length - 1 && (
                        <span className={`tpm-conn ${selected===s.id || selected===steps[idx+1].id ? 'is-active':''}`}>
                          <span className="tpm-conn__line" />
                          <span className="tpm-conn__dot" />
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="tpm-hint">Select any node to view evidence detail on the right.</div>
            </div>

            {/* middle evidence */}
            <div className="tpm-evidence">
              {activeStep ? (
                <div className="tpm-evidence-card" key={activeStep.id}>
                  <div className="tpm-evidence__head">
                    <span className="tpm-evidence__title">Evidence Detail</span>
                    <button className="tpm-evidence__close" onClick={() => setSelected(steps[0].id)} aria-label="reset step"><IconX size={12}/></button>
                  </div>
                  <div className="tpm-evidence__badge"><IconAlertTriangle size={10}/>{activeStep.evidenceLabel}</div>

                  <div className="tpm-evidence__section">
                    <div className="tpm-evidence__label">Student said:</div>
                    <div className="tpm-evidence__quote">{activeStep.quote}</div>
                  </div>
                  <div className="tpm-evidence__section tpm-evidence__section--ai">
                    <div className="tpm-evidence__label">AI asked:</div>
                    <div className="tpm-evidence__quote tpm-evidence__quote--ai">{activeStep.ai}</div>
                  </div>
                  <div className="tpm-evidence__section">
                    <div className="tpm-evidence__label">Reasoning Impact</div>
                    <div className="tpm-evidence__text">{activeStep.impact}</div>
                  </div>
                  <div className="tpm-evidence__time"><IconClock size={12}/>{activeStep.time}</div>
                </div>
              ) : (
                <div className="tpm-evidence-card">
                  <div className="tpm-evidence__head">
                    <span className="tpm-evidence__title">Evidence Detail</span>
                  </div>
                  <div className="tpm-evidence__text" style={{ color:'var(--muted)' }}>
                    {loading ? 'กำลังโหลดข้อมูลหลักฐาน…' : 'ยังไม่มีข้อความสนทนาในงานนี้'}
                  </div>
                </div>
              )}
            </div>

            {/* right audit */}
            <div className="tpm-side">
              <div className="tpm-audit-card">
                <div className="tpm-card-head">Integrity Audit <IconInfo size={11}/><span style={{marginLeft:'auto', color: pasteCount > 0 ? '#E53E3E' : 'var(--green)'}}><IconShield size={12}/></span></div>
                <div className="tpm-audit-row"><span>Time Spent</span><b>{timeSpent}</b></div>
                <div className="tpm-audit-row">
                  <span>Paste Events</span>
                  <b style={{display:'inline-flex',gap:4,alignItems:'center'}}>
                    {pasteCount} {pasteCount > 0 && <span style={{color:'#E53E3E'}}><IconAlertTriangle size={10}/></span>}
                  </b>
                </div>
                <div className="tpm-audit-row"><span>Typing Consistency</span><b>{typeof typingConsistency === 'number' ? `${typingConsistency}%` : typingConsistency}</b></div>
                <div className="tpm-audit-row"><span>Reasoning Revisions</span><b>{revisions}</b></div>
                <div className="tpm-audit-row"><span>AI Interactions</span><b>{aiInteractions}</b></div>
                <button className="tpm-link" onClick={() => showToast(`Paste events: ${pasteCount} · AI turns: ${aiInteractions}`)}>
                  View Full Audit Log <IconChevronRight size={12}/>
                </button>
              </div>

              <div className="tpm-assess-card">
                <div className="tpm-card-head">AI Process Assessment <IconInfo size={11}/></div>
                <div className="tpm-overall">
                  <div><div className="tpm-overall__label">Overall Process Score</div><div className="tpm-overall__sub">Weighted across rubric dimensions</div></div>
                  <div className="tpm-score-ring" style={{"--p": score}}>
                    <div className="tpm-score-ring__inner"><b>{score}</b><span>/ 100</span></div>
                  </div>
                </div>
                {rubricList.length === 0 ? (
                  <div style={{ fontSize:11, color:'var(--muted)', padding:'6px 0' }}>ยังไม่มีคะแนนแยกตามเกณฑ์ rubric</div>
                ) : (
                  rubricList.map((r) => (
                    <div key={r.k} className="tpm-bar-row">
                      <div className="tpm-bar-head"><span>{r.k}</span><b>{r.v}</b></div>
                      <div className="tpm-bar-track"><div className="tpm-bar-fill" style={{width:`${r.v}%`}}/></div>
                    </div>
                  ))
                )}
                <div className="tpm-note">
                  <span className="tpm-note__dot"><IconCheck size={8}/></span>
                  {detail?.feedback || 'ประเมินจากความต่อเนื่องของการให้เหตุผลและการแก้จุดสะดุดด้วยตนเอง'}
                </div>
              </div>
            </div>
          </div>

          {/* timeline bottom */}
          <div className="tpm-timeline">
            <div className="tpm-card-head" style={{marginBottom:10}}>
              Reasoning Timeline <span style={{marginLeft:6, fontWeight:500, color:'var(--muted)', fontSize:11}}>Click to jump to step</span>
            </div>
            {steps.length === 0 ? (
              <div style={{ fontSize:12, color:'var(--muted)' }}>ยังไม่มีไทม์ไลน์การให้เหตุผล</div>
            ) : (
              <div className="tpm-timeline__row" style={{ gridTemplateColumns: `repeat(${Math.max(1, Math.min(5, steps.length))}, minmax(110px, 1fr))` }}>
                {steps.slice(0, 5).map((t, i, arr) => {
                  const tone = t.tone === 'red' ? 'red' : t.tone === 'orange' ? 'orange' : 'green'
                  return (
                    <button
                      key={t.id}
                      className={`tpm-round ${selected === t.id ? 'is-active' : ''} tpm-round--${tone}`}
                      onClick={() => setSelected(t.id)}
                    >
                      <div className="tpm-round__head">Round {i + 1}</div>
                      <div className="tpm-round__icon"><t.Icon size={12}/></div>
                      <div className="tpm-round__title">{t.title}</div>
                      <div className="tpm-round__time">{t.time}</div>
                      {i < arr.length - 1 && <span className="tpm-round__arrow"><IconChevronRight size={12}/></span>}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* footer */}
        <div className="tpm-actions">
          <div className="tpm-actions__row">
            <span className="tpm-actions__label">Instructor Actions</span>

            <button
              className={`tpm-act ${unlocked ? 'is-done' : ''}`}
              disabled={unlocked || saving}
              onClick={handleUnlockRetake}
            >
              <IconUnlock size={13}/> {unlocked ? 'Retake unlocked' : 'Unlock for Retake'}
            </button>

            <button
              className={`tpm-act ${openAction==='push' ? 'is-open' : ''}`}
              disabled={saving}
              onClick={() => setOpenAction((a) => a === 'push' ? null : 'push')}
            >
              <IconSend size={13}/> Send Targeted Push
            </button>

            {(flagLabel || category === 'flagged') && (
              <button
                className={`tpm-act tpm-act--danger ${openAction==='deduct' ? 'is-open' : ''} ${flagConfirmed ? 'is-done' : ''}`}
                disabled={flagConfirmed || saving}
                onClick={() => setOpenAction((a) => a === 'deduct' ? null : 'deduct')}
              >
                <IconAlertTriangle size={13}/> {flagConfirmed ? 'Flag confirmed' : 'Confirm Flag & Deduct'}
              </button>
            )}
          </div>

          {openAction==='push' && (
            <div className="tpm-compose">
              <label className="tpm-compose__label" htmlFor="tpm-push">
                One sentence, dropped straight into the student&rsquo;s existing chat.
              </label>
              <div className="tpm-compose__row">
                <input
                  id="tpm-push" className="tpm-compose__input" maxLength={140} value={pushText}
                  placeholder="e.g. Re-read slide 18, then answer this point again."
                  onChange={(e) => setPushText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && pushText.trim()) sendPush() }}
                />
                <button className="tpm-btn tpm-btn--primary" disabled={!pushText.trim() || saving} onClick={sendPush}>
                  <IconSend size={13}/> {saving ? 'Sending…' : 'Send'}
                </button>
              </div>
              <div className="tpm-count">{pushText.length} / 140</div>
            </div>
          )}

          {openAction==='deduct' && (
            <div className="tpm-compose tpm-compose--danger">
              <label className="tpm-compose__label">
                Confirms the <b>{flagLabel || 'Integrity'}</b> flag on this submission and applies the deduction to the final score.
              </label>
              <div className="tpm-compose__row">
                <div className="tpm-deduct">
                  {[5, 10, 25, 50, 100].map((d) => (
                    <button
                      key={d} type="button"
                      className={`tpm-deduct__opt ${deduction === d ? 'is-active' : ''}`}
                      onClick={() => setDeduction(d)}
                    >−{d}%</button>
                  ))}
                </div>
                <input
                  className="tpm-compose__input" maxLength={120} value={deductReason}
                  placeholder="Reason recorded on the student's record…"
                  onChange={(e) => setDeductReason(e.target.value)}
                />
                <button className="tpm-btn tpm-btn--danger" disabled={!deductReason.trim() || saving} onClick={confirmFlag}>
                  <IconCheck size={13}/> {saving ? 'Saving…' : 'Confirm'}
                </button>
              </div>
              <div className="tpm-count">
                Score {score} → <b>{Math.max(0, Math.round(score * (1 - deduction / 100)))}</b> after −{deduction}%
              </div>
            </div>
          )}
        </div>

        <div className="tpm-footer">
          <div className="tpm-footer__score">
            <div className="tpm-footer__label">AI Suggested Score</div>
            <div className="tpm-footer__num">{aiSuggestedScore}<small> / 100</small></div>
          </div>
          <div className="tpm-footer__override">
            <div className="tpm-footer__label">Manual Score Override</div>
            <div className="tpm-input-wrap">
              <input
                className="tpm-input" type="number" min={0} max={100} value={score}
                onChange={(e) => setScore(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
              />
              <span>/ 100</span>
            </div>
          </div>
          <div className="tpm-footer__comment">
            <div className="tpm-footer__label">Instructor Comment</div>
            <textarea
              className="tpm-textarea" value={comment} onChange={(e) => setComment(e.target.value)}
              maxLength={500} placeholder="Add feedback for the student..." rows={2}
            />
            <div className="tpm-count">{comment.length} / 500</div>
          </div>
          <div className="tpm-footer__actions">
            <button
              className="tpm-btn tpm-btn--ghost"
              disabled={saving}
              onClick={() => handleSaveGrade('graded', 'Draft saved')}
            >
              Save Draft
            </button>
            <button
              className="tpm-btn tpm-btn--primary"
              disabled={saving}
              onClick={() => handleSaveGrade('graded', `Confirmed grade ${score} for ${name}`)}
            >
              <IconCheck size={14}/> {saving ? 'Saving…' : 'Confirm Grade'}
            </button>
          </div>
        </div>

        {toast && <div className="tpm-toast">{toast}</div>}
      </div>
    </div>
  )
}
