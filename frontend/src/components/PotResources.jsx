import React, { useState, useMemo } from 'react'
import { IconHistory, IconCheck, IconAlert, IconTimer, IconShield, IconSpark, IconResources, IconTrophy } from './PotIcons.jsx'
import './PotResources.css'

const WEEKS = [
  {
    id: 'w1',
    week: 1,
    title: 'Intro & AIS Socratic Method',
    date: '12–18 Aug',
    status: 'completed',
    items: [
      { id:'w1-v1', type:'video', title:'PoT คืออะไร? ทำไมต้องคิดเป็นกระบวนการ', duration:'12:34', size:'—', thumb:'PO', completed:true },
      { id:'w1-d1', type:'doc', title:'Syllabus — CS211 Fall 2025', duration:'6 หน้า', size:'1.2 MB', completed:true },
      { id:'w1-s1', type:'slide', title:'Slide: Socratic Dialogue Patterns', duration:'28 สไลด์', size:'3.4 MB', completed:true },
      { id:'w1-ws1', type:'worksheet', title:'Worksheet: Socratic Question Starters', duration:'3 แบบฝึกหัด', size:'680 KB', completed:true },
    ]
  },
  {
    id: 'w2',
    week: 2,
    title: 'Complexity & Growth Analysis',
    date: '19–25 Aug',
    status: 'completed',
    items: [
      { id:'w2-v1', type:'video', title:'Big-O แบบเห็นภาพ: Loop ซ้อน 2 ชั้น', duration:'18:22', size:'—', completed:true },
      { id:'w2-d1', type:'doc', title:'Handout: Master Theorem Cheat Sheet', duration:'2 หน้า', size:'420 KB', completed:false },
      { id:'w2-ws1', type:'worksheet', title:'Worksheet: วิเคราะห์ความซับซ้อนด้วยตนเอง', duration:'4 ข้อ · 2 หน้า', size:'520 KB', completed:false },
    ]
  },
  {
    id: 'w3',
    week: 3,
    title: 'Graph Traversal in Action',
    date: '26 Aug – 1 Sep',
    status: 'current',
    items: [
      { id:'w3-v1', type:'video', title:'BFS vs DFS — เดินยังไงไม่หลง', duration:'21:05', size:'—', completed:false },
      { id:'w3-v2', type:'video', title:'Live: สร้าง Queue สำหรับ BFS แบบ Step-by-step', duration:'14:48', size:'—', completed:false },
      { id:'w3-s1', type:'slide', title:'Slide: Memory Cost of BFS Queue', duration:'16 สไลด์', size:'2.1 MB', completed:false },
      { id:'w3-ws1', type:'worksheet', title:'Worksheet: ฝึกไล่ BFS/DFS ด้วยมือ', duration:'6 กราฟ · 3 หน้า', size:'740 KB', completed:false },
      { id:'w3-a1', type:'assignment', title:'A1 — Graph Traversal Trade-offs (PoT)', duration:'Due 29 ส.ค.', size:'—', completed:false },
    ]
  },
  {
    id: 'w4',
    week: 4,
    title: 'Concurrency & Race Conditions',
    date: '2–8 Sep',
    status: 'upcoming',
    items: [
      { id:'w4-v1', type:'video', title:'Race Condition จำลอง: 2 thread ชนกัน', duration:'16:40', size:'—', completed:false },
      { id:'w4-d1', type:'doc', title:'Reading: Fine-Grained Lock vs Coarse Lock', duration:'8 หน้า', size:'1.8 MB', completed:false },
      { id:'w4-ws1', type:'worksheet', title:'Worksheet: หา Race จากโค้ดตัวอย่าง', duration:'5 โจทย์ · 2 หน้า', size:'610 KB', completed:false },
      { id:'w4-a1', type:'assignment', title:'A2 — Concurrent Task Scheduler', duration:'Due 12 ก.ย.', size:'—', completed:false },
    ]
  },
  {
    id: 'w5',
    week: 5,
    title: 'Cache & Distributed Preview',
    date: '9–15 Sep',
    status: 'upcoming',
    items: [
      { id:'w5-v1', type:'video', title:'Cache Eviction: LRU ทำไมถึงฮิต', duration:'19:11', size:'—', completed:false },
      { id:'w5-d1', type:'doc', title:'Template: PoT Report Structure', duration:'3 หน้า', size:'860 KB', completed:false },
      { id:'w5-ws1', type:'worksheet', title:'Worksheet: ออกแบบ Eviction Policy', duration:'2 แบบฝึก · 2 หน้า', size:'590 KB', completed:false },
    ]
  },
]

