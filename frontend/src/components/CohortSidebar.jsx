import React from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  IconLayoutGrid, IconFileText, IconBarChart2, IconClipboardList,
  IconMessageCircle, IconShieldCheck, IconSettings, IconBotSmall
} from './Icons.jsx'

/* Instructor-side navigation, shared by /dashboard and /assignments/new.
   Items without a `to` are not built yet and just announce themselves. */
const NAV = [
  { key:'cohort',      label:'Cohort',      Icon:IconLayoutGrid,    to:'/dashboard' },
  { key:'submissions', label:'Submissions', Icon:IconFileText,      to:'/assignments/new' },
  { key:'analytics',   label:'Analytics',   Icon:IconBarChart2 },
  { key:'rubric',      label:'Rubric',      Icon:IconClipboardList },
  { key:'questions',   label:'Questions',   Icon:IconMessageCircle },
  { key:'integrity',   label:'Integrity',   Icon:IconShieldCheck },
  { key:'settings',    label:'Settings',    Icon:IconSettings },
]

export default function CohortSidebar({ open = false, onToast = () => {}, onClose = () => {} }){
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const go = (item) => {
    onClose()
    if(item.to) navigate(item.to)
    else onToast(`${item.label} — Coming soon`)
  }

  return (
    <>
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        {NAV.map(item => (
          <button
            key={item.key}
            className={`nav-item ${item.to === pathname ? 'active' : ''}`}
            onClick={() => go(item)}
          >
            <span className="nav-item__icon"><item.Icon size={16}/></span>{item.label}
          </button>
        ))}
        <div className="ai-box">
          <div style={{width:52,height:52,borderRadius:12,background:'#FFF6EE',border:'1px solid #FFE1C2',display:'grid',placeItems:'center'}}>
            <IconBotSmall size={32}/>
          </div>
          <div className="ai-label">AI Assistant<br/>Socratic v2.1</div>
          <div className="online"><i/> Online</div>
        </div>
      </aside>
      {open && <div className="drawer" onClick={onClose} />}
    </>
  )
}
