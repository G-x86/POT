import React, { useState, useMemo } from 'react'
import {
  IconBot, IconBell, IconLayoutGrid, IconFileText, IconBarChart2,
  IconClipboardList, IconMessageCircle, IconShieldCheck, IconSettings,
  IconInfo, IconChevronDown, IconMenu, IconX, IconDownload, IconCheck,
  IconSparkles, IconClock, IconTarget, IconAward, IconSliders, IconLayers2,
  IconPlus, IconMinus, IconTrash, IconCopy, IconEdit, IconGrip, IconSave,
  IconChevronRight, IconCheckCircle, IconAlertTriangle
} from '../components/Icons.jsx'

const INITIAL = [
  {
    id: 1,
    title: 'Concurrency Correctness',
    icon: 'target',
    weight: 30,
    intent: 'ประเมินการเข้าใจ race condition และการป้องกันด้วย synchronization',
    levels: [
      { score: 5, label: 'Exemplary', desc: 'Thread-safe สมบูรณ์ อธิบาย interleaving และสาธิตการแก้ race ได้ชัดเจน' },
      { score: 4, label: 'Proficient', desc: 'ป้องกัน race ได้ แต่คำอธิบายเหตุผลยังไม่ลึกพอ' },
      { score: 3, label: 'Developing', desc: 'มีแนวคิด lock/mutex แต่ยังมีช่องโหว่หรือครอบคลุมไม่ครบ' },
      { score: 2, label: 'Beginning', desc: 'เข้าใจ race ผิวเผิน ไม่มีการแก้ไขอย่างเป็นรูปธรรม' },
      { score: 1, label: 'Incomplete', desc: 'ไม่แสดงความเข้าใจ concurrency เลย' },
    ],
  },
  {
    id: 2,
    title: 'Synchronization Reasoning',
    icon: 'layers',
    weight: 25,
    intent: 'ดูวิธีคิดเรื่องการจัดลำดับและการสื่อสารระหว่าง threads',
    levels: [
      { score: 5, label: 'Exemplary', desc: 'เลือกเครื่องมือ sync ได้เหมาะ เจาะจง และอธิบาย trade-off' },
      { score: 4, label: 'Proficient', desc: 'ใช้ sync ถูกชนิด แต่ไม่อธิบายขอบเขต lock ชัดเจน' },
      { score: 3, label: 'Developing', desc: 'เริ่มใช้ sync แต่สับสนระหว่าง lock/semaphore/monitor' },
      { score: 2, label: 'Beginning', desc: 'อ้างถึง sync ลอยๆ ไม่มีโค้ดหรือเหตุผลรองรับ' },
      { score: 1, label: 'Incomplete', desc: 'ไม่พูดถึงการประสานงานระหว่าง threads' },
    ],
  },
  {
    id: 3,
    title: 'Deadlock Avoidance',
    icon: 'shield',
    weight: 20,
    intent: 'ตรวจสอบการมองเห็นความเสี่ยงวงจรล็อกและการออกแบบป้องกัน',
    levels: [
      { score: 5, label: 'Exemplary', desc: 'วิเคราะห์ circular wait ครบ เสนอ ordering / timeout อย่างรัดกุม' },
      { score: 4, label: 'Proficient', desc: 'รู้ว่า deadlock เกิดอย่างไร แต่ทางแก้ยังทั่วไป' },
      { score: 3, label: 'Developing', desc: 'พูดถึง deadlock แต่ไม่โยงกับโค้ดจริง' },
      { score: 2, label: 'Beginning', desc: 'สับสน deadlock กับ race หรือ starvation' },
      { score: 1, label: 'Incomplete', desc: 'ไม่ตระหนักถึง deadlock เลย' },
    ],
  },
  {
    id: 4,
    title: 'Complexity & Performance',
    icon: 'chart',
    weight: 15,
    intent: 'วัดการชั่งน้ำหนักระหว่างความถูกต้องกับต้นทุนการล็อก',
    levels: [
      { score: 5, label: 'Exemplary', desc: 'ประเมิน time/space ชัด พร้อมอภิปราย fine-grained vs coarse' },
      { score: 4, label: 'Proficient', desc: 'พูดถึง complexity แต่ขาดการเปรียบเทียบ concrete' },
      { score: 3, label: 'Developing', desc: 'บอกเพียงว่าโค้ดช้า/เร็ว โดยไม่มีการวิเคราะห์' },
      { score: 2, label: 'Beginning', desc: 'เข้าใจ complexity คลาดเคลื่อน' },
      { score: 1, label: 'Incomplete', desc: 'ไม่ประเมินประสิทธิภาพเลย' },
    ],
  },
  {
    id: 5,
    title: 'Evidence & Revision',
    icon: 'edit',
    weight: 10,
    intent: 'ให้ความสำคัญกับหลักฐานการคิดและการปรับแก้เมื่อเจอ friction',
    levels: [
      { score: 5, label: 'Exemplary', desc: 'มีร่องรอยการแก้ความเข้าใจหลังเจอ friction อย่างเป็นระบบ' },
      { score: 4, label: 'Proficient', desc: 'มีการ revise แต่ไม่อธิบายว่าทำไมจึงเปลี่ยน' },
      { score: 3, label: 'Developing', desc: 'แก้โค้ดโดยไม่มีการสะท้อนความคิด' },
      { score: 2, label: 'Beginning', desc: 'ยึดแนวคิดเดิมแม้มีหลักฐานขัดแย้ง' },
      { score: 1, label: 'Incomplete', desc: 'ไม่มีหลักฐานกระบวนการคิดเลย' },
    ],
  },
]

