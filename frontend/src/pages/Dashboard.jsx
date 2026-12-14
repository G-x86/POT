import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import {
  IconChevronDown, IconDownload, IconPlus, IconRefresh,
  IconCheck, IconTrendingUp, IconAlertTriangle, IconSparkles,
  IconGraduationCap, IconClock, IconMessageCircle, IconFlag,
  IconCheckCircle, IconArrowRight, IconChevronRight, IconStar,
  IconClipboardList, IconCalendar, IconSearch, IconX, IconBrain,
  IconFileText, IconLayers2,
} from '../components/Icons.jsx'
import ThoughtProcessModal from '../components/ThoughtProcessModal.jsx'
import BatchActionModal from '../components/BatchActionModal.jsx'
import { useAuth } from '../features/auth/AuthProvider.jsx'
import {
  getInstructorDashboard,
  batchApproveSubmissions,
  exportGradebookCsv,
} from '../lib/potApi.js'
import './Dashboard.css'

const AVATAR_TONES = [
  { bg: '#FFF3EA', color: '#C93C0D', bd: '#FFD9BE' },
  { bg: '#EAF7F0', color: '#0B7F55', bd: '#C6E9D9' },
  { bg: '#EEF5FF', color: '#1D4ED8', bd: '#BFDBFE' },
  { bg: '#F5F3FF', color: '#6D28D9', bd: '#DDD6FE' },
]

const INSIGHT_COLORS = ['#F0531C', '#F59E0B', '#2563EB', '#0D8A5D']

const RADAR_STATUS_STYLE = {
  in_flow: { label: 'In Flow', bg: '#EEF5FF', color: '#1D4ED8', bd: '#C5DCFE' },
  friction: { label: 'Friction', bg: '#FFF6EC', color: '#C65D00', bd: '#FEDCB8' },
  breakthrough: { label: 'Breakthrough', bg: '#ECF9F3', color: '#0D8A5D', bd: '#BCE8D6' },
}

const PHASE_META = {
  open: { label: 'เปิดรับงาน', tone: 'open' },
  closed: { label: 'ปิดรับแล้ว', tone: 'closed' },
  returned: { label: 'คืนผลแล้ว', tone: 'returned' },
  draft: { label: 'ฉบับร่าง', tone: 'draft' },
  scheduled: { label: 'กำหนดเปิด', tone: 'draft' },
}

function getPhaseInfo(asg) {
  const key = String(asg?.phase || asg?.status || 'open').toLowerCase()
  return PHASE_META[key] || { label: key, tone: 'draft' }
}

function initialsOf(name) {
  const parts = String(name || 'S').trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return (parts[0] || 'S').slice(0, 2).toUpperCase()
}

function AvatarBadge({ name }) {
  const tone = AVATAR_TONES[(String(name || 'S').charCodeAt(0)) % AVATAR_TONES.length]
  return (
    <span
      className="db-avatar"
      aria-hidden="true"
      style={{ background: tone.bg, color: tone.color, borderColor: tone.bd }}
    >
      {initialsOf(name)}
    </span>
  )
}