const TYPE_META = {
  video: { label:'Video', color:'var(--brand)' },
  doc: { label:'Doc', color:'#2563eb' },
  slide: { label:'Slide', color:'#7c3aed' },
  assignment: { label:'Assignment', color:'#db2777' },
  worksheet: { label:'Worksheet', color:'#0e7490' },
}

function TypeIcon({ type, size=14 }){
  if(type==='video') return <span style={{display:'grid'}}><IconHistory size={size}/></span>
  if(type==='assignment') return <IconTrophy size={size}/>
  if(type==='worksheet') return <IconResources size={size}/>
  return <IconResources size={size}/>
}

export default function PotResources(){
  const [q,setQ]=useState('')
  const [type,setType]=useState('all')
  const [expanded,setExpanded]=useState(new Set(['w3','w1']))
  const [completed,setCompleted]=useState(new Set(['w1-v1','w1-d1','w1-s1','w2-v1']))
  const [playing,setPlaying]=useState(null)
  const [toast,setToast]=useState(null)

  const showToast=(m)=>{ setToast(m); setTimeout(()=>setToast(null),2200) }

  const toggleWeek=(id)=>{
    setExpanded(s=>{
      const n=new Set(s)
      if(n.has(id)) n.delete(id); else n.add(id)
      return n
    })
  }

  const toggleComplete=(id)=>{
    setCompleted(s=>{
      const n=new Set(s)
      if(n.has(id)) n.delete(id); else n.add(id)
      return n
    })
  }

  const filteredWeeks = useMemo(()=>{
    return WEEKS.map(w=>{
      let items=w.items
      if(type!=='all') items=items.filter(i=> i.type===type)
      if(q.trim()){
        const low=q.toLowerCase()
        items=items.filter(i=> i.title.toLowerCase().includes(low))
      }
      return {...w, items, visible: items.length>0}
    }).filter(w=> w.visible)
  },[q,type])

  const totalResources = WEEKS.reduce((s,w)=> s+w.items.length,0)
  const totalCompleted = completed.size
  const totalMinutes = 86
  const progress = Math.round((totalCompleted/totalResources)*100)

  return (
    <div className="pr">
      {/* hero */}
      <div className="pr-hero pot-enter" style={{'--d':'70ms'}}>
        <div className="pr-hero__left">
          <span className="pr-kicker"><i/> Resources · รายสัปดาห์</span>
          <h2>ไฟล์ & เนื้อหาประจำสัปดาห์</h2>
          <p>วิดีโอ • เอกสาร • สไลด์ • Worksheet — เปิดดูและทำแบบฝึกหัดได้ทันที ระบบจะติ๊กความคืบหน้าให้อัตโนมัติ</p>
          <div className="pr-hero__stats">
            <span><b>{totalResources}</b> รายการ</span>
            <span><b>{totalCompleted}</b> ทำแล้ว</span>
            <span><b>{totalMinutes} นาที</b> วิดีโอ</span>
            <span className="pr-hero__progress"><i style={{width:`${progress}%`}}/>{progress}%</span>
          </div>
        </div>
        <div className="pr-hero__right">
          <div className="pr-ring" style={{'--p':progress}}>
            <svg viewBox="0 0 120 120" aria-hidden><circle cx="60" cy="60" r="46" className="pr-ring__track"/><circle cx="60" cy="60" r="46" className="pr-ring__val" style={{'--to':`${2*Math.PI*46*(1-progress/100)}`}}/></svg>
            <span className="pr-ring__read"><b>{progress}</b><em>%</em><small>done</small></span>
          </div>
          <button className="pot-ghost-btn" onClick={()=> showToast('ดาวน์โหลดทั้งหมด — Coming soon')}><IconResources size={14}/> ดาวน์โหลดรวม</button>
        </div>
      </div>

      {/* filter */}
      <div className="pr-filter pot-enter" style={{'--d':'120ms'}}>
        <div className="pr-search">
          <TypeIcon type="doc" size={13}/>
          <input placeholder="ค้นหาไฟล์ / วิดีโอ / ชื่อบท…" value={q} onChange={e=> setQ(e.target.value)} />
          {q && <button className="pr-clear" onClick={()=> setQ('')}>×</button>}
        </div>
        <div className="pr-chips">
          {['all','video','doc','slide','worksheet','assignment'].map(t=>(
            <button key={t} className={`pr-chip ${type===t?'is-on':''}`} onClick={()=> setType(t)}>
              {t==='all'?'ทั้งหมด': TYPE_META[t]?.label||t}
            </button>
          ))}
        </div>
        <div className="pr-legend">
          <span><i data-tone="video"/> Video</span>
          <span><i data-tone="doc"/> Doc</span>
          <span><i data-tone="worksheet"/> Worksheet</span>
        </div>
      </div>

      {/* weeks */}
      <div className="pr-weeks">
        {filteredWeeks.length===0? (
          <div className="pr-empty pot-enter" style={{'--d':'160ms'}}>
            <IconAlert size={20}/>
            <h4>ไม่พบเนื้อหาที่ค้นหา</h4>
            <p>ลองเปลี่ยนคำค้นหรือประเภทไฟล์</p>
          </div>
        ) : filteredWeeks.map((w,idx)=>{
          const isOpen = expanded.has(w.id)
          const doneInWeek = w.items.filter(i=> completed.has(i.id)).length
          const pct = w.items.length? Math.round(doneInWeek/w.items.length*100):0
          return (
            <section key={w.id} className={`pr-week pot-enter ${w.status==='current'?'is-current':''} ${isOpen?'is-open':''}`} style={{'--d':`${160+idx*70}ms`}}>
              <button className="pr-week__head" onClick={()=> toggleWeek(w.id)} aria-expanded={isOpen}>
                <span className="pr-week__num">W{w.week}</span>
                <span className="pr-week__main">
                  <span className="pr-week__title">{w.title}</span>
                  <span className="pr-week__meta">{w.date} · {w.items.length} รายการ · {doneInWeek}/{w.items.length} เสร็จ</span>
                </span>
                <span className="pr-week__bar"><i style={{width:`${pct}%`}}/></span>
                <span className={`pr-week__badge pr-week__badge--${w.status}`}>{w.status==='current'?'กำลังเรียน':w.status==='completed'?'เสร็จแล้ว':'เร็วๆ นี้'}</span>
                <span className={`pr-week__chev ${isOpen?'is-open':''}`}>▾</span>
              </button>
              <div className="pr-week__body" data-open={isOpen}>
                <div className="pr-week__inner">
                  <div className="pr-grid">
                    {w.items.map(item=>{
                      const isDone = completed.has(item.id)
                      const meta = TYPE_META[item.type]
                      return (
                        <article key={item.id} className={`pr-card ${isDone?'is-done':''} ${item.playable?'is-playable':''}`}>
                          <div className="pr-card__head">
                            <span className="pr-card__icon" style={{'--c':meta.color}}><TypeIcon type={item.type} size={14}/></span>
                            <span className="pr-card__type" style={{color:meta.color}}>{meta.label}</span>
                            {isDone && <span className="pr-card__done"><IconCheck size={10}/> เสร็จ</span>}
                            {item.playable && <span className="pr-card__playable"><IconSpark size={10}/> เล่นได้</span>}
                          </div>
                          <h4 className="pr-card__title">{item.title}</h4>
                          <div className="pr-card__meta"><span><IconTimer size={11}/>{item.duration}</span><span>•</span><span>{item.size}</span></div>
                          <div className="pr-card__actions">
                            {item.type==='video' ? (
                              <button className="pr-btn pr-btn--primary" onClick={()=> setPlaying(item)}><IconHistory size={12}/> ดู</button>
                            ) : (
                              <button className="pr-btn pr-btn--ghost" onClick={()=> setPlaying(item)}><IconResources size={12}/> เปิด</button>
                            )}
                            <button className="pr-btn pr-btn--ghost" onClick={()=> showToast('ดาวน์โหลด ' + item.title)}><IconResources size={12}/> โหลด</button>
                            <button className={`pr-btn pr-btn--check ${isDone?'is-on':''}`} onClick={()=> toggleComplete(item.id)} aria-label="toggle done">
                              {isDone? <IconCheck size={12}/>: <span style={{width:12,height:12,border:'1.5px solid var(--line)',borderRadius:4,display:'block'}}/>}
                            </button>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                </div>
              </div>
            </section>
          )
        })}
      </div>

      {/* player modal */}
      {playing && (
        <div className="pr-player" role="dialog" aria-modal="true" onClick={()=> setPlaying(null)}>
          <div className="pr-player__panel" onClick={e=> e.stopPropagation()}>
            <div className="pr-player__head">
              <span className="pr-player__type" style={{color: TYPE_META[playing.type]?.color}}><TypeIcon type={playing.type} size={14}/>{TYPE_META[playing.type]?.label}</span>
              <strong>{playing.title}</strong>
              <button className="pr-player__close" onClick={()=> setPlaying(null)}>×</button>
            </div>
            <div className="pr-player__stage">
              {playing.type==='video' ? (
                <div className="pr-stage pr-stage--video">
                  <div className="pr-stage__video">
                    <span className="pr-stage__play"><IconHistory size={28}/></span>
                    <span>เล่นวิดีโอ: {playing.title}</span>
                    <span className="pr-stage__time">{playing.duration} • ตัวอย่าง player — ต่อกับไฟล์จริงได้เลย</span>
                    <div className="pr-stage__controls"><i style={{width:'42%'}}/><span>05:21 / {playing.duration}</span></div>
                  </div>
                  <div className="pr-stage__side">
                    <h5>สารบัญ</h5>
                    <ul><li className="is-on"><i/> 01 Intro (02:11)</li><li><i/> 02 Demo (04:33)</li><li><i/> 03 สรุป (01:40)</li></ul>
                    <button className="pot-ghost-btn" onClick={()=>{ toggleComplete(playing.id); showToast('ทำเครื่องหมายเสร็จแล้ว'); setPlaying(null)}}><IconCheck size={12}/> ทำเสร็จ</button>
                  </div>
                </div>
              ) : playing.type==='play' || playing.playable ? (
                <div className="pr-stage pr-stage--play">
                  <div className="pr-stage__playground">
                    <h4>Interactive Playground</h4>
                    <p>{playing.title} — ลากโหนด, ลองจัดลำดับ, กดรันเพื่อดู interleaving</p>
                    <div className="pr-playground">
                      <span className="pr-playground__node">A</span>
                      <span className="pr-playground__arrow">→</span>
                      <span className="pr-playground__node is-friction">B ⚡</span>
                      <span className="pr-playground__arrow">→</span>
                      <span className="pr-playground__node">C</span>
                    </div>
                    <div className="pr-stage__controls"><button className="pr-btn pr-btn--primary" onClick={()=>{ toggleComplete(playing.id); showToast('เล่นจบ — บันทึกแล้ว'); setPlaying(null)}}><IconSpark size={12}/> รัน & บันทึก</button><button className="pr-btn pr-btn--ghost" onClick={()=> showToast('รีเซ็ต playground')}>รีเซ็ต</button></div>
                  </div>
                </div>
              ) : (
                <div className="pr-stage pr-stage--doc">
                  <div className="pr-stage__doc">
                    <span className="pr-stage__docIcon"><IconResources size={24}/></span>
                    <h4>{playing.title}</h4>
                    <p>พรีวิวไฟล์ {playing.type} — {playing.size} • {playing.duration}</p>
                    <div className="pr-docPreview"><span>หน้า 1</span><span>เนื้อหาตัวอย่าง — ต่อกับ PDF viewer / Slide viewer จริงได้ทันที</span></div>
                    <div className="pr-stage__controls"><button className="pr-btn pr-btn--primary" onClick={()=> showToast('กำลังดาวน์โหลด…')}><IconResources size={12}/> ดาวน์โหลด</button><button className="pr-btn pr-btn--ghost" onClick={()=>{ toggleComplete(playing.id); setPlaying(null)}}><IconCheck size={12}/> ทำเสร็จ</button></div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {toast && <div className="pr-toast">{toast}</div>}
    </div>
  )
}
