import React, { useState, useMemo } from 'react'
import { assignments } from '../data.js'
import { IconHistory, IconChevron, IconCheck, IconAlert, IconTimer, IconRoute, IconShield, IconTrophy, IconSpark } from './PotIcons.jsx'
import { IconSearch } from './Icons.jsx'
import './PotHistory.css'

const TOPIC_MAP = { a0:'Complexity', a1:'Graph', a2:'Concurrency', a3:'Cache', a4:'Distributed' }
const TOPICS = ['All','Concurrency','Graph','Cache','Distributed','Complexity']
const STATUS = {
  graded:{label:'Graded', tone:'ok'},
  active:{label:'In Progress', tone:'brand'},
  review:{label:'Under Review', tone:'warn'},
  todo:{label:'Not Started', tone:'idle'},
}

const enriched = assignments.map(a=>({
  ...a,
  topic: TOPIC_MAP[a.id]||'General',
  depth: a.score ? Math.min(98, a.score+4+(a.friction*1.2)) : a.progress? Math.round(52+a.friction*5+a.steps*1.2):0,
  duration: a.status==='graded'? `${12+a.steps*1.2|0}m ${ (a.friction*8+6)%60}s` : a.status==='active'? '18m 42s' : a.status==='review'? '32m 10s':'—',
  ai: a.steps? a.steps*2+a.friction*3:0,
  ts: a.id==='a0'?20250818: a.id==='a1'?20250829: a.id==='a2'?20250912: a.id==='a3'?20250905:20250926,
  dateLabel: a.id==='a0'?'18 Aug': a.id==='a1'?'29 Aug': a.id==='a2'?'12 Sep': a.id==='a3'?'05 Sep':'26 Sep',
  timeline:[
    {t:'10:02', title:'Initial hypothesis', desc:'วางโมเดลเริ่มต้นแยก logic', tone:'start'},
    {t:'10:14', title:'Friction — edge case', desc:'เจอ shared resource ไม่ thread-safe', tone:'friction', friction:true},
    {t:'10:26', title:'Revision', desc:'ใส่ fine-grained lock', tone:'resolution'},
  ].slice(0, a.steps? Math.min(3, Math.max(2,a.friction?3:2)):0)
}))