function avatarFor(name){ return `https://i.pravatar.cc/100?img=${(name.charCodeAt(0)%70)+1}` }

export default function Rubric(){
  const [criteria, setCriteria] = useState(INITIAL)
  const [expanded, setExpanded] = useState({1:true, 2:true, 3:false, 4:false, 5:false})
  const [menuOpen, setMenuOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editTitle, setEditTitle] = useState('')

  const total = useMemo(()=> criteria.reduce((s,c)=>s+c.weight,0), [criteria])
  const isBalanced = total===100

  const showToast=(m)=>{ setToast(m); setTimeout(()=>setToast(''),2200)}

  const toggle=(id)=> setExpanded(e=>({...e,[id]:!e[id]}))

  const updateWeight=(id, w)=>{
    const v = Math.max(5, Math.min(50, Number(w)||0))
    setCriteria(cs=> cs.map(c=> c.id===id? {...c, weight:v}:c))
  }
  const startEdit=(c)=>{ setEditingId(c.id); setEditTitle(c.title)}
  const saveEdit=()=>{
    if(!editTitle.trim()) return
    setCriteria(cs=> cs.map(c=> c.id===editingId? {...c, title: editTitle.trim()}:c))
    setEditingId(null)
  }
  const dup=(id)=>{
    const src = criteria.find(c=>c.id===id)
    if(!src) return
    const copy = {...src, id: Date.now(), title: src.title + ' (copy)', weight: Math.min(15, src.weight)}
    setCriteria(cs=> [...cs, copy])
    showToast('Duplicated criterion')
  }
  const del=(id)=>{
    if(criteria.length<=1) return showToast('Need at least 1 criterion')
    setCriteria(cs=> cs.filter(c=>c.id!==id))
    showToast('Criterion removed')
  }
  const add=()=>{
    const n = { id: Date.now(), title:'New Criterion', icon:'target', weight:10, intent:'Describe what this criterion measures...', levels: INITIAL[0].levels.map(l=>({...l}))}
    setCriteria(cs=> [...cs, n])
    setExpanded(e=>({...e,[n.id]:true}))
    showToast('Added criterion')
  }

  const weightColors = ['#0E9F6B','#FF6B11','#2563EB','#9333EA','#E11D48','#0891B2']

  return (
    <div className="app-shell">
      {/* topbar — reuse dashboard style */}
      <header className="topbar">
        <div className="topbar__left">
          <button className="hamburger" aria-label="menu" onClick={()=>setMenuOpen(v=>!v)}>
            {menuOpen ? <IconX size={16}/> : <IconMenu size={16}/>}
          </button>
          <div className="brand">
            <div className="brand__icon"><IconBot size={20}/></div>
            <div>
              <div className="brand__name">PoT</div>
              <div className="brand__sub">Process of Thinking</div>
            </div>
          </div>
        </div>
        <div className="topbar__center">
          <div className="select-pill">
            <div className="select-pill__label">Course</div>
            <div className="select-pill__value"><span>CS211: Algorithm Design</span><span className="chev"><IconChevronDown size={14}/></span></div>
          </div>
          <div className="select-pill">
            <div className="select-pill__label">Assignment</div>
            <div className="select-pill__value"><span>Homework 03 — Concurrent Algorithms</span><span className="chev"><IconChevronDown size={14}/></span></div>
          </div>
          <div className="status-pill">
            <div className="status-pill__label">Rubric Status</div>
            <div className="status-pill__value"><b style={{color: isBalanced ? '#0E9F6B' : '#E53E3E'}}>{isBalanced ? 'Balanced' : `${total}%`}</b> <span style={{color:'var(--text)'}}>· {criteria.length} criteria · {isBalanced ? 'Ready to publish' : 'Weights must total 100%'}</span></div>
          </div>
        </div>
        <div className="topbar__right">
          <button className="icon-btn" onClick={()=>showToast('Notifications — Coming soon')} aria-label="notifications">
            <span style={{color:'var(--text)'}}><IconBell size={17}/></span>
            <span className="badge">8</span>
          </button>
          <div className="profile">
            <img src={avatarFor('Dr. Nattapong K.')} alt="Dr" />
            <div style={{display:'flex', flexDirection:'column'}}>
              <span className="profile__name">Dr. Nattapong K.</span>
              <span className="profile__role">Instructor</span>
            </div>
            <span className="chev" style={{marginLeft:2, display:'grid'}}><IconChevronDown size={12}/></span>
          </div>
        </div>
      </header>

      <div className="mobile-top-selects">
        <div className="select-pill"><div className="select-pill__label">Course</div><div className="select-pill__value"><span>CS211: Algorithm Design</span><span className="chev"><IconChevronDown size={14}/></span></div></div>
        <div className="select-pill"><div className="select-pill__label">Assignment</div><div className="select-pill__value"><span>Homework 03 — Concurrent Algorithms</span><span className="chev"><IconChevronDown size={14}/></span></div></div>
        <div className="status-pill"><div className="status-pill__label">Rubric Status</div><div className="status-pill__value"><b style={{color: isBalanced ? '#0E9F6B' : '#E53E3E'}}>{isBalanced ? 'Balanced 100%' : `${total}%`}</b> · {criteria.length} criteria</div></div>
      </div>

      <div className="body-row">
        <aside className={`sidebar ${menuOpen?'open':''}`}>
          <button className="nav-item" onClick={()=>showToast('Cohort — go to /dashboard')}><span className="nav-item__icon"><IconLayoutGrid size={16}/></span>Cohort</button>
          <button className="nav-item" onClick={()=>showToast('Submissions — Coming soon')}><span className="nav-item__icon"><IconFileText size={16}/></span>Submissions</button>
          <button className="nav-item" onClick={()=>showToast('Analytics — Coming soon')}><span className="nav-item__icon"><IconBarChart2 size={16}/></span>Analytics</button>
          <button className="nav-item active"><span className="nav-item__icon"><IconClipboardList size={16}/></span>Rubric</button>
          <button className="nav-item" onClick={()=>showToast('Questions — Coming soon')}><span className="nav-item__icon"><IconMessageCircle size={16}/></span>Questions</button>
          <button className="nav-item" onClick={()=>showToast('Integrity — Coming soon')}><span className="nav-item__icon"><IconShieldCheck size={16}/></span>Integrity</button>
          <button className="nav-item" onClick={()=>showToast('Settings — Coming soon')}><span className="nav-item__icon"><IconSettings size={16}/></span>Settings</button>
          <div className="ai-box">
            <div style={{width:52,height:52,borderRadius:12,background:'#FFF6EE',border:'1px solid #FFE1C2',display:'grid',placeItems:'center', color:'#FF6B11'}}><IconSparkles size={20}/></div>
            <div className="ai-label">AI Assistant<br/>Socratic v2.1</div>
            <div className="online"><i/> Online</div>
          </div>
        </aside>
        {menuOpen && <div className="drawer" onClick={()=>setMenuOpen(false)} />}

        <main className="main">
          <div className="page-head" style={{alignItems:'center'}}>
            <div>
              <h1 style={{display:'flex', gap:8, alignItems:'center'}}>Rubric Builder <span style={{fontSize:11, fontWeight:800, background:'#FFF6EE', border:'1px solid #FFD9BE', color:'#B85C00', padding:'3px 8px', borderRadius:999, display:'inline-flex', alignItems:'center', gap:4}}><IconAward size={12}/> CS211 · HW03</span></h1>
              <p>Define how thinking is measured — depth over answers, revision over perfection.</p>
            </div>
            <div className="head-actions">
              <button className="btn" onClick={()=>showToast('Export rubric PDF')}><IconDownload size={14}/> Export</button>
              <button className="btn" onClick={()=>showToast('Preview as student')} style={{background:'#FFF6EE', borderColor:'#FFD9BE', color:'#9A5A12'}}><IconFileText size={14}/> Preview</button>
              <button className="btn" onClick={()=>showToast(isBalanced ? 'Rubric published' : 'Balance weights to 100% first')} style={{background: isBalanced ? '#0E9F6B' : '#CBD5E1', color:'#fff', borderColor: isBalanced ? '#0E9F6B' : '#CBD5E1'}}><IconCheck size={14}/> Publish</button>
            </div>
          </div>

          {/* summary stats */}
          <div className="rbc-stats">
            <div className="card rbc-stat">
              <div className="rbc-stat__head">Total Weight <span style={{display:'inline-flex'}}><IconInfo size={12}/></span></div>
              <div className="rbc-stat__main">
                <div className={`rbc-weight ${isBalanced ? 'is-ok' : 'is-warn'}`}>{total}<small>%</small></div>
                <div className="rbc-donut" style={{'--p': Math.min(100,total)}}>
                  <div className="rbc-donut__inner"><b>{total}%</b><span>balanced</span></div>
                </div>
              </div>
              <div className="rbc-progress"><div className="rbc-progress__fill" style={{width:`${Math.min(100,total)}%`, background: isBalanced ? '#0E9F6B' : '#E53E3E'}}/></div>
              <div className="rbc-stat__foot">{isBalanced ? 'Weights sum to 100% — ready to publish' : `${100-total >0 ? `Need ${100-total}% more` : `Over by ${total-100}%`} to reach 100%`}</div>
            </div>

            <div className="card rbc-stat">
              <div className="rbc-stat__head">Criteria <span style={{display:'inline-flex'}}><IconClipboardList size={12}/></span></div>
              <div className="rbc-stat__big">{criteria.length}<small> topics</small></div>
              <div className="rbc-chip-row">
                {criteria.map((c,i)=>(
                  <span key={c.id} className="rbc-chip" style={{'--c': weightColors[i%weightColors.length]}}>
                    <span className="rbc-chip__dot" style={{background: weightColors[i%weightColors.length]}}/>
                    {c.title.split(' ')[0]} {c.weight}%
                  </span>
                ))}
              </div>
              <div className="rbc-stat__foot">Avg depth target 74 · Last saved just now</div>
            </div>

            <div className="card rbc-stat rbc-stat--levels">
              <div className="rbc-stat__head">Levels System <span style={{display:'inline-flex'}}><IconSliders size={12}/></span></div>
              <div className="rbc-levels-legend">
                <span className="rbc-lvl lvl-5">5 Exemplary</span>
                <span className="rbc-lvl lvl-4">4 Proficient</span>
                <span className="rbc-lvl lvl-3">3 Developing</span>
                <span className="rbc-lvl lvl-2">2 Beginning</span>
                <span className="rbc-lvl lvl-1">1 Incomplete</span>
              </div>
              <div className="rbc-stat__foot">Each criterion uses 5-point scale · 1 = incomplete thought</div>
              <button className="rbc-link" onClick={()=>showToast('Manage levels — coming soon')}>Customize levels <IconChevronRight size={12}/></button>
            </div>
          </div>

          {/* main grid */}
          <div className="rbc-grid">
            <div className="rbc-list">
              <div className="rbc-list__head">
                <h3>Criteria <span>{criteria.length}</span></h3>
                <div style={{display:'flex', gap:8, alignItems:'center'}}>
                  <span style={{fontSize:11, color:'var(--muted)', fontWeight:600, display:'inline-flex', gap:4, alignItems:'center'}}><IconClock size={12}/> Auto-save on</span>
                  <button className="rbc-add" onClick={add}><IconPlus size={12}/> Add Criterion</button>
                </div>
              </div>

              {criteria.map((c, idx)=>(
                <div key={c.id} className={`card rbc-card ${expanded[c.id] ? 'is-open' : ''}`} style={{'--d': `${idx*70}ms`}}>
                  <div className="rbc-card__head">
                    <span className="rbc-grip" aria-hidden><IconGrip size={12}/></span>
                    <span className="rbc-num">{idx+1}</span>
                    <span className="rbc-icon" style={{color: weightColors[idx%weightColors.length], background:`${weightColors[idx%weightColors.length]}14`, borderColor:`${weightColors[idx%weightColors.length]}30`}}>
                      {c.icon==='target' ? <IconTarget size={14}/> : c.icon==='layers' ? <IconLayers2 size={14}/> : c.icon==='shield' ? <IconShieldCheck size={14}/> : c.icon==='chart' ? <IconBarChart2 size={14}/> : <IconEdit size={14}/>}
                    </span>

                    <div className="rbc-title-wrap" style={{flex:1, minWidth:0}}>
                      {editingId===c.id ? (
                        <div style={{display:'flex', gap:6, alignItems:'center'}}>
                          <input className="rbc-input" value={editTitle} onChange={e=>setEditTitle(e.target.value)} autoFocus onKeyDown={e=> e.key==='Enter' && saveEdit()} />
                          <button className="rbc-icon-btn" onClick={saveEdit}><IconCheck size={12}/></button>
                          <button className="rbc-icon-btn" onClick={()=>setEditingId(null)}><IconX size={12}/></button>
                        </div>
                      ) : (
                        <>
                          <div className="rbc-title" onClick={()=>startEdit(c)} title="Click to edit">{c.title}</div>
                          <div className="rbc-intent">{c.intent}</div>
                        </>
                      )}
                    </div>

                    <span className="rbc-weight-badge" style={{background: isBalanced ? '#EAF7F0' : '#FFF7ED', color: isBalanced ? '#0E7A52' : '#B85C00', borderColor: isBalanced ? '#C6E9D9' : '#FFD9A8'}}>
                      <IconSliders size={10}/>{c.weight}%
                    </span>

                    <div className="rbc-actions">
                      <button className="rbc-icon-btn" onClick={()=>toggle(c.id)} aria-label="expand" style={{transform: expanded[c.id] ? 'rotate(180deg)' : 'rotate(0)'}}><IconChevronDown size={14}/></button>
                      <button className="rbc-icon-btn" onClick={()=>dup(c.id)} aria-label="duplicate"><IconCopy size={12}/></button>
                      <button className="rbc-icon-btn rbc-icon-btn--danger" onClick={()=>del(c.id)} aria-label="delete"><IconTrash size={12}/></button>
                    </div>
                  </div>

                  <div className="rbc-weight-row">
                    <div className="rbc-weight__label">Weight</div>
                    <input type="range" min={5} max={50} value={c.weight} onChange={e=>updateWeight(c.id, e.target.value)} className="rbc-range" style={{'--p': c.weight, '--c': weightColors[idx%weightColors.length]}} />
                    <span className="rbc-weight__val">{c.weight}%</span>
                  </div>

                  {expanded[c.id] && (
                    <div className="rbc-levels">
                      <div className="rbc-levels__head">
                        <span>Scoring levels</span>
                        <span style={{fontSize:10, color:'var(--muted)', fontWeight:600}}>Click level to edit description</span>
                      </div>
                      <div className="rbc-levels__grid">
                        {c.levels.map(l=>(
                          <button key={l.score} className={`rbc-lvl-card lvl-${l.score}`} onClick={()=>showToast(`Edit level ${l.score} — ${l.label}`)}>
                            <span className="rbc-lvl-card__score">{l.score}</span>
                            <span className="rbc-lvl-card__label">{l.label}</span>
                            <span className="rbc-lvl-card__desc">{l.desc}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}

              <button className="rbc-add rbc-add--dashed" onClick={add}><IconPlus size={14}/> Add another criterion</button>
            </div>

            {/* right summary */}
            <div className="rbc-side">
              <div className="card rbc-side__card">
                <div className="rbc-side__head">Weight Distribution <IconInfo size={11}/></div>
                <div className="rbc-side__donut-wrap">
                  <div className="rbc-side__donut" style={{background: `conic-gradient(${criteria.map((c,i)=> `${weightColors[i%weightColors.length]} ${criteria.slice(0,i).reduce((s,x)=>s+x.weight,0)}% ${criteria.slice(0,i+1).reduce((s,x)=>s+x.weight,0)}%`).join(', ')})`}}>
                    <div className="rbc-side__donut-inner">
                      <b>{total}%</b><span>total</span>
                      <small style={{color: isBalanced ? '#0E9F6B' : '#E53E3E', fontWeight:800, marginTop:2}}>{isBalanced ? 'Balanced' : 'Unbalanced'}</small>
                    </div>
                  </div>
                  <div className="rbc-legend">
                    {criteria.map((c,i)=>(
                      <div key={c.id} className="rbc-legend__row">
                        <span className="rbc-legend__dot" style={{background: weightColors[i%weightColors.length]}}/>
                        <span className="rbc-legend__name">{c.title}</span>
                        <span className="rbc-legend__val">{c.weight}%</span>
                      </div>
                    ))}
                  </div>
                </div>
                {!isBalanced && (
                  <div className="rbc-warn"><IconAlertTriangle size={12}/> Weights must total 100% to publish</div>
                )}
              </div>

              <div className="card rbc-side__card">
                <div className="rbc-side__head">How it scores <IconSparkles size={12}/></div>
                <div className="rbc-score-demo">
                  <div className="rbc-score-demo__row">
                    <span>Example student</span><b>Tanawat P. · 92/100</b>
                  </div>
                  <div className="rbc-score-bars">
                    {criteria.map((c,i)=>(
                      <div key={c.id} className="rbc-score-bar">
                        <div className="rbc-score-bar__head"><span>{c.title}</span><b>{Math.round(3.5 + (i%2?0.6:-0.4))} / 5</b></div>
                        <div className="rbc-score-bar__track"><div className="rbc-score-bar__fill" style={{width: `${60+ (i*7)%30}%`, background: weightColors[i%weightColors.length]}}/></div>
                      </div>
                    ))}
                  </div>
                  <div className="rbc-score-total">
                    <span>Weighted total</span><b>86<span> / 100</span></b>
                  </div>
                  <div className="rbc-score-foot">Calculated as Σ (level/5 × weight) · Depth modifier</div>
                </div>
              </div>

              <div className="card rbc-side__card rbc-side__tips">
                <div className="rbc-side__head">Tips for depth <IconAward size={12}/></div>
                <ul className="rbc-tips">
                  <li><span className="rbc-tips__dot" style={{background:'#FF6B11'}}/> Use “Friction” criteria to reward revision after struggle</li>
                  <li><span className="rbc-tips__dot" style={{background:'#0E9F6B'}}/> Keep 4–6 criteria — fewer, high-signal topics assess thinking better</li>
                  <li><span className="rbc-tips__dot" style={{background:'#2563EB'}}/> Levels should describe thinking, not just code output</li>
                </ul>
                <button className="rbc-btn rbc-btn--ghost" onClick={()=>showToast('Open rubric guide')}><IconFileText size={12}/> View rubric guide</button>
              </div>

              <div className="rbc-side__actions">
                <button className="rbc-btn rbc-btn--ghost" onClick={()=>showToast('Draft saved')}><IconSave size={14}/> Save Draft</button>
                <button className="rbc-btn rbc-btn--primary" onClick={()=>showToast(isBalanced ? 'Rubric published to assignment' : 'Balance weights first')}><IconCheck size={14}/> {isBalanced ? 'Publish Rubric' : 'Fix Weights to Publish'}</button>
              </div>
            </div>
          </div>
        </main>
      </div>

      {toast && <div className="rbc-toast">{toast}</div>}
    </div>
  )
}
