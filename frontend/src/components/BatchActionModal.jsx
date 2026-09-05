import React, { useEffect } from 'react'
import { IconX, IconCheck, IconAlertTriangle, IconClock, IconMessageCircle, IconSparkles } from './Icons.jsx'
import { buildRemedialQuest, buildDefenseBrief } from '../remediation.js'

/* Preview-then-send for the two flagged-column batch actions. The instructor
   sees exactly what each student will receive before anything goes out —
   these push work to real students, so they are never a one-click blind send. */
export default function BatchActionModal({ mode, students, onClose, onConfirm }){
  const open = Boolean(mode)

  useEffect(()=>{
    if(!open) return
    const onKey = (e)=>{ if(e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return ()=>{
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if(!open) return null

  const remedial = mode === 'remedial'
  const items = students.map(remedial ? buildRemedialQuest : buildDefenseBrief)

  return (
    <div className="bam-root" role="dialog" aria-modal="true" aria-label={remedial ? 'Assign remedial quests' : 'Request oral defense slots'}>
      <div className="bam-overlay" onClick={onClose} />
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
          <button className="bam-close" onClick={onClose} aria-label="Close"><IconX size={18}/></button>
        </header>

        <div className="bam-body">
          {items.map(item => (
            <article className="bam-item" key={item.id}>
              <div className="bam-item__head">
                <img className="avatar" src={`https://i.pravatar.cc/100?img=${(item.name.charCodeAt(0)%70)+1}`} alt="" />
                <div className="bam-item__who">
                  <strong>{item.name}</strong>
                  <small>{item.id}</small>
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
                  <p className="bam-focus">Flagged for: {item.flag}</p>
                  <ul className="bam-questions">
                    {item.questions.map((q, i) => <li key={i}><span>{i + 1}</span>{q}</li>)}
                  </ul>
                </>
              )}
            </article>
          ))}
        </div>

        <footer className="bam-foot">
          <span className="bam-foot__note">
            {remedial
              ? 'Students see the task immediately in Thought Canvas.'
              : 'Students get a notification; the question sheet stays private to you.'}
          </span>
          <div className="bam-foot__actions">
            <button className="tpm-btn tpm-btn--ghost" onClick={onClose}>Cancel</button>
            <button className="tpm-btn tpm-btn--primary" onClick={()=>onConfirm(items)}>
              {remedial
                ? <><IconCheck size={14}/> Send {items.length} quest{items.length === 1 ? '' : 's'}</>
                : <><IconMessageCircle size={14}/> Notify {items.length} student{items.length === 1 ? '' : 's'}</>}
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}
