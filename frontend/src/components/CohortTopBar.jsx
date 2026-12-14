import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate } from 'react-router-dom'
import { IconBell, IconMenu, IconX, IconChevronDown, IconSearch, IconCheckCircle, IconFileText, IconArrowRight } from './Icons.jsx'
import UserMenu from './UserMenu.jsx'
import { getNotifications, markNotificationsRead } from '../lib/potApi.js'

/* Instructor-side top bar, shared by every instructor screen.
   The sidebar owns the brand, so the bar leads with the page title; the
   course / assignment pills carry the context that changes per screen. */
const PAGES = {
  '/dashboard':      { crumb:'Cohort',              title:'Cohort Dashboard' },
  '/assignments':    { crumb:'Teaching / Assignments', title:'Assignments' },
  '/assignments/new':{ crumb:'Assignments / New',   title:'Create Assignment' },
  '/analytics':      { crumb:'Cohort / Analytics',  title:'Analytics' },
  '/rubric':         { crumb:'Teaching / Rubric',   title:'Rubric Builder' },
  '/history':        { crumb:'Cohort / History',    title:'Course History' },
  '/integrity':      { crumb:'Library / Integrity', title:'Integrity Audit' },
}

function isUnread(n){
  if (n?.unread !== undefined) return Boolean(n.unread)
  if (n?.read !== undefined) return !n.read
  if (n?.isRead !== undefined) return !n.isRead
  if (n?.is_read !== undefined) return !n.is_read
  return false
}

