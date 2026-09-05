import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  IconBrain, IconInfo, IconChevronDown, IconDownload,
  IconMoreVertical, IconCheck, IconTrendingUp, IconAlertTriangle,
  IconSparkles, IconGraduationCap, IconClock, IconMessageCircle, IconFlag,
  IconCheckCircle, IconArrowRight, IconArrowUp, IconChevronRight, IconStar,
  IconClipboardList, IconMessageCircle as IconChat
} from '../components/Icons.jsx'
import CohortTopBar from '../components/CohortTopBar.jsx'
import CohortSidebar from '../components/CohortSidebar.jsx'
import ThoughtProcessModal from '../components/ThoughtProcessModal.jsx'
import BatchActionModal from '../components/BatchActionModal.jsx'

const studentsGreen = [
  { name:'Tanawat P.', id:'B6501234', effort:92, depth:88, tag:'Rubric Complete' },
  { name:'Kanyarat S.', id:'B6501256', effort:90, depth:86, tag:'Rubric Complete' },
  { name:'Phumin T.', id:'B6501291', effort:89, depth:85, tag:'Rubric Complete' },
]
const studentsGrowth = [
  { name:'Suppakit J.', id:'B6501120', effort:78, depth:64, extra:'4 Iterations', tag:'Improved' },
  { name:'Natcha P.', id:'B6501142', effort:76, depth:62, extra:'4 Iterations', tag:'Improved' },
  { name:'Teeradon M.', id:'B6501177', effort:71, depth:58, extra:'3 Iterations', tag:'Improved' },
]
const studentsFlagged = [
  { name:'Worachai R.', id:'B6501008', effort:32, depth:22, flag:'Paste Detected', weak:'Concurrency' },
  { name:'Pimnara L.', id:'B6501033', effort:28, depth:18, flag:'Paste Detected', weak:'Memory Leak' },
  { name:'Chanon K.', id:'B6501045', effort:35, depth:24, flag:'Logic unchanged across iterations', weak:'Deadlock' },
]

function avatarFor(name){
  return `https://i.pravatar.cc/100?img=${(name.charCodeAt(0)%70)+1}`
}

