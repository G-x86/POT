import React, { useEffect, useState, useRef } from 'react'
import {
  IconX, IconInfo, IconClock, IconGitBranch, IconShield, IconRefresh,
  IconLightbulb, IconSearchDiff, IconPencil, IconLayers, IconAlertTriangle,
  IconCheckCircle, IconChevronRight, IconSave, IconCheck, IconChevronDown,
  IconPlus, IconMinus, IconMaximize, IconUnlock, IconSend
} from './Icons.jsx'

const STEPS = [
  { id:1, title:'Initial Idea', sub:'Start of reasoning', Icon: IconLightbulb, tone:'blue', dot:1 },
  { id:2, title:'Concurrency Assumption', sub:'Assumed operations are independent', Icon: IconLayers, tone:'blue', dot:2 },
  { id:3, title:'Friction — Race Condition', sub:'Potential simultaneous access', Icon: IconAlertTriangle, tone:'orange', dot:3, friction:true },
  { id:4, title:'Revision', sub:'Introduce synchronization', Icon: IconPencil, tone:'blue', dot:4 },
  { id:5, title:'Friction — Deadlock Risk', sub:'Lock ordering may cause loop', Icon: IconAlertTriangle, tone:'red', dot:5, friction:true },
  { id:6, title:'Resolution — Thread-Safe Design', sub:'Correctness with fine-grained lock', Icon: IconCheckCircle, tone:'green', dot:6 },
]

const EVIDENCE = {
  1:{ label:'Initial Hypothesis', quote:'"I will start by modelling the algorithm as if it runs in a single thread to isolate the logic."', ai:'"How might multiple threads change the order of these operations?"', impact:'Student established a baseline mental model before introducing concurrency.' },
  2:{ label:'Assumption Node', quote:'"I think the threads can access the shared variable safely because the operation happens very quickly."', ai:'"What happens if two threads reach this operation at exactly the same time?"', impact:'Student assumed atomicity without verifying synchronization guarantees.' },
  3:{ label:'Friction Node • Race Condition', quote:'"I think the threads can access the shared variable safely because the operation happens very quickly."', ai:'"What happens if two threads reach this operation at exactly the same time?"', impact:'Student revised the original assumption after identifying a concurrency edge case.' },
  4:{ label:'Revision Step', quote:'"I added a mutex around the critical section to ensure exclusive access."', ai:'"Can you justify why this lock scope is sufficient?"', impact:'Student applied synchronization but needed to validate lock granularity.' },
  5:{ label:'Friction Node • Deadlock Risk', quote:'"I nested two locks to protect both resources; it should be safe."', ai:'"What if Thread A holds Lock 1 waits for Lock 2 while Thread B does the opposite?"', impact:'Student recognized circular wait and explored lock ordering strategy.' },
  6:{ label:'Resolution', quote:'"Using a single fine-grained lock with consistent ordering eliminates both race and deadlock."', ai:'"How do you verify this design handles interleavings correctly?"', impact:'Student synthesized a thread-safe solution with clear correctness reasoning.' },
}

const TIMELINE = [
  { round:'Round 1', title:'Initial\nhypothesis', time:'00:00', tone:'green', Icon: IconCheckCircle },
  { round:'Round 2', title:'Concurrency\nchallenge', time:'02:14', tone:'orange', Icon: IconAlertTriangle, active:true },
  { round:'Round 3', title:'Student revised\napproach', time:'07:32', tone:'green', Icon: IconCheckCircle },
  { round:'Round 4', title:'Deadlock\nchallenge', time:'12:48', tone:'red', Icon: IconAlertTriangle },
  { round:'Round 5', title:'Final\nresolution', time:'17:26', tone:'green', Icon: IconCheckCircle },
]

function avatarFor(name){
  return `https://i.pravatar.cc/100?img=${(name?.charCodeAt(0)%70)+1}`
}

