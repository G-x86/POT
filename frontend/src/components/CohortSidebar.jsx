import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  IconLayoutGrid, IconFileText, IconBarChart2, IconClipboardList,
  IconMessageCircle, IconShieldCheck, IconHistory, IconBot, IconBotSmall, IconChevronDown, IconCheck
} from './Icons.jsx'
import GeminiKeyModal from './GeminiKeyModal.jsx'
import { getAiStatus } from '../lib/potApi.js'

export default function CohortSidebar({
  open = false,
  onToast = () => {},
  onClose = () => {},
  courses = [],
  selectedCourseId = 'CS211',
  setSelectedCourseId = () => {},
  enrolledCount = 0,
  assignmentCount = 0,
}){
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [courseMenuOpen, setCourseMenuOpen] = useState(false)
  const [aiStatus, setAiStatus] = useState(null)
  const [geminiModalOpen, setGeminiModalOpen] = useState(false)
  const wsWrapRef = useRef(null)

  const fetchAiStatus = useCallback(async () => {
    try {
      const res = await getAiStatus()
      setAiStatus(res || null)
    } catch {
      // ignore if offline
    }
  }, [])

  useEffect(() => {
    fetchAiStatus()
    const onAiUpdated = () => fetchAiStatus()
    window.addEventListener('pot:ai-updated', onAiUpdated)
    return () => window.removeEventListener('pot:ai-updated', onAiUpdated)
  }, [fetchAiStatus])

  useEffect(() => {
    if (!courseMenuOpen) return undefined
    const onPointerDown = (e) => {
      if (!wsWrapRef.current?.contains(e.target)) setCourseMenuOpen(false)
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setCourseMenuOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [courseMenuOpen])

  const groups = useMemo(() => [
    {
      label: 'Teaching',
      items: [
        { key:'cohort',      label:'Cohort',      Icon:IconLayoutGrid,    to:'/dashboard',   count: String(enrolledCount) },
        { key:'assignments', label:'Assignments', Icon:IconFileText,      to:'/assignments', count: String(assignmentCount) },
        { key:'analytics',   label:'Analytics',   Icon:IconBarChart2,     to:'/analytics' },
        { key:'rubric',      label:'Rubric',      Icon:IconClipboardList, to:'/rubric' },
        { key:'history',     label:'History',     Icon:IconHistory,       to:'/history' },
      ],
    },
    {
      label: 'Library',
      items: [
        { key:'questions', label:'Question Bank', Icon:IconMessageCircle, to:'/assignments' },
        { key:'integrity', label:'Integrity',     Icon:IconShieldCheck,   to:'/integrity' },
      ],
    },
  ], [enrolledCount, assignmentCount])

  const isActive = (item) => {
    if (!item.to) return false
    if (item.key === 'questions') return false
    if (item.to === '/assignments') return pathname === '/assignments' || pathname === '/assignments/new'
    return pathname === item.to
  }

  const go = (item) => {
    if (!item.to) return
    onClose()
    navigate(item.to)
  }

  const currentCourse = courses.find((c) => (c.code || c.id || '').toUpperCase() === selectedCourseId.toUpperCase())
  const workspaceLabel = currentCourse
    ? `${currentCourse.code || currentCourse.id} · ${currentCourse.title}`
    : selectedCourseId

  const aiConfigured = Boolean(aiStatus?.configured)
  const aiModel = aiStatus?.model || 'gemini-4-hydrogen'

  return (
    <>
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="เมนูอาจารย์">
        <div className="sidebar__brand">
          <span className="sidebar__mark"><IconBot size={21}/></span>
          <span className="sidebar__brand-text">
            <strong>PoT</strong>
            <small>Instructor Console</small>
          </span>
        </div>

        <div ref={wsWrapRef} style={{ position:'relative' }}>
          <button
            type="button"
            className="sidebar__workspace"
            aria-expanded={courseMenuOpen}
            aria-haspopup="listbox"
            onClick={() => setCourseMenuOpen((v) => !v)}
          >
            <span className="sidebar__workspace-label">Workspace</span>
            <span className="sidebar__workspace-value">
              <span style={{ minWidth:0, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{workspaceLabel}</span>
              <IconChevronDown size={14}/>
            </span>
          </button>

          {courseMenuOpen && (
            <div
              role="listbox"
              aria-label="เลือกรายวิชา"
              style={{
                position:'absolute', left:0, right:0, top:'calc(100% + 6px)', zIndex:45,
                background:'#fff', border:'1px solid var(--line)', borderRadius:12,
                padding:5, boxShadow:'0 14px 32px rgba(27,30,37,0.14)',
                maxHeight:260, overflowY:'auto',
              }}
            >
              {courses.length === 0 ? (
                <div style={{ padding:'8px 10px', fontSize:12, color:'var(--muted)' }}>กำลังโหลดรายวิชา…</div>
              ) : courses.map((c) => {
                const cid = c.code || c.id
                const active = cid.toUpperCase() === selectedCourseId.toUpperCase()
                return (
                  <button
                    key={c.id || cid}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      setSelectedCourseId(cid)
                      setCourseMenuOpen(false)
                      onToast(`สลับไปรายวิชา ${cid}`)
                    }}
                    style={{
                      width:'100%', textAlign:'left', display:'flex', alignItems:'center', justifyContent:'space-between', gap:8,
                      padding:'8px 10px', borderRadius:8, fontSize:12, fontWeight: active ? 700 : 600,
                      background: active ? '#FFF3EA' : 'transparent',
                      color: active ? 'var(--orange-600)' : 'var(--text)',
                      cursor:'pointer',
                    }}
                  >
                    <span style={{ minWidth:0, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                      {cid}{c.title ? ` · ${c.title}` : ''}
                    </span>
                    {active && <IconCheck size={13}/>}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <nav className="sidebar__nav">
          {groups.map((group) => (
            <div className="sidebar__group" key={group.label}>
              <div className="sidebar__group-label">{group.label}</div>
              {group.items.map((item) => {
                const active = isActive(item)
                return (
                  <button
                    key={item.key}
                    type="button"
                    className={`nav-item ${active ? 'active' : ''}`}
                    onClick={() => go(item)}
                    aria-current={active ? 'page' : undefined}
                  >
                    <span className="nav-item__icon"><item.Icon size={17}/></span>
                    <span className="nav-item__label">{item.label}</span>
                    {item.count !== undefined && <span className="nav-item__count">{item.count}</span>}
                  </button>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar__spacer" />

        <button
          type="button"
          className="sidebar__ai"
          style={{ width:'100%', textAlign:'left', cursor:'pointer' }}
          onClick={() => setGeminiModalOpen(true)}
          title="ตั้งค่า Gemini API Key"
        >
          <span className="sidebar__ai-mark"><IconBotSmall size={24}/></span>
          <span className="sidebar__ai-text">
            <strong>AI Assistant</strong>
            <small>{aiConfigured ? `Gemini Live · ${aiModel}` : 'Local Fallback · ตั้งค่า Key'}</small>
          </span>
          <span className="sidebar__online" style={{ color: aiConfigured ? 'var(--green)' : '#B45309' }}>
            <i style={{ background: aiConfigured ? 'var(--green)' : '#F59E0B', boxShadow: aiConfigured ? '0 0 0 3px rgba(14,159,107,.12)' : '0 0 0 3px rgba(245,158,11,.15)' }}/>
            {aiConfigured ? 'Live' : 'Setup'}
          </span>
        </button>
      </aside>
      {open && <div className="drawer" onClick={onClose} />}

      <GeminiKeyModal
        open={geminiModalOpen}
        onClose={() => setGeminiModalOpen(false)}
        isInstructor
        onSaved={() => {
          fetchAiStatus()
          onToast('อัปเดตการตั้งค่า Gemini AI แล้ว')
        }}
      />
    </>
  )
}