export default function PotHistory({ onOpenCanvas }){
  const [q,setQ]=useState('')
  const [status,setStatus]=useState('all')
  const [topic,setTopic]=useState('All')
  const [sort,setSort]=useState('newest')
  const [openId,setOpenId]=useState('a2')
  const [view,setView]=useState('timeline')

  const stats = useMemo(()=>{
    const graded=enriched.filter(a=>a.status==='graded')
    const avg= graded.length? Math.round(graded.reduce((s,a)=>s+a.score,0)/graded.length):0
    return { total:enriched.length, avg, steps: enriched.reduce((s,a)=>s+a.steps,0), friction: enriched.reduce((s,a)=>s+a.friction,0) }
  },[])

  const filtered = useMemo(()=>{
    let list=[...enriched]
    if(q.trim()){
      const low=q.toLowerCase()
      list=list.filter(a=> a.title.toLowerCase().includes(low)||a.code.toLowerCase().includes(low)||a.summary.toLowerCase().includes(low)||a.topic.toLowerCase().includes(low))
    }
    if(status!=='all') list=list.filter(a=>a.status===status)
    if(topic!=='All') list=list.filter(a=>a.topic===topic)
    if(sort==='newest') list.sort((a,b)=>b.ts-a.ts)
    else if(sort==='oldest') list.sort((a,b)=>a.ts-b.ts)
    else if(sort==='score') list.sort((a,b)=>(b.score||b.progress)-(a.score||a.progress))
    else if(sort==='steps') list.sort((a,b)=>b.steps-a.steps)
    return list
  },[q,status,topic,sort])

  return (
    <div className="ph">
      {/* hero */}
      <div className="ph-hero pot-enter" style={{'--d':'80ms'}}>
        <div className="ph-hero__left">
          <span className="ph-kicker"><i/><IconHistory size={12}/> Learning History · {filtered.length}/{enriched.length}</span>
          <h2>ย้อนดูเส้นทางความคิด</h2>
          <p>ทุก friction ที่แก้ได้เพิ่ม depth — History ทำให้เห็นการเติบโตที่คะแนนเดียวบอกไม่ได้</p>
        </div>
        <div className="ph-hero__right">
          <div className="ph-ring" style={{'--p':stats.avg||74}}>
            <svg viewBox="0 0 120 120" aria-hidden><circle cx="60" cy="60" r="46" className="ph-ring__track"/><circle cx="60" cy="60" r="46" className="ph-ring__val" style={{'--to':`${2*Math.PI*46*(1-(stats.avg||74)/100)}`}}/></svg>
            <span className="ph-ring__read"><b>{stats.avg||74}</b><em>%</em><small>avg depth</small></span>
          </div>
          <div className="ph-hero__meta">
            <span><b>{stats.steps}</b> steps</span>
            <span><b>{stats.friction}</b> frictions</span>
            <span><b>14.2h</b> deep work</span>
          </div>
        </div>
      </div>

      {/* filter */}
      <div className="ph-filter pot-enter" style={{'--d':'140ms'}}>
        <div className="ph-search">
          <IconSearch size={14}/>
          <input placeholder="Search title, code, topic…" value={q} onChange={e=>setQ(e.target.value)} />
          {q && <button className="ph-clear" onClick={()=>setQ('')}><IconChevron size={12} style={{transform:'rotate(90deg)'}}/></button>}
        </div>
        <div className="ph-chips">
          {['all','graded','active','review','todo'].map(k=>(
            <button key={k} className={`ph-chip ${status===k?'is-on':''}`} onClick={()=>setStatus(k)} data-tone={STATUS[k]?.tone||'idle'}>
              {k==='all'?'All': STATUS[k].label}
            </button>
          ))}
        </div>
        <div className="ph-chips ph-chips--topic">
          {TOPICS.map(t=>(
            <button key={t} className={`ph-chip ph-chip--sm ${topic===t?'is-on':''}`} onClick={()=>setTopic(t)}>{t==='All'?'All Topics':t}</button>
          ))}
        </div>
        <div className="ph-filter__right">
          <label className="ph-select">
            <select value={sort} onChange={e=>setSort(e.target.value)}>
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="score">Highest score</option>
              <option value="steps">Most steps</option>
            </select>
            <IconChevron size={14}/>
          </label>
          <div className="ph-view">
            <button className={view==='timeline'?'is-on':''} onClick={()=>setView('timeline')}><IconHistory size={13}/> Timeline</button>
            <button className={view==='grid'?'is-on':''} onClick={()=>setView('grid')}><IconRoute size={13}/> Grid</button>
          </div>
        </div>
      </div>

      {/* list */}
      <div className={`ph-content ${view==='grid'?'is-grid':''}`}>
        {view==='timeline' && <div className="ph-rail" aria-hidden><div className="ph-rail__line"/><div className="ph-rail__glow"/></div>}
        <div className={view==='timeline'?'ph-list':'ph-grid'}>
          {filtered.length===0? (
            <div className="ph-empty pot-enter" style={{'--d':'200ms'}}>
              <span className="ph-empty__icon"><IconSearch size={20}/></span>
              <h3>No matching history</h3>
              <p>Try clearing filters — “{q}” · {status} · {topic}</p>
              <button className="pot-ghost-btn" onClick={()=>{setQ('');setStatus('all');setTopic('All')}}>Clear filters</button>
            </div>
          ) : filtered.map((a,idx)=>{
            const st=STATUS[a.status]
            const isOpen=openId===a.id
            return (
              <div key={a.id} className={`ph-card pot-enter ${isOpen?'is-open':''}`} style={{'--d':`${180+idx*70}ms`}} data-tone={st.tone}>
                {view==='timeline' && <span className="ph-dot" data-tone={st.tone}/>}
                <button className="ph-card__head" onClick={()=>setOpenId(isOpen?null:a.id)} aria-expanded={isOpen}>
                  <span className="ph-code" data-tone={st.tone}>{a.code}</span>
                  <span className="ph-main">
                    <span className="ph-title">{a.title} <em>{a.topic}</em></span>
                    <span className="ph-meta">{a.dateLabel} · {a.rounds} rounds · {a.steps} steps · {a.duration}</span>
                  </span>
                  <span className="ph-status" data-tone={st.tone}>
                    {a.status==='graded'? <IconCheck size={11}/>: a.status==='active'? <IconRoute size={11}/>: a.status==='review'? <IconTimer size={11}/>: <IconAlert size={11}/>}
                    {st.label}
                  </span>
                  <span className="ph-score">{a.score??a.progress}<i>{a.score?'score':'%'}</i></span>
                  <IconChevron size={16} className={isOpen?'ph-chev ph-chev--open':'ph-chev'}/>
                </button>
                <div className="ph-bar" style={{'--w':`${a.progress}%`}}><i/></div>
                <div className="ph-detail" data-open={isOpen}>
                  <div className="ph-detail__inner">
                    <p className="ph-summary">{a.summary}</p>
                    <div className="ph-badges">
                      <span><IconRoute size={11}/> Depth {a.depth}</span>
                      <span><IconShield size={11}/> {a.friction} frictions</span>
                      <span><IconSpark size={11}/> {a.ai} AI turns</span>
                    </div>
                    {a.timeline.length>0 && (
                      <div className="ph-tl">
                        {a.timeline.map((t,i)=>(
                          <div key={i} className={`ph-tl__row ph-tl__row--${t.tone} ${t.friction?'is-friction':''}`}>
                            <span className="ph-tl__time">{t.t}</span>
                            <span className="ph-tl__dot"/>
                            <span className="ph-tl__body"><b>{t.title}</b><span>{t.desc}</span></span>
                          </div>
                        ))}
                      </div>
                    )}
                    <ul className="ph-criteria">
                      {a.criteria.map((c,i)=>{
                        const pct=c.score==null?0:Math.round(c.score/c.weight*100)
                        return (
                          <li key={c.label} style={{'--w':`${pct}%`, '--d':`${120+i*70}ms`}}>
                            <span className="ph-crit__label">{c.label}</span>
                            <span className="ph-crit__val">{c.score==null?`— / ${c.weight}`:`${c.score} / ${c.weight}`}</span>
                            <span className="ph-crit__bar"><i/></span>
                          </li>
                        )
                      })}
                    </ul>
                    <div className="ph-actions">
                      <span className="ph-updated">{a.updated} · due {a.due}</span>
                      <button className="pot-ghost-btn" onClick={(e)=>{e.stopPropagation(); onOpenCanvas?.(a.id)}}>Open canvas</button>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