export default function ThoughtProcessModal({ open, onClose, student }){
  const [selected, setSelected] = useState(3)
  const [score, setScore] = useState(86)
  const [comment, setComment] = useState('Good recovery after identifying the race condition...')
  const [toast, setToast] = useState('')
  const panelRef = useRef(null)

  /* Instructor actions on this submission. `openAction` is which inline
     composer is showing — only one at a time, so the modal never stacks. */
  const [openAction, setOpenAction] = useState(null)   // 'push' | 'deduct' | null
  const [pushText, setPushText] = useState('')
  const [deduction, setDeduction] = useState(10)
  const [deductReason, setDeductReason] = useState('')
  const [unlocked, setUnlocked] = useState(false)
  const [flagConfirmed, setFlagConfirmed] = useState(false)

  const sendPush = () => {
    if(!pushText.trim()) return
    setOpenAction(null)
    setPushText('')
    showToast('Question pushed into the student’s chat')
  }

  const confirmFlag = () => {
    if(!deductReason.trim()) return
    setScore(s => Math.max(0, Math.round(s * (1 - deduction / 100))))
    setFlagConfirmed(true)
    setOpenAction(null)
    showToast(`Flag confirmed · −${deduction}% applied`)
  }

  useEffect(()=>{
    if(open){
      setSelected(3)
      const s = student?.depth ? Math.min(98, Math.max(72, Math.round(student.depth + (student.effort? (student.effort-75)/5 : 0)))) : 88
      setScore(s)
      setOpenAction(null); setPushText(''); setDeduction(10); setDeductReason('')
      setUnlocked(false); setFlagConfirmed(false)
      document.body.style.overflow='hidden'
    } else {
      document.body.style.overflow=''
    }
    return ()=>{ document.body.style.overflow='' }
  },[open, student])

  useEffect(()=>{
    const onKey=(e)=>{ if(e.key==='Escape' && open) onClose() }
    window.addEventListener('keydown', onKey)
    return ()=>window.removeEventListener('keydown', onKey)
  },[open, onClose])

  if(!open) return null

  const name = student?.name || 'Narin S.'
  const sid = student?.id || 'B6612345'
  const depth = student?.depth || 88
  const category = student?.tag?.includes('Complete') ? 'green' : student?.tag?.includes('Improved') ? 'growth' : student?.flag ? 'flagged' : 'growth'
  const badgeText = category==='green' ? 'Green Pass — Ready to approve' : category==='flagged' ? 'Flagged — Needs review' : 'Growth — Strong Progress'
  const badgeClass = category==='green' ? 'tpm-badge--green' : category==='flagged' ? 'tpm-badge--red' : 'tpm-badge--orange'

  const ev = EVIDENCE[selected]

  const showToast=(m)=>{ setToast(m); setTimeout(()=>setToast(''),2200)}

  return (
    <div className="tpm-root">
      <div className="tpm-overlay" onClick={onClose} />
      <div className="tpm-glow" aria-hidden />
      <div className="tpm-panel" ref={panelRef} role="dialog" aria-modal="true">
        {/* header */}
        <div className="tpm-header">
          <div className="tpm-header__title">Student Thought Process</div>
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
              <div className="tpm-course__v">CS211 · Algorithm Design</div>
              <div className="tpm-course__k" style={{marginTop:6}}>Assignment</div>
              <div className="tpm-course__v">Homework 03 - Concurrent Algorithms</div>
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
              <div><div className="tpm-stat-k">6</div><div className="tpm-stat-v">Reasoning Steps</div></div>
            </div>
            <div className="tpm-stat-card">
              <div className="tpm-stat-icon tpm-stat-icon--amber"><IconShield size={16}/></div>
              <div><div className="tpm-stat-k">3</div><div className="tpm-stat-v">Frictions Resolved</div></div>
            </div>
            <div className="tpm-stat-card">
              <div className="tpm-stat-icon tpm-stat-icon--violet"><IconRefresh size={16}/></div>
              <div><div className="tpm-stat-k">4</div><div className="tpm-stat-v">Iterations</div></div>
            </div>
          </div>

          {/* main grid */}
          <div className="tpm-main-grid">
            {/* flow */}
            <div className="tpm-flow-card">
              <div className="tpm-flow-toolbar">
                <button className="tpm-tool" aria-label="expand"><IconMaximize size={12}/></button>
                <button className="tpm-tool" aria-label="zoom in"><IconPlus size={12}/></button>
                <button className="tpm-tool" aria-label="zoom out"><IconMinus size={12}/></button>
              </div>

              <div className="tpm-flow">
                {STEPS.map((s, idx)=>(
                  <div key={s.id} className="tpm-flow-item" style={{'--d': `${90+idx*70}ms`}}>
                    <button
                      className={`tpm-node tpm-node--${s.tone} ${selected===s.id?'is-active':''} ${s.friction?'is-friction':''}`}
                      onClick={()=>setSelected(s.id)}
                    >
                      <span className="tpm-node__icon"><s.Icon size={12}/></span>
                      <span className="tpm-node__body">
                        <span className="tpm-node__num">{s.dot}</span>
                        <span className="tpm-node__title">{s.title}</span>
                        <span className="tpm-node__sub">{s.sub}</span>
                      </span>
                      {s.friction && <span className="tpm-node__pulse" aria-hidden />}
                    </button>
                    {idx < STEPS.length-1 && (
                      <span className={`tpm-conn ${selected===s.id || selected===STEPS[idx+1].id ? 'is-active':''}`}>
                        <span className="tpm-conn__line" />
                        <span className="tpm-conn__dot" />
                      </span>
                    )}
                  </div>
                ))}
              </div>

              <div className="tpm-hint">Select any node to view evidence detail on the right.</div>
            </div>

            {/* middle evidence */}
            <div className="tpm-evidence">
              <div className="tpm-evidence-card" key={selected}>
                <div className="tpm-evidence__head">
                  <span className="tpm-evidence__title">Evidence Detail</span>
                  <button className="tpm-evidence__close" onClick={()=>setSelected(3)}><IconX size={12}/></button>
                </div>
                <div className="tpm-evidence__badge"><IconAlertTriangle size={10}/>{ev.label}</div>

                <div className="tpm-evidence__section">
                  <div className="tpm-evidence__label">Student said:</div>
                  <div className="tpm-evidence__quote">{ev.quote}</div>
                </div>
                <div className="tpm-evidence__section tpm-evidence__section--ai">
                  <div className="tpm-evidence__label">AI asked:</div>
                  <div className="tpm-evidence__quote tpm-evidence__quote--ai">{ev.ai}</div>
                </div>
                <div className="tpm-evidence__section">
                  <div className="tpm-evidence__label">Reasoning Impact</div>
                  <div className="tpm-evidence__text">{ev.impact}</div>
                </div>
                <div className="tpm-evidence__time"><IconClock size={12}/>02:14</div>
              </div>

              {/* timeline inside middle? as per image it's bottom spanning */}
            </div>

            {/* right audit */}
            <div className="tpm-side">
              <div className="tpm-audit-card">
                <div className="tpm-card-head">Integrity Audit <IconInfo size={11}/><span style={{marginLeft:'auto', color:'var(--green)'}}><IconShield size={12}/></span></div>
                <div className="tpm-audit-row"><span>Time Spent</span><b>18m 42s</b></div>
                <div className="tpm-audit-row"><span>Paste Events</span><b style={{display:'inline-flex',gap:4,alignItems:'center'}}>1 <span style={{color:'#E53E3E'}}><IconAlertTriangle size={10}/></span></b></div>
                <div className="tpm-audit-row"><span>Typing Consistency</span><b>94%</b></div>
                <div className="tpm-audit-row"><span>Reasoning Revisions</span><b>4</b></div>
                <div className="tpm-audit-row"><span>AI Interactions</span><b>12</b></div>
                <button className="tpm-link" onClick={()=>showToast('Full Audit Log — Coming soon')}>View Full Audit Log <IconChevronRight size={12}/></button>
              </div>

              <div className="tpm-assess-card">
                <div className="tpm-card-head">AI Process Assessment <IconInfo size={11}/></div>
                <div className="tpm-overall">
                  <div><div className="tpm-overall__label">Overall Process Score</div><div className="tpm-overall__sub">Weighted across 5 dimensions</div></div>
                  <div className="tpm-score-ring" style={{"--p": score}}>
                    <div className="tpm-score-ring__inner"><b>{score}</b><span>/ 100</span></div>
                  </div>
                </div>
                {[
                  {k:'Problem Understanding', v:91},
                  {k:'Hypothesis Quality', v:84},
                  {k:'Response to Friction', v:89},
                  {k:'Revision Quality', v:87},
                  {k:'Final Reasoning', v:85},
                ].map(r=>(
                  <div key={r.k} className="tpm-bar-row">
                    <div className="tpm-bar-head"><span>{r.k}</span><b>{r.v}</b></div>
                    <div className="tpm-bar-track"><div className="tpm-bar-fill" style={{width:`${r.v}%`}}/></div>
                  </div>
                ))}
                <div className="tpm-note"><span className="tpm-note__dot"><IconCheck size={8}/></span> Student demonstrated meaningful reasoning revision after encountering concurrency edge cases.</div>
              </div>
            </div>
          </div>

          {/* timeline bottom */}
          <div className="tpm-timeline">
            <div className="tpm-card-head" style={{marginBottom:10}}>Reasoning Timeline <span style={{marginLeft:6, fontWeight:500, color:'var(--muted)', fontSize:11}}>Click to jump to step</span></div>
            <div className="tpm-timeline__row">
              {TIMELINE.map((t, i)=>(
                <button
                  key={t.round}
                  className={`tpm-round ${t.active?'is-active':''} tpm-round--${t.tone}`}
                  onClick={()=>setSelected(i===1?3: i===3?5 : i+1)}
                >
                  <div className="tpm-round__head">{t.round}</div>
                  <div className="tpm-round__icon"><t.Icon size={12}/></div>
                  <div className="tpm-round__title">{t.title}</div>
                  <div className="tpm-round__time">{t.time}</div>
                  {i < TIMELINE.length-1 && <span className="tpm-round__arrow"><IconChevronRight size={12}/></span>}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* footer */}
        <div className="tpm-actions">
          <div className="tpm-actions__row">
            <span className="tpm-actions__label">Instructor Actions</span>

            <button
              className={`tpm-act ${unlocked ? 'is-done' : ''}`}
              disabled={unlocked}
              onClick={()=>{ setUnlocked(true); setOpenAction(null); showToast(`Retake unlocked for ${name} — 1 more attempt`) }}
            >
              <IconUnlock size={13}/> {unlocked ? 'Retake unlocked' : 'Unlock for Retake'}
            </button>

            <button
              className={`tpm-act ${openAction==='push' ? 'is-open' : ''}`}
              onClick={()=>setOpenAction(a => a==='push' ? null : 'push')}
            >
              <IconSend size={13}/> Send Targeted Push
            </button>

            {student?.flag && (
              <button
                className={`tpm-act tpm-act--danger ${openAction==='deduct' ? 'is-open' : ''} ${flagConfirmed ? 'is-done' : ''}`}
                disabled={flagConfirmed}
                onClick={()=>setOpenAction(a => a==='deduct' ? null : 'deduct')}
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
                  onChange={e=>setPushText(e.target.value)}
                  onKeyDown={e=>{ if(e.key==='Enter' && pushText.trim()) sendPush() }}
                />
                <button className="tpm-btn tpm-btn--primary" disabled={!pushText.trim()} onClick={sendPush}>
                  <IconSend size={13}/> Send
                </button>
              </div>
              <div className="tpm-count">{pushText.length} / 140</div>
            </div>
          )}

          {openAction==='deduct' && (
            <div className="tpm-compose tpm-compose--danger">
              <label className="tpm-compose__label">
                Confirms the <b>{student?.flag}</b> flag on this submission and applies the deduction to the final score.
              </label>
              <div className="tpm-compose__row">
                <div className="tpm-deduct">
                  {[5, 10, 25, 50, 100].map(d => (
                    <button
                      key={d} type="button"
                      className={`tpm-deduct__opt ${deduction===d ? 'is-active' : ''}`}
                      onClick={()=>setDeduction(d)}
                    >−{d}%</button>
                  ))}
                </div>
                <input
                  className="tpm-compose__input" maxLength={120} value={deductReason}
                  placeholder="Reason recorded on the student's record…"
                  onChange={e=>setDeductReason(e.target.value)}
                />
                <button className="tpm-btn tpm-btn--danger" disabled={!deductReason.trim()} onClick={confirmFlag}>
                  <IconCheck size={13}/> Confirm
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
            <div className="tpm-footer__num">{score}<small> / 100</small></div>
          </div>
          <div className="tpm-footer__override">
            <div className="tpm-footer__label">Manual Score Override</div>
            <div className="tpm-input-wrap">
              <input className="tpm-input" type="number" min={0} max={100} value={score} onChange={e=>setScore(Math.max(0,Math.min(100, Number(e.target.value)||0)))} />
              <span>/ 100</span>
            </div>
          </div>
          <div className="tpm-footer__comment">
            <div className="tpm-footer__label">Instructor Comment</div>
            <textarea className="tpm-textarea" value={comment} onChange={e=>setComment(e.target.value)} maxLength={500} placeholder="Add feedback for the student..." rows={2}/>
            <div className="tpm-count">{comment.length} / 500</div>
          </div>
          <div className="tpm-footer__actions">
            <button className="tpm-btn tpm-btn--ghost" onClick={()=>showToast('Draft saved')}>Save Draft</button>
            <button className="tpm-btn tpm-btn--primary" onClick={()=>showToast(`Confirmed grade ${score} for ${name}`)}><IconCheck size={14}/> Confirm Grade</button>
          </div>
        </div>

        {toast && <div className="tpm-toast">{toast}</div>}
      </div>
    </div>
  )
}
