import React, { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  IconHistory, IconSearch, IconCalendar, IconClock, IconChevronDown,
  IconDownload, IconCheckCircle, IconTrendingUp, IconBrain,
  IconSparkles, IconAward, IconChevronRight, IconX, IconInfo, IconLayers2,
  IconShieldCheck, IconFileText, IconCopy, IconGraduationCap,
  IconRefresh, IconFlag, IconEye, IconArrowRight, IconClipboardList,
  IconUploadCloud, IconEdit, IconSend, IconMessageCircle
} from '../components/Icons.jsx'
import CohortTopBar from '../components/CohortTopBar.jsx'
import CohortSidebar from '../components/CohortSidebar.jsx'

/* Instructor-side history: one entry per assignment CYCLE this cohort ran,
   not per student submission. Every number here is cohort-level — how the
   class moved, what the instructor did, and what still needs a decision. */

const TOPICS = ['All', 'Concurrency', 'Graph', 'Cache', 'Distributed', 'Complexity']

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
  collecting: { label:'Collecting', icon:IconUploadCloud,   color:'#2563EB', bg:'#EFF6FF', bd:'#BFDBFE' },
  draft:      { label:'Draft',      icon:IconEdit,          color:'#6B7280', bg:'#F3F4F6', bd:'#E5E7EB' },
}

const ENROLLED = 150

