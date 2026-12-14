import React, { useEffect, useState } from 'react'
import { IconX, IconCheck, IconAlertTriangle, IconClock, IconMessageCircle, IconSparkles } from './Icons.jsx'
import { buildRemedialQuest, buildDefenseBrief } from '../remediation.js'
import { sendInterventions } from '../lib/potApi.js'

/* Preview-then-send for the two flagged-column batch actions. The instructor
   sees exactly what each student will receive before anything goes out —
   these push work to real students, so they are never a one-click blind send. */
export default function BatchActionModal({ mode, students = [], assignmentId, onClose, onSuccess, onConfirm }){
  const open = Boolean(mode)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  useEffect(()=>{
    if(!open) return
    setSending(false)
    setError('')
    const onKey = (e)=>{ if(e.key === 'Escape' && !sending) onClose() }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return ()=>{
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose, sending])

  if(!open) return null

  const remedial = mode === 'remedial'
  const items = students.map((student) => {
    const built = remedial ? buildRemedialQuest(student) : buildDefenseBrief(student)
    return {
      ...built,
      userId: student.userId || student.id,
      studentCode: student.studentId || student.id,
    }
  })

  const handleConfirm = async () => {
    if (sending || items.length === 0) return
    setSending(true)
    setError('')
    try {
      await sendInterventions({
        mode,
        assignmentId,
        items: items.map((item) => ({
          studentId: item.userId,
          prompt: remedial
            ? item.quest
            : (item.questions?.join(' / ') || `Oral defense requested: ${item.flag || item.weak}`),
          focus: item.focus,
          weak: item.weak,
          questions: item.questions,
          minutes: item.minutes,
        })),
      })
      onSuccess?.(items)
      onConfirm?.(items)
    } catch (err) {
      setError(err?.message || 'ส่งคำสั่งไม่สำเร็จ กรุณาลองอีกครั้ง')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="bam-root" role="dialog" aria-modal="true" aria-label={remedial ? 'Assign remedial quests' : 'Request oral defense slots'}>
      <div className="bam-overlay" onClick={() => { if (!sending) onClose() }} />
      <div className="bam-panel">
        <header className="bam-head">
          <span className="bam-head__icon"><IconSparkles size={16}/></span>
          <div className="bam-head__text">
            <h2>{remedial ? 'Batch Assign Remedial Quest' : 'Request Oral Defense Slot'}</h2>
            <p>
              {remedial
                ? `PoT drafted one short task per student from the gap it logged. ${items.length} will be pushed to their canvas.`
                : `${items.length} students will be asked to book a 3-minute slot at the end of class. Your question sheet is below.`}
            </p>
          </div>
          <button className="bam-close" onClick={onClose} disabled={sending} aria-label="Close"><IconX size={18}/></button>
        </header>

        <div className="bam-body">
          {items.map(item => (
            <article className="bam-item" key={item.userId}>
              <div className="bam-item__head">
                <img className="avatar" src={`https://i.pravatar.cc/100?img=${((item.name || 'S').charCodeAt(0)%70)+1}`} alt="" />
                <div className="bam-item__who">
                  <strong>{item.name}</strong>
                  <small>{item.studentCode}</small>
                </div>
                <span className="bam-gap"><IconAlertTriangle size={10}/> {item.weak}</span>
              </div>

              {remedial ? (
                <>
                  <p className="bam-focus">Targets: {item.focus}</p>
                  <p className="bam-quest">{item.quest}</p>
                  <p className="bam-meta"><IconClock size={11}/> Est. {item.minutes} min · 1 question · due before next class</p>
                </>
              ) : (
                <>
                  <p className="bam-focus">Flagged for: {item.flag || item.weak}</p>
                  <ul className="bam-questions">
                    {item.questions.map((q, i) => <li key={i}><span>{i + 1}</span>{q}</li>)}
                  </ul>
                </>
              )}
            </article>
          ))}
          {error && (
            <div style={{
              background:'#FFF5F5', border:'1px solid #FFD1D1', color:'#C53030',
              borderRadius:10, padding:'8px 12px', fontSize:12, fontWeight:600,
            }}>
              {error}
            </div>
          )}
        </div>

        <footer className="bam-foot">
          <span className="bam-foot__note">
            {remedial
              ? 'Students see the task immediately in Thought Canvas.'
              : 'Students get a notification; the question sheet stays private to you.'}
          </span>
          <div className="bam-foot__actions">
            <button className="tpm-btn tpm-btn--ghost" onClick={onClose} disabled={sending}>Cancel</button>
            <button className="tpm-btn tpm-btn--primary" onClick={handleConfirm} disabled={sending || items.length === 0}>
              {sending ? 'Sending…' : remedial
                ? <><IconCheck size={14}/> Send {items.length} quest{items.length === 1 ? '' : 's'}</>
                : <><IconMessageCircle size={14}/> Notify {items.length} student{items.length === 1 ? '' : 's'}</>}
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}
