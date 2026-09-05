import React from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  IconLayoutGrid, IconFileText, IconBarChart2, IconClipboardList,
  IconMessageCircle, IconShieldCheck, IconSettings, IconBotSmall, IconHistory, IconBrain
} from './Icons.jsx'

/* Instructor-side navigation, shared by every instructor screen.
   /assignments/new is reached from the Assignments library, not from here.
   Items without a `to` are not built yet and just announce themselves. */
const NAV = [
  { key:'cohort',      label:'Cohort',      Icon:IconLayoutGrid,    to:'/dashboard' },
  { key:'history',     label:'History',     Icon:IconHistory,       to:'/history' },
  { key:'assignments', label:'Assignments', Icon:IconFileText,      to:'/assignments' },
  { key:'analytics',   label:'Analytics',   Icon:IconBarChart2,     to:'/analytics' },
  { key:'rubric',      label:'Rubric',      Icon:IconClipboardList, to:'/rubric' },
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