function formatNotifTime(n){
  if (n?.time) return n.time
  const raw = n?.createdAt || n?.created_at
  if (!raw) return ''
  const d = new Date(raw)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString('th-TH', { month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' })
}

function Selects({
  courses,
  assignments,
  selectedCourseId,
  setSelectedCourseId,
  selectedAssignmentId,
  setSelectedAssignmentId,
  submitted,
  enrolled,
}){
  return (
    <>
      <div className="select-pill">
        <div className="select-pill__label">Course</div>
        <div className="select-pill__value" style={{ position:'relative' }}>
          <select
            aria-label="Course"
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            style={{
              appearance:'none', WebkitAppearance:'none', border:'none', background:'transparent',
              width:'100%', paddingRight:20, fontSize:'inherit', fontWeight:'inherit',
              color:'inherit', cursor:'pointer', outline:'none', textOverflow:'ellipsis',
            }}
          >
            {courses.length === 0 ? (
              <option value={selectedCourseId}>{selectedCourseId}</option>
            ) : (
              courses.map((c) => {
                const cid = c.code || c.id
                return (
                  <option key={c.id || cid} value={cid}>
                    {cid}{c.title ? ` · ${c.title}` : ''}
                  </option>
                )
              })
            )}
          </select>
          <span className="chev" style={{ pointerEvents:'none', position:'absolute', right:0 }}><IconChevronDown size={14}/></span>
        </div>
      </div>

      <div className="select-pill">
        <div className="select-pill__label">Assignment</div>
        <div className="select-pill__value" style={{ position:'relative' }}>
          <select
            aria-label="Assignment"
            value={selectedAssignmentId}
            disabled={assignments.length === 0}
            onChange={(e) => setSelectedAssignmentId(e.target.value)}
            style={{
              appearance:'none', WebkitAppearance:'none', border:'none', background:'transparent',
              width:'100%', paddingRight:20, fontSize:'inherit', fontWeight:'inherit',
              color: assignments.length === 0 ? 'var(--muted)' : 'inherit',
              cursor: assignments.length === 0 ? 'default' : 'pointer',
              outline:'none', textOverflow:'ellipsis',
            }}
          >
            {assignments.length === 0 ? (
              <option value="">ยังไม่มีการบ้านในวิชานี้</option>
            ) : (
              assignments.map((a) => (
                <option key={a.id} value={a.id}>
                  {(a.code || a.id.toUpperCase())} · {a.title}{(a.phase === 'draft' || a.status === 'draft') ? ' (Draft)' : ''}
                </option>
              ))
            )}
          </select>
          <span className="chev" style={{ pointerEvents:'none', position:'absolute', right:0 }}><IconChevronDown size={14}/></span>
        </div>
      </div>

      <div className="status-pill">
        <div className="status-pill__label">Submission Status</div>
        <div className="status-pill__value">
          <b style={{color:'#2563EB'}}>Submitted</b>{' '}
          <span style={{color:'var(--text)'}}>{submitted} / {enrolled}</span>
        </div>
      </div>
    </>
  )
}

export default function CohortTopBar({
  menuOpen = false,
  onToggleMenu = () => {},
  onToast = () => {},
  courses = [],
  assignments = [],
  selectedCourseId = 'CS211',
  setSelectedCourseId = () => {},
  selectedAssignmentId = 'a2',
  setSelectedAssignmentId = () => {},
  dashboardSummary = null,
}){
  const navigate = useNavigate()
  const barRef = useRef(null)
  const bellWrapRef = useRef(null)
  const bellBtnRef = useRef(null)
  const panelRef = useRef(null)
  const searchInputRef = useRef(null)
  const { pathname } = useLocation()

  const basePage = PAGES[pathname] || { crumb:'Instructor Console', title:'PoT' }
  const crumb = pathname === '/dashboard' ? `Cohort / ${selectedCourseId || 'CS211'}` : basePage.crumb

  const [notifs, setNotifs] = useState([])
  const [bellOpen, setBellOpen] = useState(false)
  const [panelBox, setPanelBox] = useState(null)

  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  const submitted = dashboardSummary?.stats?.submittedCount ?? dashboardSummary?.stats?.activeSubmissions ?? 0
  const enrolled = dashboardSummary?.stats?.enrolledCount ?? dashboardSummary?.stats?.totalStudents ?? 0

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await getNotifications()
      const list = Array.isArray(res) ? res : (res?.notifications || [])
      setNotifs(list)
    } catch {
      // ignore background fetch errors
    }
  }, [])

  useEffect(() => {
    fetchNotifications()
  }, [fetchNotifications])

  const unreadCount = useMemo(() => notifs.filter(isUnread).length, [notifs])

  const placePanel = useCallback(() => {
    const btn = bellBtnRef.current
    if (!btn) return
    const r = btn.getBoundingClientRect()
    const vw = document.documentElement.clientWidth
    const vh = window.innerHeight
    const width = Math.min(380, vw - 16)
    const top = r.bottom + 8
    setPanelBox({
      top,
      left: Math.max(8, Math.min(r.right - width, vw - width - 8)),
      width,
      maxHeight: Math.max(220, Math.min(460, vh - top - 12)),
    })
  }, [])

  useLayoutEffect(() => {
    if (!bellOpen) return undefined
    placePanel()
    window.addEventListener('resize', placePanel)
    window.addEventListener('scroll', placePanel, true)
    return () => {
      window.removeEventListener('resize', placePanel)
      window.removeEventListener('scroll', placePanel, true)
    }
  }, [bellOpen, placePanel])

  useEffect(() => {
    if (!bellOpen) return undefined
    const close = (e) => {
      const t = e.target
      if (bellWrapRef.current?.contains(t) || panelRef.current?.contains(t)) return
      setBellOpen(false)
    }
    const esc = (e) => {
      if (e.key === 'Escape') setBellOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', esc)
    }
  }, [bellOpen])

  useEffect(() => {
    if (!searchOpen) return undefined
    const id = setTimeout(() => searchInputRef.current?.focus(), 20)
    const esc = (e) => {
      if (e.key === 'Escape') setSearchOpen(false)
    }
    document.addEventListener('keydown', esc)
    return () => {
      clearTimeout(id)
      document.removeEventListener('keydown', esc)
    }
  }, [searchOpen])

  const handleToggleBell = () => {
    const next = !bellOpen
    setBellOpen(next)
    if (next) fetchNotifications()
  }

  const handleMarkAllRead = async () => {
    try {
      await markNotificationsRead()
      setNotifs((ns) => ns.map((n) => ({ ...n, unread: false, read: true, isRead: true, is_read: true })))
    } catch (err) {
      onToast(err?.message || 'อัปเดตการแจ้งเตือนไม่สำเร็จ')
    }
  }

  const handleMarkOneRead = async (n) => {
    if (!isUnread(n)) return
    try {
      await markNotificationsRead(n.id)
      setNotifs((ns) => ns.map((x) => x.id === n.id ? { ...x, unread: false, read: true, isRead: true, is_read: true } : x))
    } catch {
      // ignore
    }
  }

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const matchedAssignments = assignments.filter((a) => {
      if (!q) return true
      return (
        (a.code || '').toLowerCase().includes(q) ||
        (a.title || '').toLowerCase().includes(q) ||
        (a.topic || '').toLowerCase().includes(q)
      )
    }).slice(0, 6)

    const triage = dashboardSummary?.triage || {}
    const allStudents = [
      ...(triage.flagged || []).map((s) => ({ ...s, band: 'flagged' })),
      ...(triage.growth || []).map((s) => ({ ...s, band: 'growth' })),
      ...(triage.green || []).map((s) => ({ ...s, band: 'green' })),
    ]
    const matchedStudents = allStudents.filter((s) => {
      if (!q) return true
      return (
        (s.name || '').toLowerCase().includes(q) ||
        (s.studentId || s.id || '').toLowerCase().includes(q) ||
        (s.flag || '').toLowerCase().includes(q) ||
        (s.weak || '').toLowerCase().includes(q)
      )
    }).slice(0, 8)

    return { matchedAssignments, matchedStudents }
  }, [searchQuery, assignments, dashboardSummary])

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

  const selectProps = {
    courses,
    assignments,
    selectedCourseId,
    setSelectedCourseId,
    selectedAssignmentId,
    setSelectedAssignmentId,
    submitted,
    enrolled,
  }

  return (
    <>
      <header className="topbar" ref={barRef}>
        <div className="topbar__left">
          <button className="hamburger" aria-label="menu" onClick={onToggleMenu}>
            {menuOpen ? <IconX size={16}/> : <IconMenu size={16}/>}
          </button>
          <div className="topbar__title">
            <span className="topbar__crumb">{crumb}</span>
            <strong>{basePage.title}</strong>
          </div>
        </div>

        <div className="topbar__center"><Selects {...selectProps}/></div>

        <div className="topbar__right">
          <button
            className="icon-btn"
            onClick={() => { setSearchQuery(''); setSearchOpen(true) }}
            aria-label="search"
          >
            <span style={{color:'var(--text)'}}><IconSearch size={17}/></span>
          </button>

          <div ref={bellWrapRef} style={{ position:'relative' }}>
            <button
              ref={bellBtnRef}
              className="icon-btn"
              onClick={handleToggleBell}
              aria-label={`notifications (${unreadCount} unread)`}
              aria-expanded={bellOpen}
              aria-haspopup="dialog"
            >
              <span style={{color:'var(--text)'}}><IconBell size={17}/></span>
              {unreadCount > 0 && <span className="badge">{unreadCount}</span>}
            </button>

            {bellOpen && panelBox && createPortal(
              <div
                ref={panelRef}
                role="dialog"
                aria-label="Notifications"
                style={{
                  position:'fixed',
                  top: panelBox.top,
                  left: panelBox.left,
                  width: panelBox.width,
                  maxHeight: panelBox.maxHeight,
                  zIndex: 95,
                  background:'#fff',
                  border:'1px solid var(--line)',
                  borderRadius:16,
                  boxShadow:'0 18px 40px rgba(27,30,37,0.16)',
                  display:'flex',
                  flexDirection:'column',
                  overflow:'hidden',
                }}
              >
                <div style={{
                  display:'flex', alignItems:'center', justifyContent:'space-between',
                  padding:'12px 14px', borderBottom:'1px solid var(--line)', background:'#FFFBF5',
                }}>
                  <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                    <strong style={{ fontSize:13, fontWeight:800 }}>การแจ้งเตือน</strong>
                    <span style={{
                      fontSize:11, fontWeight:700, padding:'2px 8px', borderRadius:999,
                      background: unreadCount > 0 ? '#FFF3EA' : '#F3F4F6',
                      color: unreadCount > 0 ? 'var(--orange-600)' : 'var(--muted)',
                    }}>
                      {unreadCount > 0 ? `${unreadCount} ใหม่` : 'อ่านครบแล้ว'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    disabled={unreadCount === 0}
                    style={{
                      fontSize:11.5, fontWeight:700,
                      color: unreadCount > 0 ? 'var(--orange-600)' : 'var(--muted2)',
                      cursor: unreadCount > 0 ? 'pointer' : 'default',
                    }}
                  >
                    อ่านทั้งหมด
                  </button>
                </div>

                <div style={{ overflowY:'auto', flex:1 }}>
                  {notifs.length === 0 ? (
                    <div style={{ padding:'24px 16px', textAlign:'center', color:'var(--muted)', fontSize:12.5 }}>
                      ยังไม่มีการแจ้งเตือนในขณะนี้
                    </div>
                  ) : (
                    notifs.map((n) => {
                      const unread = isUnread(n)
                      const body = n.desc || n.message || n.body || ''
                      const timeText = formatNotifTime(n)
                      return (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => handleMarkOneRead(n)}
                          style={{
                            width:'100%', textAlign:'left', display:'flex', gap:10, alignItems:'flex-start',
                            padding:'11px 14px', borderBottom:'1px solid var(--line)',
                            background: unread ? '#FFF9F4' : '#fff',
                            cursor: unread ? 'pointer' : 'default',
                          }}
                        >
                          <span style={{
                            width:24, height:24, borderRadius:999, flexShrink:0, marginTop:2,
                            display:'grid', placeItems:'center',
                            background: unread ? '#FFE8D6' : '#F3F4F6',
                            color: unread ? 'var(--orange-600)' : 'var(--muted)',
                          }}>
                            <IconCheckCircle size={13}/>
                          </span>
                          <span style={{ flex:1, minWidth:0 }}>
                            <span style={{ display:'block', fontSize:12.5, fontWeight:700, color:'var(--text)' }}>
                              {n.title || 'แจ้งเตือนระบบ'}
                            </span>
                            {body && (
                              <span style={{ display:'block', fontSize:11.5, color:'var(--muted)', marginTop:2, lineHeight:1.4 }}>
                                {body}
                              </span>
                            )}
                            {timeText && (
                              <span style={{ display:'block', fontSize:10.5, color:'var(--muted2)', marginTop:3 }}>
                                {timeText}
                              </span>
                            )}
                          </span>
                          {unread && (
                            <span style={{
                              width:7, height:7, borderRadius:999, background:'var(--orange-500)',
                              flexShrink:0, marginTop:6,
                            }}/>
                          )}
                        </button>
                      )
                    })
                  )}
                </div>

                <div style={{
                  display:'flex', justifyContent:'flex-end', padding:'8px 14px',
                  borderTop:'1px solid var(--line)', background:'#fff',
                }}>
                  <button
                    type="button"
                    onClick={() => setBellOpen(false)}
                    style={{ fontSize:12, fontWeight:700, color:'var(--muted)' }}
                  >
                    ปิด
                  </button>
                </div>
              </div>,
              document.body
            )}
          </div>

          <UserMenu variant="instructor" />
        </div>
      </header>

      <div className="mobile-top-selects"><Selects {...selectProps}/></div>

      {searchOpen && createPortal(
        <div className="bam-root" role="dialog" aria-modal="true" aria-label="Quick Search">
          <div className="bam-overlay" onClick={() => setSearchOpen(false)} />
          <div className="bam-panel" style={{ width:'min(560px, 100%)' }}>
            <header className="bam-head" style={{ alignItems:'center' }}>
              <span className="bam-head__icon"><IconSearch size={16}/></span>
              <input
                ref={searchInputRef}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`ค้นหาการบ้านหรือนักศึกษาใน ${selectedCourseId}…`}
                style={{
                  flex:1, border:'none', outline:'none', background:'transparent',
                  fontSize:14, fontWeight:600, color:'var(--text)', minWidth:0,
                }}
              />
              <button className="bam-close" onClick={() => setSearchOpen(false)} aria-label="Close"><IconX size={18}/></button>
            </header>

            <div className="bam-body" style={{ maxHeight:'60vh' }}>
              <div>
                <div style={{ fontSize:11, fontWeight:800, color:'var(--muted)', textTransform:'uppercase', letterSpacing:'.05em', marginBottom:6 }}>
                  Assignments in {selectedCourseId} ({searchResults.matchedAssignments.length})
                </div>
                {searchResults.matchedAssignments.length === 0 ? (
                  <div style={{ fontSize:12, color:'var(--muted)', padding:'6px 0' }}>ไม่พบการบ้านที่ตรงกัน</div>
                ) : (
                  <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                    {searchResults.matchedAssignments.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        className="bam-item"
                        style={{ flexDirection:'row', alignItems:'center', textAlign:'left', cursor:'pointer' }}
                        onClick={() => {
                          setSelectedAssignmentId(a.id)
                          setSearchOpen(false)
                          navigate('/dashboard')
                        }}
                      >
                        <IconFileText size={14} style={{ color:'var(--orange-600)', flexShrink:0 }}/>
                        <div style={{ flex:1, minWidth:0 }}>
                          <strong style={{ fontSize:12.5 }}>{a.code || a.id.toUpperCase()} · {a.title}</strong>
                          <small style={{ display:'block', fontSize:11, color:'var(--muted)' }}>{a.topic || 'General'} · {a.phase}</small>
                        </div>
                        <IconArrowRight size={13} style={{ color:'var(--muted)' }}/>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div style={{ fontSize:11, fontWeight:800, color:'var(--muted)', textTransform:'uppercase', letterSpacing:'.05em', marginBottom:6 }}>
                  Students in current assignment ({searchResults.matchedStudents.length})
                </div>
                {searchResults.matchedStudents.length === 0 ? (
                  <div style={{ fontSize:12, color:'var(--muted)', padding:'6px 0' }}>ไม่พบนักศึกษาที่ตรงกัน</div>
                ) : (
                  <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                    {searchResults.matchedStudents.map((s) => {
                      const bandTone = s.band === 'green' ? 'var(--green)' : s.band === 'flagged' ? '#E53E3E' : 'var(--orange-600)'
                      return (
                        <button
                          key={s.userId || s.id}
                          type="button"
                          className="bam-item"
                          style={{ flexDirection:'row', alignItems:'center', textAlign:'left', cursor:'pointer' }}
                          onClick={() => {
                            setSearchOpen(false)
                            navigate('/dashboard')
                            onToast(`พบ ${s.name} (Depth ${s.depth ?? 0})`)
                          }}
                        >
                          <div style={{ flex:1, minWidth:0 }}>
                            <strong style={{ fontSize:12.5 }}>{s.name} <span style={{ fontWeight:500, color:'var(--muted)' }}>({s.studentId || s.id})</span></strong>
                            <small style={{ display:'block', fontSize:11, color:'var(--muted)' }}>
                              Depth {s.depth ?? 0} · Effort {s.effort ?? 0}{s.flag ? ` · ${s.flag}` : ''}
                            </small>
                          </div>
                          <span style={{ fontSize:10.5, fontWeight:800, color: bandTone, textTransform:'uppercase' }}>{s.band}</span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