const cycles = [
  {
    id:'a4', code:'A4', title:'Distributed Consensus Sketch', topic:'Distributed',
    phase:'draft', dateLabel:'Opens 26 Sep 2025', ts:20250926,
    submitted:0, avgDepth:null, median:null, flagged:0, remedial:0, defense:0,
    rubricVer:'v2.1 draft', rounds:'0 / 3', aiTurns:0,
    owner:'Dr. Nattapong K.', updated:'แก้ไขล่าสุด 2 วันก่อน',
    summary:'ยังเป็นร่าง — โจทย์และ rubric v2.1 รอ TA รีวิวก่อนเผยแพร่ให้ทั้ง cohort',
    split:{ strong:0, growing:0, risk:0 },
    criteria:[
      { label:'Correctness', weight:40, avg:null },
      { label:'Efficiency', weight:30, avg:null },
      { label:'Concurrency Handling', weight:20, avg:null },
      { label:'Explanation Quality', weight:10, avg:null },
    ],
    log:[
      { t:'01 Sep', title:'Cycle created', desc:'สร้างจาก template A3 แล้วปรับ constraint เป็น distributed', tone:'blue' },
      { t:'03 Sep', title:'Rubric v2.1 drafted', desc:'เพิ่มน้ำหนัก Explanation Quality รอ TA ยืนยัน', tone:'orange' },
    ],
  },
  {
    id:'a2', code:'A2', title:'Concurrent Task Scheduler', topic:'Concurrency',
    phase:'collecting', dateLabel:'Due 12 Sep 2025', ts:20250912,
    submitted:96, avgDepth:64, median:66, flagged:4, remedial:0, defense:0,
    rubricVer:'v2.1', rounds:'2 / 3', aiTurns:1840,
    owner:'Dr. Nattapong K.', updated:'กำลังรับงาน · ปิดรับใน 3 วัน',
    summary:'กำลังรับงานรอบ 2 — 68% ของห้องยังสะดุดที่ shared resource เดิม ควรแทรก mini-lecture ก่อนปิดรอบ',
    split:{ strong:31, growing:48, risk:17 },
    criteria:[
      { label:'Correctness', weight:40, avg:null },
      { label:'Efficiency', weight:30, avg:null },
      { label:'Concurrency Handling', weight:20, avg:null },
      { label:'Explanation Quality', weight:10, avg:null },
    ],
    log:[
      { t:'29 Aug', title:'Published to cohort', desc:'เผยแพร่ให้ 150 คน พร้อม rubric v2.1 และเปิด Socratic 3 รอบ', tone:'blue' },
      { t:'05 Sep', title:'Friction alert — Concurrency', desc:'ระบบแจ้งว่า 68% สะดุดจุดเดียวกัน: shared queue ที่ยัง thread-safe ไม่ครบ', tone:'orange', friction:true },
      { t:'08 Sep', title:'Hint layer adjusted', desc:'ลดความแรงของ hint รอบ 2 เพื่อให้นักศึกษาไล่เหตุผลเอง', tone:'green' },
    ],
  },
  {
    id:'a3', code:'A3', title:'Cache Eviction Policy', topic:'Cache',
    phase:'grading', dateLabel:'Closed 05 Sep 2025', ts:20250905,
    submitted:143, avgDepth:71, median:73, flagged:9, remedial:0, defense:3,
    rubricVer:'v2.0', rounds:'3 / 3', aiTurns:2460,
    owner:'Dr. Nattapong K. · TA Korn', updated:'ตรวจแล้ว 88 / 143 ฉบับ',
    summary:'ตรวจไปแล้ว 62% — มี 9 ฉบับติดธง integrity (logic ไม่เปลี่ยนข้าม iteration) และนัด defense ไว้ 3 ราย',
    split:{ strong:52, growing:66, risk:25 },
    criteria:[
      { label:'Correctness', weight:40, avg:33.2 },
      { label:'Efficiency', weight:30, avg:22.4 },
      { label:'Concurrency Handling', weight:20, avg:null },
      { label:'Explanation Quality', weight:10, avg:null },
    ],
    log:[
      { t:'22 Aug', title:'Published to cohort', desc:'เผยแพร่พร้อม rubric v2.0 (เพิ่มน้ำหนัก Efficiency)', tone:'blue' },
      { t:'05 Sep', title:'Submissions closed', desc:'ปิดรับที่ 143 / 150 — ขาดส่ง 7 คน ระบบแจ้งเตือนแล้ว', tone:'orange' },
      { t:'06 Sep', title:'Defense booked ×3', desc:'นัดสัมภาษณ์ 3 รายที่ PoT ไม่สอดคล้องกับคำตอบสุดท้าย', tone:'green' },
    ],
  },
  {
    id:'a1', code:'A1', title:'Graph Traversal Trade-offs', topic:'Graph',
    phase:'returned', dateLabel:'Returned 29 Aug 2025', ts:20250829,
    submitted:148, avgDepth:76, median:78, flagged:5, remedial:6, defense:2,
    rubricVer:'v1.3', rounds:'3 / 3', aiTurns:2180,
    owner:'Dr. Nattapong K.', updated:'คืนคะแนนครบทุกคนแล้ว',
    summary:'คืนคะแนนครบ — ห้องเลือก BFS/DFS ถูกจังหวะขึ้น แต่ยังอธิบายต้นทุนหน่วยความจำได้ไม่ชัด (Explanation ต่ำสุดของรอบนี้)',
    split:{ strong:74, growing:56, risk:18 },
    criteria:[
      { label:'Correctness', weight:40, avg:34.1 },
      { label:'Efficiency', weight:30, avg:23.6 },
      { label:'Concurrency Handling', weight:20, avg:15.2 },
      { label:'Explanation Quality', weight:10, avg:7.9 },
    ],
    log:[
      { t:'12 Aug', title:'Published to cohort', desc:'เผยแพร่ให้ 150 คน · rubric v1.3', tone:'blue' },
      { t:'27 Aug', title:'Remedial pushed ×6', desc:'ส่ง remedial quest ให้กลุ่มที่ depth ต่ำกว่า 40', tone:'orange' },
      { t:'29 Aug', title:'Grades returned', desc:'คืนคะแนน 148 ฉบับ พร้อมรายงาน PoT รายคน', tone:'green' },
    ],
  },
  {
    id:'a0', code:'A0', title:'Complexity Warm-up', topic:'Complexity',
    phase:'returned', dateLabel:'Returned 18 Aug 2025', ts:20250818,
    submitted:150, avgDepth:82, median:84, flagged:2, remedial:1, defense:0,
    rubricVer:'v1.2', rounds:'2 / 2', aiTurns:1340,
    owner:'Dr. Nattapong K.', updated:'คืนคะแนนครบทุกคนแล้ว',
    summary:'รอบอุ่นเครื่อง — ส่งครบ 150 คน ค่าเฉลี่ย depth สูงสุดของเทอม ใช้เป็น baseline ของ cohort นี้',
    split:{ strong:96, growing:42, risk:12 },
    criteria:[
      { label:'Correctness', weight:40, avg:36.4 },
      { label:'Efficiency', weight:30, avg:25.8 },
      { label:'Concurrency Handling', weight:20, avg:16.9 },
      { label:'Explanation Quality', weight:10, avg:8.4 },
    ],
    log:[
      { t:'04 Aug', title:'Published to cohort', desc:'งานแรกของเทอม · rubric v1.2', tone:'blue' },
      { t:'18 Aug', title:'Grades returned', desc:'คืนคะแนนครบ 150 ฉบับ · baseline depth 82', tone:'green' },
    ],
  },
]