function getWsUrl() {
  const apiUrl = import.meta.env.VITE_API_URL
  if (apiUrl && /^https?:\/\//i.test(apiUrl)) {
    const u = new URL(apiUrl)
    const proto = u.protocol === 'https:' ? 'wss:' : 'ws:'
    return `${proto}//${u.host}/ws`
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${proto}//${window.location.host}/ws`
}

function CohortDonut({ greenCount, growthCount, flaggedCount, total }) {
  const r = 46
  const circ = 2 * Math.PI * r
  const safeTotal = total > 0 ? total : 1
  const greenLen = total > 0 ? (greenCount / safeTotal) * circ : 0
  const growthLen = total > 0 ? (growthCount / safeTotal) * circ : 0
  const flaggedLen = total > 0 ? (flaggedCount / safeTotal) * circ : 0

  return (
    <div className="db-donut-wrap">
      <svg className="db-donut-svg" viewBox="0 0 120 120" aria-hidden="true">
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="#EFEBE4"
          strokeWidth="12"
        />
        {total > 0 && greenLen > 0 && (
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            stroke="#0D8A5D"
            strokeWidth="12"
            strokeDasharray={`${greenLen} ${circ}`}
            strokeDashoffset={0}
          />
        )}
        {total > 0 && growthLen > 0 && (
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            stroke="#FF6B11"
            strokeWidth="12"
            strokeDasharray={`${growthLen} ${circ}`}
            strokeDashoffset={-greenLen}
          />
        )}
        {total > 0 && flaggedLen > 0 && (
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            stroke="#E03131"
            strokeWidth="12"
            strokeDasharray={`${flaggedLen} ${circ}`}
            strokeDashoffset={-(greenLen + growthLen)}
          />
        )}
      </svg>
      <div className="db-donut-center">
        <strong>{total}</strong>
        <span>ส่งแล้ว</span>
      </div>
    </div>
  )
}

function StudentCard({
  student,
  band,
  onInspect,
  selectable = false,
  checked = false,
  onTogglePick,
  sentLabel = '',
}) {
  const sid = student.studentId || student.id
  const effort = Number(student.effort ?? 0)
  const depth = Number(student.depth ?? 0)
  const barColor = band === 'green' ? 'var(--db-green)' : band === 'flagged' ? 'var(--db-flagged-bar)' : 'var(--db-growth-bar)'

  return (
    <article className="db-student">
      <div className="db-student__top">
        {selectable && (
          <input
            type="checkbox"
            className="pick-box"
            checked={checked}
            aria-label={`เลือก ${student.name}`}
            onChange={onTogglePick}
          />
        )}
        <AvatarBadge name={student.name} />
        <div className="db-student__who">
          <h3 className="db-student__name">
            <button
              type="button"
              className="db-student__trigger"
              onClick={() => onInspect(student)}
            >
              {student.name}
            </button>
          </h3>
          <div className="db-student__id">{sid}</div>
        </div>
      </div>

      <div className="db-student__badges">
        {band === 'green' && (
          <span className="db-tag db-tag--green">
            {student.tag || (student.status === 'approved' || student.status === 'graded' ? 'Approved' : 'Rubric Complete')}
          </span>
        )}
        {band === 'growth' && (
          <span className="db-tag db-tag--growth">
            <IconStar size={10} /> {student.tag || 'Improved'}
          </span>
        )}
        {band === 'flagged' && (
          <span className="db-tag db-tag--flagged" title={student.flag || 'Review Needed'}>
            <IconAlertTriangle size={11} /> {student.flag || 'Review Needed'}
          </span>
        )}
        {sentLabel ? (
          <span className="sent-badge"><IconCheck size={9} /> {sentLabel}</span>
        ) : student.extra ? (
          <span className="db-student__extra">{student.extra}</span>
        ) : null}
      </div>

      <div className="db-student__meters">
        <div>
          <div className="db-meter__row">
            <span>Effort</span>
            <strong>{effort}</strong>
          </div>
          <div className="db-meter__track">
            <i style={{ width: `${Math.min(100, Math.max(0, effort))}%`, background: barColor }} />
          </div>
        </div>
        <div>
          <div className="db-meter__row">
            <span>Depth</span>
            <strong style={band === 'flagged' ? { color: 'var(--db-flagged)' } : undefined}>{depth}</strong>
          </div>
          <div className="db-meter__track">
            <i style={{ width: `${Math.min(100, Math.max(0, depth))}%`, background: barColor }} />
          </div>
        </div>
      </div>

      <div className="db-student__foot">
        <span className="db-student__cta" aria-hidden="true">
          ดูขั้นตอนการคิด <IconArrowRight size={12} />
        </span>
      </div>
    </article>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const outlet = useOutletContext() || {}
  const {
    selectedCourseId = 'CS211',
    selectedAssignmentId = '',
    setSelectedAssignmentId = () => {},
    courseAssignments = [],
    courses = [],
    refreshDashboardSummary,
  } = outlet

  const [showToast, setShowToast] = useState('')
  const toastTimer = useRef(null)
  const railRef = useRef(null)
  const tabRefs = useRef({})

  const [loading, setLoading] = useState(true)
  const [approvingBand, setApprovingBand] = useState(null)
  const [exporting, setExporting] = useState(false)
  const [data, setData] = useState(null)

  const [modalOpen, setModalOpen] = useState(false)
  const [selectedStudent, setSelectedStudent] = useState(null)

  const [expanded, setExpanded] = useState({ green: false, growth: false, flagged: false })
  const [bandFilter, setBandFilter] = useState('all')
  const [studentQuery, setStudentQuery] = useState('')

  // Flagged-column batch actions
  const [picked, setPicked] = useState([])
  const [batchMode, setBatchMode] = useState(null)
  const [sentTo, setSentTo] = useState({})

  // Live WebSocket classroom radar
  const [radar, setRadar] = useState({
    students: [],
    onlineCount: 0,
    frictionCount: 0,
    breakthroughCount: 0,
  })

  const toast = useCallback((msg) => {
    setShowToast(msg)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setShowToast(''), 2400)
  }, [])

  useEffect(() => () => clearTimeout(toastTimer.current), [])

  const orderedAssignments = useMemo(() => {
    return [...courseAssignments].sort((a, b) => {
      const sa = Number.isFinite(Number(a.sortOrder)) ? Number(a.sortOrder) : 999
      const sb = Number.isFinite(Number(b.sortOrder)) ? Number(b.sortOrder) : 999
      if (sa !== sb) return sa - sb
      return (a.dueTs || 0) - (b.dueTs || 0)
    })
  }, [courseAssignments])

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getInstructorDashboard({
        courseId: selectedCourseId,
        assignmentId: selectedAssignmentId || undefined,
      })
      setData(res)
      refreshDashboardSummary?.(selectedAssignmentId, selectedCourseId)
    } catch (err) {
      toast(err?.message || 'โหลดข้อมูล Cohort Dashboard ไม่สำเร็จ')
    } finally {
      setLoading(false)
    }
  }, [selectedCourseId, selectedAssignmentId, refreshDashboardSummary, toast])

  useEffect(() => {
    setPicked([])
    setSentTo({})
    setExpanded({ green: false, growth: false, flagged: false })
    setBandFilter('all')
    setStudentQuery('')
    loadDashboard()
  }, [loadDashboard])

  useEffect(() => {
    const activeTab = tabRefs.current[selectedAssignmentId]
    if (activeTab && typeof activeTab.scrollIntoView === 'function') {
      activeTab.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
  }, [selectedAssignmentId, orderedAssignments.length])

  useEffect(() => {
    let ws = null
    let closedByUser = false
    try {
      ws = new WebSocket(getWsUrl())
      ws.onopen = () => {
        ws.send(JSON.stringify({
          type: 'REGISTER_CLIENT',
          userId: user?.id || 'instructor',
          name: user?.name || 'Instructor',
          role: 'instructor',
          assignmentId: selectedAssignmentId || '',
        }))
      }
      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data)
          if (msg.type === 'RADAR_UPDATE') {
            setRadar({
              students: Array.isArray(msg.students) ? msg.students : [],
              onlineCount: Number(msg.onlineCount) || 0,
              frictionCount: Number(msg.frictionCount) || 0,
              breakthroughCount: Number(msg.breakthroughCount) || 0,
            })
          }
        } catch {
          // ignore malformed frames
        }
      }
    } catch {
      // ignore WS failure if offline
    }
    return () => {
      closedByUser = true
      if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
        if (closedByUser) ws.close()
      }
    }
  }, [user?.id, user?.name, selectedAssignmentId])

  const openThought = (s) => {
    setSelectedStudent(s)
    setModalOpen(true)
  }

  const currentCourse = useMemo(
    () => courses.find((c) => (c.code || c.id || '').toUpperCase() === selectedCourseId.toUpperCase()) || null,
    [courses, selectedCourseId]
  )

  const selectedFromList = useMemo(
    () => orderedAssignments.find((a) => a.id === selectedAssignmentId) || null,
    [orderedAssignments, selectedAssignmentId]
  )

  const assignmentMeta = useMemo(() => {
    if (data?.assignment && selectedFromList && data.assignment.id === selectedFromList.id) {
      return { ...selectedFromList, ...data.assignment }
    }
    return data?.assignment || selectedFromList || null
  }, [data?.assignment, selectedFromList])

  const handleSelectAssignment = useCallback((aid) => {
    if (!aid || aid === selectedAssignmentId) return
    setSelectedAssignmentId(aid)
  }, [selectedAssignmentId, setSelectedAssignmentId])

  const handleTabKeyDown = (e, idx) => {
    if (!orderedAssignments.length) return
    let nextIdx = null
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % orderedAssignments.length
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + orderedAssignments.length) % orderedAssignments.length
    else if (e.key === 'Home') nextIdx = 0
    else if (e.key === 'End') nextIdx = orderedAssignments.length - 1
    if (nextIdx !== null) {
      e.preventDefault()
      const nextId = orderedAssignments[nextIdx]?.id
      if (nextId) tabRefs.current[nextId]?.focus()
    }
  }

  const stats = data?.stats || {}
  const avgDepth = Number(stats.avgDepth ?? stats.averageDepth ?? 0)
  const submittedCount = Number(stats.submittedCount ?? stats.activeSubmissions ?? 0)
  const enrolledCount = Number(stats.enrolledCount ?? stats.totalStudents ?? currentCourse?.seatsTaken ?? 0)
  const needsReviewCount = Number(stats.needsReviewCount ?? 0)
  const medianIterations = Number(stats.medianIterations ?? 0)
  const questionsAsked = Number(stats.questionsAsked ?? 0)
  const frictionPoints = Number(stats.frictionPoints ?? 0)
  const resolutionRate = Number(stats.resolutionRate ?? 0)

  const submitPct = enrolledCount > 0 ? ((submittedCount / enrolledCount) * 100).toFixed(1) : '0.0'
  const reviewPct = enrolledCount > 0 ? Math.round((needsReviewCount / enrolledCount) * 100) : 0

  const triage = data?.triage || {}
  const studentsGreen = Array.isArray(triage.green) ? triage.green : []
  const studentsGrowth = Array.isArray(triage.growth) ? triage.growth : []
  const studentsFlagged = Array.isArray(triage.flagged) ? triage.flagged : []

  const normalizedQuery = studentQuery.trim().toLowerCase()
  const filterStudentList = useCallback((list) => {
    if (!normalizedQuery) return list
    return list.filter((s) => (
      (s.name || '').toLowerCase().includes(normalizedQuery) ||
      (s.studentId || s.id || '').toLowerCase().includes(normalizedQuery) ||
      (s.flag || '').toLowerCase().includes(normalizedQuery) ||
      (s.weak || '').toLowerCase().includes(normalizedQuery) ||
      (s.tag || '').toLowerCase().includes(normalizedQuery)
    ))
  }, [normalizedQuery])

  const filteredGreen = useMemo(() => filterStudentList(studentsGreen), [filterStudentList, studentsGreen])
  const filteredGrowth = useMemo(() => filterStudentList(studentsGrowth), [filterStudentList, studentsGrowth])
  const filteredFlagged = useMemo(() => filterStudentList(studentsFlagged), [filterStudentList, studentsFlagged])

  const dist = data?.distribution || {}
  const greenCount = Number(dist.green ?? studentsGreen.length)
  const growthCount = Number(dist.growth ?? studentsGrowth.length)
  const flaggedCount = Number(dist.flagged ?? studentsFlagged.length)
  const distTotal = greenCount + growthCount + flaggedCount

  const greenPct = distTotal > 0 ? ((greenCount / distTotal) * 100).toFixed(1) : '0.0'
  const growthPct = distTotal > 0 ? ((growthCount / distTotal) * 100).toFixed(1) : '0.0'
  const flaggedPct = distTotal > 0 ? ((flaggedCount / distTotal) * 100).toFixed(1) : '0.0'

  const conceptInsights = useMemo(() => {
    const ci = data?.conceptInsights
    const raw = Array.isArray(ci?.items) ? ci.items : (Array.isArray(ci) ? ci : [])
    return raw.map((c, idx) => ({
      label: c.label || c.concept || c.name || 'General',
      pct: Number(c.percent ?? c.percentage ?? c.pct ?? c.rate ?? 0),
      color: c.color || INSIGHT_COLORS[idx % INSIGHT_COLORS.length],
    }))
  }, [data?.conceptInsights])

  const topInsight = useMemo(() => {
    if (conceptInsights.length > 0) return conceptInsights[0]
    const ci = data?.conceptInsights
    if (ci && !Array.isArray(ci) && ci.topPercent > 0) {
      return { label: ci.topTopic || 'General', pct: Number(ci.topPercent) || 0 }
    }
    return null
  }, [conceptInsights, data?.conceptInsights])

  const flaggedKey = (s) => s.userId || s.id
  const allPicked = filteredFlagged.length > 0 && filteredFlagged.every((s) => picked.includes(flaggedKey(s)))
  const togglePick = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))
  const toggleAll = () => {
    const visibleKeys = filteredFlagged.map(flaggedKey)
    if (allPicked) {
      setPicked((prev) => prev.filter((id) => !visibleKeys.includes(id)))
    } else {
      setPicked((prev) => Array.from(new Set([...prev, ...visibleKeys])))
    }
  }
  const pickedStudents = studentsFlagged.filter((s) => picked.includes(flaggedKey(s)))

  const handleBatchSuccess = (items) => {
    const label = batchMode === 'remedial' ? 'Remedial sent' : 'Defense booked'
    setSentTo((m) => ({ ...m, ...Object.fromEntries(items.map((i) => [i.userId || i.id, label])) }))
    toast(batchMode === 'remedial'
      ? `ส่ง Remedial Quest ให้นักศึกษา ${items.length} คนแล้ว`
      : `ส่งคำเชิญ Oral Defense ให้นักศึกษา ${items.length} คนแล้ว`)
    setBatchMode(null)
    setPicked([])
    loadDashboard()
  }

  const handleBatchApprove = async (band) => {
    const targetAid = assignmentMeta?.id || selectedAssignmentId
    if (!targetAid || approvingBand) return
    setApprovingBand(band)
    try {
      const res = await batchApproveSubmissions({ assignmentId: targetAid, band })
      const count = res?.updatedCount ?? res?.count ?? (band === 'green' ? greenCount : growthCount)
      toast(band === 'green'
        ? `อนุมัติคะแนนกลุ่ม Green Pass จำนวน ${count} คนแล้ว`
        : `อนุมัติคะแนนแนะนำกลุ่ม Growth จำนวน ${count} คนแล้ว`)
      await loadDashboard()
    } catch (err) {
      toast(err?.message || 'อนุมัติคะแนนแบบกลุ่มไม่สำเร็จ')
    } finally {
      setApprovingBand(null)
    }
  }

  const handleExportCsv = async () => {
    if (exporting) return
    setExporting(true)
    try {
      await exportGradebookCsv({ courseId: selectedCourseId })
      toast(`ส่งออกรายงานเกรด ${selectedCourseId} เป็น CSV แล้ว`)
    } catch (err) {
      toast(err?.message || 'ส่งออกไฟล์เกรดไม่สำเร็จ')
    } finally {
      setExporting(false)
    }
  }

  const singleMode = bandFilter !== 'all'
  const visibleGreen = (singleMode || expanded.green) ? filteredGreen : filteredGreen.slice(0, 3)
  const visibleGrowth = (singleMode || expanded.growth) ? filteredGrowth : filteredGrowth.slice(0, 3)
  const visibleFlagged = (singleMode || expanded.flagged) ? filteredFlagged : filteredFlagged.slice(0, 3)

  const courseLabel = selectedCourseId || assignmentMeta?.courseId || 'CS211'
  const asgCode = assignmentMeta?.code || (selectedAssignmentId ? selectedAssignmentId.toUpperCase() : '')
  const asgTitle = assignmentMeta?.title || 'ภาพรวมการคิดของชั้นเรียน'
  const phaseInfo = getPhaseInfo(assignmentMeta)
  const isEmptyCourse = !loading && !assignmentMeta && orderedAssignments.length === 0

  const inFlowCount = Math.max(0, radar.onlineCount - radar.frictionCount - radar.breakthroughCount)

  return (
    <>
      <main className="db-main">
        {/* Assignment Command Hero + Integrated Selector */}
        <section className="db-hero" aria-label="ภาพรวมและตัวเลือกการบ้าน">
          {loading && <div className="db-hero__loader" aria-hidden="true" />}

          <div className="db-hero__top">
            <div className="db-hero__identity">
              <div className="db-hero__crumbs">
                <span className="db-course-pill">
                  <strong>{courseLabel}</strong>
                  {currentCourse?.title ? ` · ${currentCourse.title}` : ''}
                </span>
                {assignmentMeta && (
                  <span className={`db-phase-badge db-phase-badge--${phaseInfo.tone}`}>
                    <span className={`db-phase-dot db-phase-dot--${phaseInfo.tone}`} />
                    {phaseInfo.label}
                  </span>
                )}
              </div>

              <div className="db-hero__title-row">
                {asgCode && <span className="db-asg-badge">{asgCode}</span>}
                <h1 className="db-hero__title">{asgTitle}</h1>
              </div>

              <div className="db-hero__meta">
                {assignmentMeta?.due && (
                  <span className="db-hero__meta-item">
                    <IconCalendar size={13} /> กำหนดส่ง <strong>{assignmentMeta.due}</strong>
                  </span>
                )}
                {assignmentMeta?.topic && (
                  <span className="db-hero__meta-item">
                    <IconLayers2 size={13} /> หัวข้อ <strong>{assignmentMeta.topic}</strong>
                  </span>
                )}
                {Number.isFinite(Number(assignmentMeta?.questionCount)) && (
                  <span className="db-hero__meta-item">
                    <IconMessageCircle size={13} /> คลังคำถาม <strong>{assignmentMeta.questionCount} ข้อ</strong>
                  </span>
                )}
                <span className="db-hero__meta-item">
                  ส่งแล้ว <strong>{submittedCount} / {enrolledCount} คน</strong>
                </span>
              </div>
            </div>

            <div className="db-hero__actions">
              <button type="button" className="db-btn db-btn--primary" onClick={() => navigate('/assignments/new')}>
                <IconPlus size={14} /> สร้างการบ้านใหม่
              </button>
              <button type="button" className="db-btn" onClick={handleExportCsv} disabled={exporting || isEmptyCourse}>
                <IconDownload size={14} /> {exporting ? 'กำลังส่งออก…' : 'ส่งออก CSV'}
              </button>
              <button
                type="button"
                className="db-btn db-btn--icon"
                onClick={loadDashboard}
                aria-label="รีเฟรชข้อมูลแดชบอร์ด"
                title="รีเฟรชข้อมูล"
              >
                <IconRefresh size={15} />
              </button>
            </div>
          </div>

          {orderedAssignments.length > 0 && (
            <div className="db-selector">
              <div className="db-selector__head">
                <div className="db-selector__label">
                  <IconFileText size={14} />
                  <span>เลือกการบ้านที่ต้องการดูผล</span>
                  <span className="db-selector__count">{orderedAssignments.length} งาน</span>
                </div>
              </div>

              <div className="db-selector__controls">
                <div
                  ref={railRef}
                  className="db-asg-rail"
                  role="tablist"
                  aria-label={`เลือกการบ้านในวิชา ${courseLabel}`}
                >
                  {orderedAssignments.map((a, idx) => {
                    const active = a.id === (assignmentMeta?.id || selectedAssignmentId)
                    const p = getPhaseInfo(a)
                    const code = a.code || String(a.id || '').toUpperCase()
                    return (
                      <button
                        key={a.id}
                        ref={(el) => { tabRefs.current[a.id] = el }}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        className="db-asg-tab"
                        onClick={() => handleSelectAssignment(a.id)}
                        onKeyDown={(e) => handleTabKeyDown(e, idx)}
                      >
                        <span className={`db-phase-dot db-phase-dot--${p.tone}`} title={p.label} />
                        <span className="db-asg-tab__code">{code}</span>
                        <span className="db-asg-tab__title">{a.title}</span>
                        {a.due && <span className="db-asg-tab__due">· {a.due}</span>}
                      </button>
                    )
                  })}
                </div>

                <div className="db-asg-select-wrap">
                  <label htmlFor="db-asg-jump" className="db-sr-only">
                    เลือกการบ้านจากรายการด่วน
                  </label>
                  <select
                    id="db-asg-jump"
                    name="assignment"
                    className="db-asg-select"
                    value={assignmentMeta?.id || selectedAssignmentId || ''}
                    onChange={(e) => handleSelectAssignment(e.target.value)}
                  >
                    {orderedAssignments.map((a) => {
                      const code = a.code || String(a.id || '').toUpperCase()
                      const p = getPhaseInfo(a)
                      return (
                        <option key={a.id} value={a.id}>
                          {code} · {a.title} ({p.label})
                        </option>
                      )
                    })}
                  </select>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Live Classroom Radar */}
        <section className="db-radar" aria-label="สถานะนักศึกษาออนไลน์แบบเรียลไทม์">
          <div className="db-radar__lead">
            <span className={`db-radar__pulse ${radar.onlineCount > 0 ? 'is-live' : ''}`} />
            <strong>Live Classroom Radar</strong>
            <span className="db-radar__online">{radar.onlineCount} ออนไลน์</span>
          </div>

          <div className="db-radar__metrics">
            <span className="db-state-chip db-state-chip--flow">In Flow · {inFlowCount}</span>
            <span className="db-state-chip db-state-chip--friction">Friction · {radar.frictionCount}</span>
            <span className="db-state-chip db-state-chip--breakthrough">Breakthrough · {radar.breakthroughCount}</span>
          </div>

          <div className="db-radar__feed">
            {radar.students.length === 0 ? (
              <span className="db-radar__idle">รอสัญญาณนักศึกษาออนไลน์จาก Thought Canvas…</span>
            ) : radar.students.slice(0, 6).map((st, idx) => {
              const stStyle = RADAR_STATUS_STYLE[st.status] || RADAR_STATUS_STYLE.in_flow
              return (
                <span
                  key={`${st.userId || st.name}-${idx}`}
                  className="db-radar-pill"
                  style={{ borderColor: stStyle.bd }}
                >
                  <span
                    className="db-radar-pill__avatar"
                    style={{ background: stStyle.bg, color: stStyle.color }}
                  >
                    {initialsOf(st.name)}
                  </span>
                  <span>{st.name || 'Student'}</span>
                  <span style={{ color: stStyle.color }}>{stStyle.label}</span>
                  <span className="db-radar-pill__depth">D{st.depth ?? 0}</span>
                </span>
              )
            })}
          </div>
        </section>

        {isEmptyCourse ? (
          <section className="db-empty-course">
            <div className="db-empty-course__icon">
              <IconGraduationCap size={26} />
            </div>
            <h2>ยังไม่มีการบ้านในวิชา {selectedCourseId}</h2>
            <p>
              วิชานี้มีนักศึกษาลงทะเบียนอยู่แล้ว {enrolledCount} คน — สร้างการบ้านแรกเพื่อเปิด Thought Canvas และเริ่มเก็บข้อมูล Cognitive Depth ของห้องนี้ได้เลย
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
              <button type="button" className="db-btn db-btn--primary" onClick={() => navigate('/assignments/new')}>
                <IconPlus size={14} /> สร้างการบ้านแรกของวิชานี้
              </button>
              <button type="button" className="db-btn" onClick={() => navigate('/assignments')}>
                ไปที่ Assignment Library <IconArrowRight size={14} />
              </button>
            </div>
          </section>
        ) : (
          <div className={`db-content ${loading ? 'is-loading' : ''}`}>
            {/* 4-column Subgrid KPIs */}
            <section className="db-kpis" aria-label="ตัวชี้วัดสำคัญของการบ้าน">
              <article className="db-kpi" style={{ '--d': '40ms' }}>
                <div className="db-kpi__head">
                  <span>Class Average Depth</span>
                  <span className="db-kpi__icon db-kpi__icon--green"><IconBrain size={15} /></span>
                </div>
                <div className="db-kpi__value">{avgDepth}<small>/ 100</small></div>
                <p className="db-kpi__sub db-kpi__sub--good">
                  <strong>Live</strong> จากงานที่ส่งจริงใน {asgCode || courseLabel}
                </p>
                <div className="db-kpi__meter db-kpi__meter--green">
                  <i style={{ width: `${Math.min(100, Math.max(0, avgDepth))}%` }} />
                </div>
              </article>

              <article className="db-kpi" style={{ '--d': '80ms' }}>
                <div className="db-kpi__head">
                  <span>Submission Rate</span>
                  <span className="db-kpi__icon db-kpi__icon--orange"><IconCheckCircle size={15} /></span>
                </div>
                <div className="db-kpi__value">{submittedCount}<small>/ {enrolledCount}</small></div>
                <p className="db-kpi__sub">
                  <strong>{submitPct}%</strong> ส่งแล้ว · {loading ? 'กำลังอัปเดต…' : 'ข้อมูลล่าสุด'}
                </p>
                <div className="db-kpi__meter db-kpi__meter--orange">
                  <i style={{ width: `${Math.min(100, Math.max(0, Number(submitPct)))}%` }} />
                </div>
              </article>

              <article className="db-kpi" style={{ '--d': '120ms' }}>
                <div className="db-kpi__head">
                  <span>Needs Review</span>
                  <span className="db-kpi__icon db-kpi__icon--red"><IconAlertTriangle size={15} /></span>
                </div>
                <div className="db-kpi__value">{needsReviewCount}<small>คน</small></div>
                <p className="db-kpi__sub db-kpi__sub--alert">
                  <strong>{reviewPct}%</strong> ของทั้งคลาสที่ต้องตรวจสอบ
                </p>
                <div className="db-kpi__meter db-kpi__meter--red">
                  <i style={{ width: `${Math.min(100, Math.max(0, reviewPct))}%` }} />
                </div>
              </article>

              <article className="db-kpi" style={{ '--d': '160ms' }}>
                <div className="db-kpi__head">
                  <span>Median Iterations</span>
                  <span className="db-kpi__icon db-kpi__icon--blue"><IconClock size={15} /></span>
                </div>
                <div className="db-kpi__value">{medianIterations}<small>รอบ</small></div>
                <p className="db-kpi__sub">
                  <strong>ค่ากลาง</strong> จำนวนรอบการปรับสมมติฐาน
                </p>
                <div className="db-kpi__meter db-kpi__meter--blue">
                  <i style={{ width: `${Math.min(100, Math.max(0, Math.round(medianIterations * 25)))}%` }} />
                </div>
              </article>
            </section>

            {/* Cohort Distribution + Concept Friction */}
            <section className="db-analytics-row" aria-label="การกระจายตัวและจุดสะดุดของแนวคิด">
              <article className="db-panel">
                <div className="db-panel__head">
                  <div>
                    <h2>Cohort Distribution</h2>
                    <p>คลิกกลุ่มเพื่อกรองรายชื่อนักศึกษาด้านล่างตามสถานะ</p>
                  </div>
                  <span className="db-panel__meta">{submittedCount} / {enrolledCount} คน</span>
                </div>

                <div className="db-dist__body">
                  <CohortDonut
                    greenCount={greenCount}
                    growthCount={growthCount}
                    flaggedCount={flaggedCount}
                    total={distTotal}
                  />

                  <div className="db-dist__right">
                    <div className="db-stackbar" role="img" aria-label={`Green Pass ${greenPct}%, Growth ${growthPct}%, Flagged ${flaggedPct}%`}>
                      {distTotal === 0 ? (
                        <div className="db-stackbar__seg db-stackbar__seg--empty">ยังไม่มีงานที่ส่ง</div>
                      ) : (
                        <>
                          {greenCount > 0 && (
                            <div className="db-stackbar__seg" style={{ flex: greenCount, background: 'var(--db-green)' }}>
                              {greenCount} ({greenPct}%)
                            </div>
                          )}
                          {growthCount > 0 && (
                            <div className="db-stackbar__seg" style={{ flex: growthCount, background: 'var(--db-growth-bar)' }}>
                              {growthCount} ({growthPct}%)
                            </div>
                          )}
                          {flaggedCount > 0 && (
                            <div className="db-stackbar__seg" style={{ flex: flaggedCount, background: 'var(--db-flagged-bar)' }}>
                              {flaggedCount} ({flaggedPct}%)
                            </div>
                          )}
                        </>
                      )}
                    </div>

                    <div className="db-band-list">
                      <button
                        type="button"
                        className="db-band-btn"
                        aria-pressed={bandFilter === 'green'}
                        onClick={() => setBandFilter((b) => (b === 'green' ? 'all' : 'green'))}
                      >
                        <span className="db-band-btn__top">
                          <span className="db-band-btn__dot" style={{ background: 'var(--db-green)' }} />
                          Green Pass
                        </span>
                        <span className="db-band-btn__nums">
                          <strong>{greenCount}</strong>
                          <span>{greenPct}%</span>
                        </span>
                      </button>

                      <button
                        type="button"
                        className="db-band-btn"
                        aria-pressed={bandFilter === 'growth'}
                        onClick={() => setBandFilter((b) => (b === 'growth' ? 'all' : 'growth'))}
                      >
                        <span className="db-band-btn__top">
                          <span className="db-band-btn__dot" style={{ background: 'var(--db-growth-bar)' }} />
                          Growth
                        </span>
                        <span className="db-band-btn__nums">
                          <strong>{growthCount}</strong>
                          <span>{growthPct}%</span>
                        </span>
                      </button>

                      <button
                        type="button"
                        className="db-band-btn"
                        aria-pressed={bandFilter === 'flagged'}
                        onClick={() => setBandFilter((b) => (b === 'flagged' ? 'all' : 'flagged'))}
                      >
                        <span className="db-band-btn__top">
                          <span className="db-band-btn__dot" style={{ background: 'var(--db-flagged-bar)' }} />
                          Flagged
                        </span>
                        <span className="db-band-btn__nums">
                          <strong>{flaggedCount}</strong>
                          <span>{flaggedPct}%</span>
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>

              <article className="db-panel">
                <div className="db-panel__head">
                  <div>
                    <h2>Cohort Insight</h2>
                    <p>จุดสะดุดของเหตุผลที่พบบ่อยที่สุด</p>
                  </div>
                  <a
                    href="#/analytics"
                    className="db-insight__link"
                    onClick={(e) => { e.preventDefault(); navigate('/analytics') }}
                  >
                    ดูกราฟลึก <IconChevronRight size={13} />
                  </a>
                </div>

                <div className="db-insight__hero">
                  <span className="db-insight__pct">{topInsight ? `${topInsight.pct}%` : '0%'}</span>
                  <p className="db-insight__lead">
                    {topInsight ? (
                      <>ของคลาสสะดุดอยู่ที่หัวข้อ <strong>{topInsight.label}</strong></>
                    ) : (
                      'ยังไม่มีจุดสะดุดที่บันทึกไว้ในงานนี้'
                    )}
                  </p>
                </div>

                <div className="db-insight__bars">
                  {conceptInsights.length === 0 ? (
                    <div style={{ fontSize: 12, color: 'var(--db-ink-muted)', padding: '8px 0' }}>
                      ยังไม่มีข้อมูลแนวคิดที่สะดุดในรอบนี้
                    </div>
                  ) : (
                    conceptInsights.slice(0, 4).map((c) => (
                      <div key={c.label} className="db-insight__row">
                        <span className="db-insight__dot" style={{ background: c.color }} />
                        <span className="db-insight__name" title={c.label}>{c.label}</span>
                        <i className="db-insight__track">
                          <b style={{ width: `${Math.min(100, Math.max(0, c.pct))}%`, background: c.color }} />
                        </i>
                        <em className="db-insight__val">{c.pct}%</em>
                      </div>
                    ))
                  )}
                </div>
              </article>
            </section>

            {/* Automated Triage Toolbar */}
            <div className="db-triage-bar">
              <div className="db-triage-bar__title">
                <IconSparkles size={16} style={{ color: 'var(--db-accent)' }} />
                <h2>Automated Triage</h2>
                <p>จัดกลุ่มตามคุณภาพเหตุผล ความพยายาม และสัญญาณความเสี่ยง</p>
              </div>

              <div className="db-triage-bar__tools">
                <div className="db-search">
                  <span className="db-search__icon"><IconSearch size={14} /></span>
                  <input
                    type="search"
                    value={studentQuery}
                    onChange={(e) => setStudentQuery(e.target.value)}
                    placeholder="ค้นหานักศึกษา รหัส หรือจุดสะดุด…"
                    aria-label="ค้นหานักศึกษาในรายการ Triage"
                  />
                  {studentQuery && (
                    <button
                      type="button"
                      className="db-search__clear"
                      onClick={() => setStudentQuery('')}
                      aria-label="ล้างคำค้นหา"
                    >
                      <IconX size={11} />
                    </button>
                  )}
                </div>

                <div className="db-seg" role="group" aria-label="กรองกลุ่มนักศึกษา">
                  {[
                    { id: 'all', label: `ทั้งหมด (${distTotal})` },
                    { id: 'green', label: `Green (${greenCount})` },
                    { id: 'growth', label: `Growth (${growthCount})` },
                    { id: 'flagged', label: `Flagged (${flaggedCount})` },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className="db-seg__btn"
                      aria-pressed={bandFilter === opt.id}
                      onClick={() => setBandFilter(opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Automated Triage Columns */}
            <section className={`db-triage-grid ${singleMode ? 'is-single' : ''}`} aria-label="รายชื่อนักศึกษาแบ่งตามกลุ่ม">
              {(bandFilter === 'all' || bandFilter === 'green') && (
                <div className="db-col db-col--green">
                  <div className="db-col__head">
                    <div className="db-col__title">
                      <span className="db-col__badge-icon"><IconCheckCircle size={15} /></span>
                      <div>
                        <h3>Green Pass</h3>
                        <small>พร้อมอนุมัติคะแนนทันที</small>
                      </div>
                    </div>
                    <span className="db-col__count">{filteredGreen.length} คน</span>
                  </div>

                  <button
                    type="button"
                    className="db-col__approve"
                    disabled={studentsGreen.length === 0 || approvingBand !== null}
                    onClick={() => handleBatchApprove('green')}
                  >
                    <IconCheck size={12} /> {approvingBand === 'green' ? 'กำลังอนุมัติ…' : 'อนุมัติทั้งหมด'}
                  </button>

                  {visibleGreen.length === 0 ? (
                    <div className="db-col__empty">
                      {normalizedQuery ? 'ไม่พบนักศึกษาที่ตรงกับคำค้นหา' : 'ยังไม่มีนักศึกษาในกลุ่ม Green Pass'}
                    </div>
                  ) : (
                    <div className="db-col__cards">
                      {visibleGreen.map((s) => (
                        <StudentCard
                          key={s.userId || s.id}
                          student={s}
                          band="green"
                          onInspect={openThought}
                        />
                      ))}
                    </div>
                  )}

                  {!singleMode && filteredGreen.length > 3 && (
                    <button
                      type="button"
                      className="db-col__more"
                      onClick={() => setExpanded((e) => ({ ...e, green: !e.green }))}
                    >
                      {expanded.green ? 'แสดง 3 อันดับแรก' : `ดูทั้งหมด ${filteredGreen.length} คน`}
                      <span style={{ display: 'inline-flex', transform: expanded.green ? 'rotate(180deg)' : 'none' }}>
                        <IconChevronDown size={13} />
                      </span>
                    </button>
                  )}
                </div>
              )}

              {(bandFilter === 'all' || bandFilter === 'growth') && (
                <div className="db-col db-col--growth">
                  <div className="db-col__head">
                    <div className="db-col__title">
                      <span className="db-col__badge-icon"><IconTrendingUp size={15} /></span>
                      <div>
                        <h3>Growth</h3>
                        <small>พัฒนาการคิดดีขึ้นชัดเจน</small>
                      </div>
                    </div>
                    <span className="db-col__count">{filteredGrowth.length} คน</span>
                  </div>

                  <button
                    type="button"
                    className="db-col__approve db-col__approve--growth"
                    disabled={studentsGrowth.length === 0 || approvingBand !== null}
                    onClick={() => handleBatchApprove('growth')}
                  >
                    <IconCheck size={12} /> {approvingBand === 'growth' ? 'กำลังอนุมัติ…' : 'อนุมัติคะแนนแนะนำ'}
                  </button>

                  {visibleGrowth.length === 0 ? (
                    <div className="db-col__empty">
                      {normalizedQuery ? 'ไม่พบนักศึกษาที่ตรงกับคำค้นหา' : 'ยังไม่มีนักศึกษาในกลุ่ม Growth'}
                    </div>
                  ) : (
                    <div className="db-col__cards">
                      {visibleGrowth.map((s) => (
                        <StudentCard
                          key={s.userId || s.id}
                          student={s}
                          band="growth"
                          onInspect={openThought}
                        />
                      ))}
                    </div>
                  )}

                  {!singleMode && filteredGrowth.length > 3 && (
                    <button
                      type="button"
                      className="db-col__more"
                      onClick={() => setExpanded((e) => ({ ...e, growth: !e.growth }))}
                    >
                      {expanded.growth ? 'แสดง 3 อันดับแรก' : `ดูทั้งหมด ${filteredGrowth.length} คน`}
                      <span style={{ display: 'inline-flex', transform: expanded.growth ? 'rotate(180deg)' : 'none' }}>
                        <IconChevronDown size={13} />
                      </span>
                    </button>
                  )}
                </div>
              )}

              {(bandFilter === 'all' || bandFilter === 'flagged') && (
                <div className="db-col db-col--flagged">
                  <div className="db-col__head">
                    <div className="db-col__title">
                      <span className="db-col__badge-icon"><IconAlertTriangle size={15} /></span>
                      <div>
                        <h3>Flagged</h3>
                        <small>ต้องตรวจสอบกระบวนการคิด</small>
                      </div>
                    </div>
                    <span className="db-col__count">{filteredFlagged.length} คน</span>
                  </div>

                  <div className="batch-bar">
                    <label className="batch-all">
                      <input
                        type="checkbox"
                        checked={allPicked}
                        onChange={toggleAll}
                        disabled={filteredFlagged.length === 0}
                        aria-label="เลือกนักศึกษาที่ถูก Flag ทั้งหมด"
                      />
                      {picked.length ? `เลือกแล้ว ${picked.length} คน` : 'เลือกทั้งหมด'}
                    </label>
                    <div className="batch-btns">
                      <button
                        type="button"
                        className="batch-btn"
                        disabled={!picked.length}
                        onClick={() => setBatchMode('remedial')}
                      >
                        <IconClipboardList size={12} /> ส่ง Remedial Quest แบบกลุ่ม
                      </button>
                      <button
                        type="button"
                        className="batch-btn"
                        disabled={!picked.length}
                        onClick={() => setBatchMode('defense')}
                      >
                        <IconMessageCircle size={12} /> นัด Oral Defense 3 นาที
                      </button>
                    </div>
                  </div>

                  {visibleFlagged.length === 0 ? (
                    <div className="db-col__empty">
                      {normalizedQuery ? 'ไม่พบนักศึกษาที่ตรงกับคำค้นหา' : 'ไม่มีนักศึกษาที่ถูก Flag ในงานนี้'}
                    </div>
                  ) : (
                    <div className="db-col__cards">
                      {visibleFlagged.map((s) => {
                        const key = flaggedKey(s)
                        const sentLabel = sentTo[key] || s.remedialStatus || ''
                        return (
                          <StudentCard
                            key={key}
                            student={s}
                            band="flagged"
                            onInspect={openThought}
                            selectable
                            checked={picked.includes(key)}
                            onTogglePick={() => togglePick(key)}
                            sentLabel={sentLabel}
                          />
                        )
                      })}
                    </div>
                  )}

                  {!singleMode && filteredFlagged.length > 3 && (
                    <button
                      type="button"
                      className="db-col__more"
                      onClick={() => setExpanded((e) => ({ ...e, flagged: !e.flagged }))}
                    >
                      {expanded.flagged ? 'แสดง 3 อันดับแรก' : `ดูทั้งหมด ${filteredFlagged.length} คน`}
                      <span style={{ display: 'inline-flex', transform: expanded.flagged ? 'rotate(180deg)' : 'none' }}>
                        <IconChevronDown size={13} />
                      </span>
                    </button>
                  )}
                </div>
              )}
            </section>
          </div>
        )}

        {/* Footer Process Telemetry Summary */}
        <footer className="db-footer">
          <div className="db-footer__brand">
            <span style={{ color: 'var(--db-accent)', display: 'grid' }}>
              <IconGraduationCap size={28} />
            </span>
            <p>
              <b>PoT ประเมิน <span>PROCESS</span> ของการคิด</b>
              <br />
              ความลึกของเหตุผลสำคัญกว่าคำตอบสำเร็จรูป
            </p>
          </div>

          <div className="db-footer__stats">
            <div className="db-footer__stat">
              <i><IconClock size={14} /></i>
              <div>
                <label>Avg. Iterations</label>
                <strong>{medianIterations}</strong>
              </div>
            </div>
            <div className="db-footer__stat">
              <i><IconMessageCircle size={14} /></i>
              <div>
                <label>Questions Asked</label>
                <strong>{questionsAsked.toLocaleString()}</strong>
              </div>
            </div>
            <div className="db-footer__stat">
              <i><IconFlag size={14} /></i>
              <div>
                <label>Friction Points</label>
                <strong>{frictionPoints.toLocaleString()}</strong>
              </div>
            </div>
            <div className="db-footer__stat">
              <i><IconCheckCircle size={14} /></i>
              <div>
                <label>Resolution Rate</label>
                <strong>{resolutionRate}%</strong>
              </div>
            </div>
          </div>

          <a
            className="db-insight__link"
            href="#/analytics"
            onClick={(e) => { e.preventDefault(); navigate('/analytics') }}
          >
            ดู Analytics ฉบับเต็ม <IconChevronRight size={14} />
          </a>
        </footer>
      </main>

      {showToast && <div className="db-toast" role="status">{showToast}</div>}

      <BatchActionModal
        mode={batchMode}
        students={pickedStudents}
        assignmentId={assignmentMeta?.id || selectedAssignmentId}
        onClose={() => setBatchMode(null)}
        onSuccess={handleBatchSuccess}
      />

      <ThoughtProcessModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        student={selectedStudent}
        assignmentId={assignmentMeta?.id || selectedAssignmentId}
        assignment={assignmentMeta}
        onUpdated={loadDashboard}
      />
    </>
  )
}