export default function Dashboard(){
  const navigate=useNavigate()
  const [menuOpen,setMenuOpen]=useState(false)
  const [showToast,setShowToast]=useState('')
  const [modalOpen,setModalOpen]=useState(false)
  const [selectedStudent,setSelectedStudent]=useState(null)
  const toast=(msg)=>{ setShowToast(msg); setTimeout(()=>setShowToast(''),2200) }
  const openThought=(s)=>{ setSelectedStudent(s); setModalOpen(true) }

  // Flagged-column batch actions
  const [picked,setPicked]=useState([])            // student ids ticked in the red column
  const [batchMode,setBatchMode]=useState(null)    // 'remedial' | 'defense' | null
  const [sentTo,setSentTo]=useState({})            // id -> label shown on the card afterwards

  const allPicked = picked.length===studentsFlagged.length
  const togglePick=(id)=> setPicked(p=> p.includes(id)? p.filter(x=>x!==id) : [...p,id])
  const toggleAll=()=> setPicked(allPicked? [] : studentsFlagged.map(s=>s.id))
  const pickedStudents = studentsFlagged.filter(s=> picked.includes(s.id))

  const runBatch=(items)=>{
    const label = batchMode==='remedial' ? 'Remedial sent' : 'Defense booked'
    setSentTo(m=> ({...m, ...Object.fromEntries(items.map(i=>[i.id,label]))}))
    toast(batchMode==='remedial'
      ? `Pushed ${items.length} remedial quest${items.length===1?'':'s'} to Thought Canvas`
      : `Notified ${items.length} student${items.length===1?'':'s'} — question sheet ready`)
    setBatchMode(null)
    setPicked([])
  }

  return (
    <div className="app-shell">
      <CohortTopBar menuOpen={menuOpen} onToggleMenu={()=>setMenuOpen(v=>!v)} onToast={toast} />

      <div className="body-row">
        <CohortSidebar open={menuOpen} onToast={toast} onClose={()=>setMenuOpen(false)} />

        <main className="main">
          <div className="page-head">
            <div>
              <h1>Cohort Dashboard</h1>
              <p>Understand how your students think — not just what they answer.</p>
            </div>
            <div className="head-actions">
              <button className="btn" onClick={()=>toast('Export Report — Generating PDF...')}><IconDownload size={14}/> Export Report</button>
              <button className="btn" style={{padding:'8px 10px'}} onClick={()=>toast('More options')}><IconMoreVertical size={16}/></button>
            </div>
          </div>

          <div className="grid-top">
            <div className="card card-pad" style={{display:'flex', gap:12, alignItems:'center'}}>
              <div style={{flex:1}}>
                <div className="stat-title">Class Average Depth <span style={{color:'var(--muted)', display:'inline-flex'}}><IconInfo size={13}/></span></div>
                <div className="big-num">74 <small>/ 100</small></div>
                <div className="big-sub">Average Cognitive Depth</div>
                <div className="big-sub" style={{marginTop:8,display:'flex',gap:4,alignItems:'center'}}><b style={{display:'inline-flex',alignItems:'center',gap:2}}><IconArrowUp size={10}/> 8%</b> <span>from previous assignment</span></div>
              </div>
              <div className="circle-wrap">
                <div style={{
                  width:'100%',height:'100%',borderRadius:'999px',
                  background:`conic-gradient(var(--green) 0deg ${270}deg, #EDEEF2 ${270}deg 360deg)`,
                  WebkitMask:'radial-gradient(circle 38px at 50% 50%, transparent 38px, black 39px)',
                  mask:'radial-gradient(circle 38px at 50% 50%, transparent 38px, black 39px)',
                  display:'grid', placeItems:'center'
                }} />
                <div className="circle-inner" style={{inset:14}}>
                  <div className="mini-icon" style={{width:48,height:48, borderRadius:999, background:'#F9FAFB', border:'1px solid #EEF0F3', display:'grid', placeItems:'center', color:'var(--muted)'}}><IconBrain size={24}/></div>
                </div>
              </div>
            </div>

            <div className="card card-pad">
              <div className="stat-title">Cohort Insight <span style={{color:'var(--muted)', display:'inline-flex'}}><IconInfo size={13}/></span></div>
              <div className="cohort-insight-grid" style={{marginTop:8}}>
                <div className="insight-text">
                  <h3>68% <span style={{fontWeight:500,fontSize:13, color:'var(--text)'}}>of students are</span><br/>struggling with <span>Concurrency</span></h3>
                  <p>Most common reasoning friction</p>
                </div>
                <div className="bars">
                  <div className="bar-col">
                    <div className="bar-pct" style={{color:'#FF6B11'}}>68%</div>
                    <div className="bar" style={{height:58, background:'var(--orange-500)'}} />
                    <div className="bar-label">Concurrency</div>
                  </div>
                  <div className="bar-col">
                    <div className="bar-pct">18%</div>
                    <div className="bar" style={{height:26, background:'#FFC278'}} />
                    <div className="bar-label">Synchronization</div>
                  </div>
                  <div className="bar-col">
                    <div className="bar-pct">8%</div>
                    <div className="bar" style={{height:14, background:'#4A90E2'}} />
                    <div className="bar-label">Deadlock</div>
                  </div>
                  <div className="bar-col">
                    <div className="bar-pct">6%</div>
                    <div className="bar" style={{height:10, background:'#7ED3B2'}} />
                    <div className="bar-label">Complexity</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="card card-pad">
              <div className="stat-title">Submission Progress <span style={{color:'var(--muted)', display:'inline-flex'}}><IconInfo size={13}/></span></div>
              <div style={{display:'flex', gap:12, alignItems:'center', marginTop:8}}>
                <div style={{flex:1}}>
                  <div className="big-num">142 <small>/ 150</small> <small style={{fontSize:11}}>Submitted</small></div>
                  <div className="progress-line"><div className="progress-fill" style={{width:'94.7%'}} /></div>
                  <div className="progress-meta">
                    <span style={{display:'flex', alignItems:'center', gap:4}}><span style={{display:'inline-grid', placeItems:'center'}}><IconClock size={12}/></span> Updated just now</span>
                    <b>94.7%</b>
                  </div>
                </div>
                <div className="donut" style={{
                  background:`conic-gradient(var(--orange-500) 0deg ${341}deg, var(--green) ${341}deg 360deg)`,
                }}>
                  <div className="donut-inner"><strong>142</strong><span>Submitted</span></div>
                </div>
              </div>
            </div>
          </div>

          <div className="card distribution-card">
            <div className="distribution-left">
              <h4 style={{display:'flex', alignItems:'center', gap:6}}>Cohort Distribution <span style={{display:'inline-flex', color:'var(--muted)'}}><IconInfo size={12}/></span></h4>
              <p>142 / 150 Students</p>
            </div>
            <div className="distribution-bar">
              <div style={{flex:'16.9%', background:'var(--green)'}}>24 (16.9%)</div>
              <div style={{flex:'64.1%', background:'linear-gradient(90deg,#FF8A1A,#FF6B11)'}}>91 (64.1%)</div>
              <div style={{flex:'19.0%', background:'#E53E3E'}}>27 (19.0%)</div>
            </div>
            <div className="legend">
              <div className="legend-item"><span className="dot" style={{background:'var(--green)'}}/> Green Pass <span style={{marginLeft:'auto', color:'var(--muted)', fontWeight:500}}>24 students</span></div>
              <div className="legend-item"><span className="dot" style={{background:'var(--orange-500)'}}/> Growth <span style={{marginLeft:'auto', color:'var(--muted)', fontWeight:500}}>91 students</span></div>
              <div className="legend-item"><span className="dot" style={{background:'#E53E3E'}}/> Flagged <span style={{marginLeft:'auto', color:'var(--muted)', fontWeight:500}}>27 students</span></div>
            </div>
            <div className="donut" style={{
              width:72,height:72,
              background:`conic-gradient(var(--green) 0 ${61}deg, var(--orange-500) ${61}deg ${292}deg, #E53E3E ${292}deg 360deg)`,
            }}>
              <div className="donut-inner" style={{inset:7}}><strong style={{fontSize:14}}>142</strong><span>Submitted</span></div>
            </div>
          </div>

          <div className="triage-head">
            <h2>Automated Triage</h2>
            <span style={{color:'#FF8A1A', display:'inline-flex'}}><IconSparkles size={16}/></span>
            <p>AI analyzes reasoning quality, effort, and learning progress.</p>
          </div>

          <div className="triage-grid">
            <div className="triage-col triage-col--green">
              <div className="triage-col__head">
                <div className="triage-col__title">
                  <span style={{width:26,height:26,borderRadius:999,background:'#fff',border:'1px solid #CDEEDF',display:'grid',placeItems:'center',color:'var(--green)'}}><IconCheckCircle size={14}/></span>
                  <div>Green Pass<small>Ready to approve</small></div>
                </div>
                <span className="triage-count">24 <span style={{fontWeight:500,color:'var(--muted)',fontSize:11}}>Students</span></span>
              </div>
              <button className="badge-approve" style={{alignSelf:'flex-end'}} onClick={()=>toast('Approved 24 students')}><IconCheck size={12}/> Batch Approve All</button>
              {studentsGreen.map(s=>(
                <div key={s.id} className="student-card" onClick={()=>openThought(s)} role="button" tabIndex={0} onKeyDown={(e)=>{ if(e.key==='Enter') openThought(s)}}>
                  <div className="student-row">
                    <img className="avatar" src={avatarFor(s.name)} alt="" />
                    <div style={{minWidth:0, flex:1}}>
                      <div className="student-name">{s.name}</div>
                      <div className="student-id">{s.id}</div>
                    </div>
                    <div className="scores">
                      <div className="score"><label>Effort Score</label><strong>{s.effort}</strong><div className="score-bar"><i style={{width:`${s.effort}%`, background:'var(--green)'}}/></div></div>
                      <div className="score"><label>Depth</label><strong>{s.depth}</strong><div className="score-bar"><i style={{width:`${s.depth}%`, background:'var(--green)'}}/></div></div>
                    </div>
                    <span className="tag tag--green">{s.tag}</span>
                  </div>
                  <button className="inspect-btn" onClick={(e)=>{ e.stopPropagation(); openThought(s)}}>Inspect Thought Process <span style={{display:'inline-flex'}}><IconArrowRight size={12}/></span></button>
                </div>
              ))}
              <button className="view-all" onClick={()=>toast('View all 24 students')}>View all 24 students <span style={{display:'inline-flex'}}><IconChevronDown size={12}/></span></button>
            </div>

            <div className="triage-col triage-col--orange">
              <div className="triage-col__head">
                <div className="triage-col__title">
                  <span style={{width:26,height:26,borderRadius:999,background:'#fff',border:'1px solid #FFE1C2',display:'grid',placeItems:'center',color:'var(--orange-500)'}}><IconTrendingUp size={14}/></span>
                  <div style={{color:'#C65D00'}}>Growth<small>Strong learning progress</small></div>
                </div>
                <span className="triage-count">91 <span style={{fontWeight:500,color:'var(--muted)',fontSize:11}}>Students</span></span>
              </div>
              <button className="badge-approve badge-approve--orange" style={{alignSelf:'flex-end'}} onClick={()=>toast('Approved suggested grades for 91 students')}><IconCheck size={12}/> Approve Suggested Grades</button>
              {studentsGrowth.map(s=>(
                <div key={s.id} className="student-card" onClick={()=>openThought(s)} role="button" tabIndex={0} onKeyDown={(e)=>{ if(e.key==='Enter') openThought(s)}}>
                  <div className="student-row">
                    <img className="avatar" src={avatarFor(s.name)} alt="" />
                    <div style={{minWidth:0, flex:1}}>
                      <div className="student-name">{s.name}</div>
                      <div className="student-id">{s.id}</div>
                    </div>
                    <div className="scores">
                      <div className="score"><label>Effort Score</label><strong>{s.effort}</strong><div className="score-bar"><i style={{width:`${s.effort}%`, background:'linear-gradient(90deg,#FF8A1A,#FF6B11)'}}/></div></div>
                      <div className="score"><label>Depth</label><strong>{s.depth}</strong><div className="score-bar"><i style={{width:`${s.depth}%`, background:'linear-gradient(90deg,#FF8A1A,#FF6B11)'}}/></div></div>
                    </div>
                    <div style={{display:'flex', flexDirection:'column', alignItems:'flex-end', gap:4}}>
                      <span style={{fontSize:9, color:'var(--muted)', fontWeight:600}}>{s.extra}</span>
                      <span className="tag tag--orange"><span style={{display:'inline-flex', color:'#B85C00'}}><IconStar size={10}/></span> {s.tag}</span>
                    </div>
                  </div>
                  <button className="inspect-btn" onClick={(e)=>{ e.stopPropagation(); openThought(s)}}>Inspect Thought Process <span style={{display:'inline-flex'}}><IconArrowRight size={12}/></span></button>
                </div>
              ))}
              <button className="view-all" onClick={()=>toast('View all 91 students')}>View all 91 students <span style={{display:'inline-flex'}}><IconChevronDown size={12}/></span></button>
            </div>

            <div className="triage-col triage-col--red">
              <div className="triage-col__head">
                <div className="triage-col__title">
                  <span style={{width:26,height:26,borderRadius:999,background:'#FFE0E0',border:'1px solid #FFC2C2',display:'grid',placeItems:'center',color:'#E53E3E'}}><IconAlertTriangle size={14}/></span>
                  <div style={{color:'#C53030'}}>Flagged<small>Needs instructor review</small></div>
                </div>
                <span className="triage-count">27 <span style={{fontWeight:500,color:'var(--muted)',fontSize:11}}>Students</span></span>
              </div>

              <div className="batch-bar">
                <label className="batch-all">
                  <input type="checkbox" checked={allPicked} onChange={toggleAll}
                    aria-label="Select all flagged students" />
                  {picked.length ? `${picked.length} selected` : 'Select all'}
                </label>
                <div className="batch-btns">
                  <button className="batch-btn" disabled={!picked.length} onClick={()=>setBatchMode('remedial')}>
                    <IconClipboardList size={12}/> Batch Assign Remedial Quest
                  </button>
                  <button className="batch-btn" disabled={!picked.length} onClick={()=>setBatchMode('defense')}>
                    <IconChat size={12}/> Request Oral Defense Slot
                  </button>
                </div>
              </div>

              {studentsFlagged.map(s=>(
                <div key={s.id} className="student-card" onClick={()=>openThought(s)} role="button" tabIndex={0} onKeyDown={(e)=>{ if(e.key==='Enter') openThought(s)}}>
                  <div className="student-row">
                    <input type="checkbox" className="pick-box" checked={picked.includes(s.id)}
                      aria-label={`Select ${s.name}`}
                      onClick={(e)=>e.stopPropagation()}
                      onChange={()=>togglePick(s.id)} />
                    <img className="avatar" src={avatarFor(s.name)} alt="" />
                    <div style={{minWidth:0, flex:1}}>
                      <div className="student-name">{s.name}</div>
                      <div className="student-id">{s.id}</div>
                    </div>
                    <div className="scores">
                      <div className="score"><label>Effort Score</label><strong style={{color:'#C53030'}}>{s.effort}</strong><div className="score-bar"><i style={{width:`${s.effort}%`, background:'#E53E3E'}}/></div></div>
                      <div className="score"><label>Depth</label><strong style={{color:'#C53030'}}>{s.depth}</strong><div className="score-bar"><i style={{width:`${s.depth}%`, background:'#E53E3E'}}/></div></div>
                    </div>
                    <span className="tag tag--red" style={{maxWidth:110, whiteSpace:'pre-line', textAlign:'center', lineHeight:1.2, fontSize:9, display:'inline-flex', alignItems:'center', gap:4}}><IconAlertTriangle size={10}/> {s.flag}</span>
                  </div>
                  {sentTo[s.id] && <div className="sent-row"><span className="sent-badge"><IconCheck size={9}/> {sentTo[s.id]}</span></div>}
                  <button className="inspect-btn" onClick={(e)=>{ e.stopPropagation(); openThought(s)}}>Inspect Thought Process <span style={{display:'inline-flex'}}><IconArrowRight size={12}/></span></button>
                </div>
              ))}
              <button className="view-all" onClick={()=>toast('View all 27 students')}>View all 27 students <span style={{display:'inline-flex'}}><IconChevronDown size={12}/></span></button>
            </div>
          </div>

          <div className="footer-bar">
            <div className="footer-brand">
              <div className="footer-brand__icon" style={{color:'var(--orange-500)', display:'grid'}}><IconGraduationCap size={30}/></div>
              <p><b>PoT evaluates the <span style={{color:'var(--orange-600)'}}>PROCESS</span> of thinking.</b><br/>Depth over answers. Growth over perfection.</p>
            </div>
            <div className="stats-row">
              <div className="stat-mini"><i><IconClock size={14}/></i><div><label>Avg. Iterations</label><strong>2.4 <span style={{display:'inline-flex',alignItems:'center',gap:2}}><IconArrowUp size={10}/> 12%</span></strong></div></div>
              <div className="stat-mini"><i><IconMessageCircle size={14}/></i><div><label>Questions Asked</label><strong>1,248 <span style={{display:'inline-flex',alignItems:'center',gap:2}}><IconArrowUp size={10}/> 15%</span></strong></div></div>
              <div className="stat-mini"><i><IconFlag size={14}/></i><div><label>Friction Points</label><strong>327 <span style={{display:'inline-flex',alignItems:'center',gap:2}}><IconArrowUp size={10}/> 9%</span></strong></div></div>
              <div className="stat-mini"><i><IconCheckCircle size={14}/></i><div><label>Resolution Rate</label><strong>72% <span style={{display:'inline-flex',alignItems:'center',gap:2}}><IconArrowUp size={10}/> 10%</span></strong></div></div>
            </div>
            <a className="link-orange" href="#" onClick={(e)=>{e.preventDefault(); navigate('/analytics')}}>View Full Analytics <span style={{display:'inline-flex'}}><IconChevronRight size={14}/></span></a>
          </div>
        </main>
      </div>

      {showToast && (
        <div style={{
          position:'fixed', bottom:18, left:'50%', transform:'translateX(-50%)',
          background:'var(--text)', color:'#fff', padding:'10px 16px', borderRadius:999,
          fontSize:13, fontWeight:600, boxShadow:'0 8px 24px rgba(0,0,0,.2)', zIndex:50
        }}>{showToast}</div>
      )}

      <BatchActionModal
        mode={batchMode}
        students={pickedStudents}
        onClose={()=>setBatchMode(null)}
        onConfirm={runBatch}
      />

      <ThoughtProcessModal open={modalOpen} onClose={()=>setModalOpen(false)} student={selectedStudent} />
    </div>
  )
}