export default function History(){
  const navigate = useNavigate()
  const [menuOpen,setMenuOpen]=useState(false)
  const [toast,setToast]=useState('')
  const [q,setQ]=useState('')
  const [phase,setPhase]=useState('all')
  const [topic,setTopic]=useState('All')
  const [sort,setSort]=useState('newest')
  const [view,setView]=useState('timeline') // timeline | grid
  const [openId,setOpenId]=useState('a3')
  const showToast=(m)=>{ setToast(m); setTimeout(()=>setToast(''),2200)}

  const stats = useMemo(()=>{
    const scored = cycles.filter(c=>c.avgDepth!=null)
    return {
      total: cycles.length,
      returned: cycles.filter(c=>c.phase==='returned').length,
      avgDepth: Math.round(scored.reduce((s,c)=>s+c.avgDepth,0)/scored.length),
      reviewed: cycles.reduce((s,c)=>s+c.submitted,0),
      flagged: cycles.reduce((s,c)=>s+c.flagged,0),
      remedial: cycles.reduce((s,c)=>s+c.remedial,0),
      defense: cycles.reduce((s,c)=>s+c.defense,0),
      gradingHours: '11.0',
    }
  },[])

  const filtered = useMemo(()=>{
    let list=[...cycles]
    if(q.trim()){
      const low=q.toLowerCase()
      list = list.filter(c=> c.title.toLowerCase().includes(low) || c.code.toLowerCase().includes(low) || c.summary.toLowerCase().includes(low) || c.topic.toLowerCase().includes(low))
    }
    if(phase!=='all') list = list.filter(c=>c.phase===phase)
    if(topic!=='All') list = list.filter(c=>c.topic===topic)
    if(sort==='newest') list.sort((a,b)=>b.ts-a.ts)
    else if(sort==='oldest') list.sort((a,b)=>a.ts-b.ts)
    else if(sort==='depth') list.sort((a,b)=>(b.avgDepth||0)-(a.avgDepth||0))
    else if(sort==='flagged') list.sort((a,b)=>b.flagged-a.flagged)
    else if(sort==='submitted') list.sort((a,b)=>b.submitted-a.submitted)
    return list
  },[q,phase,topic,sort])

  return (
    <div className="app-shell">
      <CohortTopBar menuOpen={menuOpen} onToggleMenu={()=>setMenuOpen(v=>!v)} onToast={showToast} />
      <div className="body-row">
        <CohortSidebar open={menuOpen} onToast={showToast} onClose={()=>setMenuOpen(false)} />
        <main className="main his-main">
          {/* HERO */}
          <div className="his-hero">
            <div className="his-hero__bg" aria-hidden />
            <div className="his-hero__left">
              <div className="his-kicker"><span className="his-kicker__dot"/><IconHistory size={12}/> Teaching History · CS211 <span style={{opacity:.5}}>· {filtered.length} / {cycles.length} cycles</span></div>
              <h1>Course History <span>— บันทึกการสอนของทั้ง cohort</span></h1>
              <p>ย้อนดูทุกรอบงานที่เคยเปิดให้ห้องนี้: ห้องสะดุดตรงไหน คุณปรับ rubric หรือ hint อย่างไร และผลของ cohort ขยับขึ้นแค่ไหน — ไม่ใช่ประวัติคะแนนรายคน</p>
              <div className="his-hero__actions">
                <button className="his-btn his-btn--ghost" onClick={()=>navigate('/dashboard')}><IconArrowRight size={14} style={{transform:'rotate(180deg)'}}/> Cohort Dashboard</button>
                <button className="his-btn his-btn--primary" onClick={()=>showToast('Export cohort history — generating PDF...')}><IconDownload size={14}/> Export Cohort Report</button>
                <button className="his-btn his-btn--ghost" onClick={()=>showToast('Share link copied — read-only for co-instructors')}><IconCopy size={14}/> Share with TA</button>
                <span className="his-live"><i/> {ENROLLED} students enrolled</span>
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
                <div className="his-hero-foot"><IconSparkles size={11}/> −6% vs A0 baseline · จุดอ่อนร่วมของห้อง: Concurrency</div>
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
            ].map(s=>(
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
                <input placeholder="Search cycles by title, code, topic…" value={q} onChange={e=>setQ(e.target.value)} />
                {q && <button className="his-search__clear" onClick={()=>setQ('')}><IconX size={12}/></button>}
              </div>
              <div className="his-chips">
                {Object.entries(PHASE_MAP).map(([k,label])=>(
                  <button key={k} className={`his-chip ${phase===k?'is-on':''}`} onClick={()=>setPhase(k)}>
                    {label} {k!=='all' && <em>{cycles.filter(c=>c.phase===k).length}</em>}
                  </button>
                ))}
              </div>
              <div className="his-chips his-chips--topic">
                {TOPICS.map(t=>(
                  <button key={t} className={`his-chip his-chip--topic ${topic===t?'is-on':''}`} onClick={()=>setTopic(t)}>
                    {t==='All' ? 'All Topics' : t}
                  </button>
                ))}
              </div>
            </div>
            <div className="his-filter__right">
              <label className="his-select">
                <IconCalendar size={12}/>
                <select value={sort} onChange={e=>setSort(e.target.value)}>
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="depth">Highest class depth</option>
                  <option value="flagged">Most integrity flags</option>
                  <option value="submitted">Most submissions</option>
                </select>
                <IconChevronDown size={12}/>
              </label>
              <div className="his-view">
                <button className={view==='timeline'?'is-on':''} onClick={()=>setView('timeline')} aria-label="timeline"><IconHistory size={14}/> Timeline</button>
                <button className={view==='grid'?'is-on':''} onClick={()=>setView('grid')} aria-label="grid"><IconLayers2 size={14}/> Grid</button>
              </div>
            </div>
          </div>

          {/* CONTENT */}
          <div className={`his-content ${view==='grid'?'is-grid':''}`}>
            {view==='timeline' && <div className="his-rail" aria-hidden><div className="his-rail__line"/><div className="his-rail__glow"/></div>}

            <div className={view==='timeline' ? 'his-list' : 'his-grid'}>
              {filtered.length===0 ? (
                <div className="card his-empty">
                  <div className="his-empty__icon"><IconSearch size={22}/></div>
                  <h3>No matching cycles</h3>
                  <p>Try clearing filters — searching “{q}” with {PHASE_MAP[phase]} · {topic}</p>
                  <button className="his-btn his-btn--ghost" onClick={()=>{setQ('');setPhase('all');setTopic('All')}}>Clear filters</button>
                </div>
              ) : filtered.map((c, idx)=>{
                const s = PHASE_STYLE[c.phase]
                const isOpen = openId===c.id
                const IconPhase = s.icon
                const rate = Math.round(c.submitted/ENROLLED*100)
                const ringVal = c.avgDepth ?? rate
                return (
                  <div key={c.id} className={`card his-card ${isOpen?'is-open':''}`} style={{'--d':`${90+idx*70}ms`}} data-tone={c.phase}>
                    {view==='timeline' && <span className="his-dot" style={{'--c':s.color, '--bg':s.bg, '--bd':s.bd}}><IconPhase size={12}/></span>}
                    <div className="his-card__head">
                      <span className="his-code" style={{background:s.bg, color:s.color, borderColor:s.bd}}>{c.code}</span>
                      <div className="his-title-wrap">
                        <div className="his-title">{c.title} <span className="his-topic">{c.topic}</span></div>
                        <div className="his-meta">
                          <span><IconClock size={10}/>{c.dateLabel}</span><span className="his-dot-sep"/>
                          <span><IconGraduationCap size={10}/>{c.submitted} / {ENROLLED} submitted</span><span className="his-dot-sep"/>
                          <span>{c.rounds} rounds</span><span className="his-dot-sep"/>
                          <span className="his-dur"><IconClipboardList size={10}/>Rubric {c.rubricVer}</span>
                        </div>
                      </div>
                      <span className="his-status" style={{background:s.bg, color:s.color, borderColor:s.bd}}><IconPhase size={11}/>{s.label}</span>
                      <div className="his-score">
                        <div className="his-score__ring" style={{'--p': ringVal}}>
                          <div className="his-score__inner"><b>{ringVal}</b><span>{c.avgDepth!=null ? 'depth' : '% in'}</span></div>
                        </div>
                      </div>
                      <button className={`his-expand ${isOpen?'is-open':''}`} onClick={()=>setOpenId(isOpen? null : c.id)} aria-label="expand"><IconChevronDown size={16}/></button>
                    </div>

                    <div className="his-bar"><i style={{width:`${rate}%`, background: s.color}}/></div>

                    <div className="his-detail" data-open={isOpen}>
                      <div className="his-detail__inner">
                        <p className="his-summary">{c.summary}</p>

                        <div className="his-metrics">
                          <span><IconBrain size={11}/> Avg depth {c.avgDepth ?? '—'}</span>
                          <span><IconTrendingUp size={11}/> Median {c.median ?? '—'}</span>
                          <span><IconFlag size={11}/> {c.flagged} flagged</span>
                          <span><IconSend size={11}/> {c.remedial} remedials</span>
                          <span><IconMessageCircle size={11}/> {c.defense} defenses</span>
                          <span><IconRefresh size={11}/> {c.aiTurns.toLocaleString()} AI turns</span>
                        </div>

                        {/* cohort split */}
                        <div className="his-split">
                          <div className="his-split__head"><span>Cohort split</span><b>{c.submitted} submissions</b></div>
                          <div className="his-split__bar">
                            <i style={{width:`${c.submitted? c.split.strong/c.submitted*100 : 0}%`, background:'#0E9F6B'}}/>
                            <i style={{width:`${c.submitted? c.split.growing/c.submitted*100 : 0}%`, background:'#FFB86A'}}/>
                            <i style={{width:`${c.submitted? c.split.risk/c.submitted*100 : 0}%`, background:'#E53E3E'}}/>
                          </div>
                          <div className="his-split__legend">
                            <span><i style={{background:'#0E9F6B'}}/>Strong {c.split.strong}</span>
                            <span><i style={{background:'#FFB86A'}}/>Growing {c.split.growing}</span>
                            <span><i style={{background:'#E53E3E'}}/>At risk {c.split.risk}</span>
                          </div>
                        </div>

                        {/* instructor action log */}
                        {c.log?.length>0 && (
                          <div className="his-mini-tl">
                            {c.log.map((t,i)=>(
                              <div key={i} className={`his-mini-node his-mini-node--${t.tone} ${t.friction?'is-friction':''}`}>
                                <span className="his-mini-time">{t.t}</span>
                                <span className="his-mini-dot"/>
                                <div className="his-mini-body">
                                  <b>{t.title}</b><span>{t.desc}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="his-criteria">
                          {c.criteria.map((cr,i)=>{
                            const pct = cr.avg==null? 0 : Math.round(cr.avg/cr.weight*100)
                            return (
                              <div key={cr.label} className="his-crit" style={{'--w':`${pct}%`, '--d':`${120+i*80}ms`}}>
                                <div className="his-crit__head"><span>{cr.label} <em className="his-crit__tag">class avg</em></span><b>{cr.avg==null?`— / ${cr.weight}`:`${cr.avg} / ${cr.weight}`}</b></div>
                                <div className="his-crit__bar"><i style={{background: pct>85? '#0E9F6B' : pct>60?'#FF6B11':'#E53E3E'}}/></div>
                              </div>
                            )
                          })}
                        </div>

                        <div className="his-actions">
                          <span className="his-updated"><IconInfo size={11}/>{c.owner} · {c.updated}</span>
                          <button className="his-btn his-btn--ghost his-btn--sm" onClick={()=>navigate('/rubric')}><IconClipboardList size={12}/> Rubric {c.rubricVer}</button>
                          <button className="his-btn his-btn--ghost his-btn--sm" onClick={()=>showToast(`Opening ${c.code} — ${c.submitted} submissions`)}><IconEye size={12}/> View submissions</button>
                          <button className="his-btn his-btn--primary his-btn--sm" onClick={()=> c.phase==='draft' ? showToast(`Publish ${c.code} to ${ENROLLED} students`) : navigate('/dashboard')}>
                            {c.phase==='draft' ? 'Publish cycle' : c.phase==='collecting' ? 'Monitor cohort' : c.phase==='grading' ? 'Resume grading' : 'Open cohort report'} <IconChevronRight size={12}/>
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
              <span><IconClock size={12}/> Avg grading 4h 18m · return rate 98%</span>
            </div>
          </div>
        </main>
      </div>
      {toast && <div className="his-toast">{toast}</div>}
    </div>
  )
}
