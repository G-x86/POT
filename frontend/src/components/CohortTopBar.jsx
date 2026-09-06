import React, { useEffect, useRef } from 'react'
import { IconBot, IconBell, IconMenu, IconX, IconChevronDown } from './Icons.jsx'

/* Instructor-side top bar, shared by /dashboard and /assignments/new.
   The course / assignment pills below collapse into `.mobile-top-selects`
   under 520px — that block belongs to the bar, so it ships with it. */
function Selects(){
  return (
    <>
      <div className="select-pill">
        <div className="select-pill__label">Course</div>
        <div className="select-pill__value">
          <span>CS211: Algorithm Design</span>
          <span className="chev"><IconChevronDown size={14}/></span>
        </div>
      </div>
      <div className="select-pill">
        <div className="select-pill__label">Assignment</div>
        <div className="select-pill__value">
          <span>Homework 03 — Concurrent Algorithms</span>
          <span className="chev"><IconChevronDown size={14}/></span>
        </div>
      </div>
      <div className="status-pill">
        <div className="status-pill__label">Submission Status</div>
        <div className="status-pill__value">
          <b style={{color:'#2563EB'}}>Submitted</b>{' '}
          <span style={{color:'var(--text)'}}>142 / 150 Students</span>
        </div>
      </div>
    </>
  )
}

export default function CohortTopBar({ menuOpen = false, onToggleMenu = () => {}, onToast = () => {} }){
  const barRef = useRef(null)

  /* The bar wraps to two rows under 860px and sheds its pills under 520px, so
     its height is not a constant. The sidebar drawer and the sticky History
     filter both hang off it — publish the measured height for them to use. */
  useEffect(() => {
    const el = barRef.current
    if(!el) return undefined
    const publish = () => document.documentElement.style.setProperty('--topbar-h', `${Math.round(el.getBoundingClientRect().height)}px`)
    publish()
    const ro = new ResizeObserver(publish)
    ro.observe(el)
    return () => { ro.disconnect(); document.documentElement.style.removeProperty('--topbar-h') }
  }, [])

  return (
    <>
      <header className="topbar" ref={barRef}>
        <div className="topbar__left">
          <button className="hamburger" aria-label="menu" onClick={onToggleMenu}>
            {menuOpen ? <IconX size={16}/> : <IconMenu size={16}/>}
          </button>
          <div className="brand">
            <div className="brand__icon"><IconBot size={20}/></div>
            <div>
              <div className="brand__name">PoT</div>
              <div className="brand__sub">Perplexity of Things</div>
            </div>
          </div>
        </div>

        <div className="topbar__center"><Selects/></div>

        <div className="topbar__right">
          <button className="icon-btn" onClick={() => onToast('Notifications — Coming soon')} aria-label="notifications">
            <span style={{color:'var(--text)'}}><IconBell size={17}/></span>
            <span className="badge">8</span>
          </button>
          <div className="profile">
            <img src="https://i.pravatar.cc/100?img=15" alt="Dr" />
            <div style={{display:'flex', flexDirection:'column'}}>
              <span className="profile__name">Dr. Nattapong K.</span>
              <span className="profile__role">Instructor</span>
            </div>
            <span className="chev" style={{marginLeft:2, display:'grid'}}><IconChevronDown size={12}/></span>
          </div>
        </div>
      </header>

      <div className="mobile-top-selects"><Selects/></div>
    </>
  )
}
