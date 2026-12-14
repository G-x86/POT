import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import CohortTopBar from './CohortTopBar.jsx'
import CohortSidebar from './CohortSidebar.jsx'
import { getCourses, getAssignments, getInstructorDashboard } from '../lib/potApi.js'

/* One persistent instructor shell. Keeping the sidebar and top bar mounted
   across /dashboard, /assignments, /analytics, … stops the whole page from
   flashing/remounting every time a nav item is clicked. */
const SHELL_CLASS = {
  '/dashboard': 'db-shell',
  '/assignments': 'asg-shell',
  '/analytics': 'an-shell',
  '/assignments/new': 'ca-shell',
}

export default function InstructorLayout(){
  const [menuOpen, setMenuOpen] = useState(false)
  const [toast, setToast] = useState('')
  const timer = useRef(null)
  const { pathname } = useLocation()

  const [courses, setCourses] = useState([])
  const [assignments, setAssignments] = useState([])
  const [selectedCourseId, setSelectedCourseId] = useState('CS211')
  const [selectedAssignmentId, setSelectedAssignmentId] = useState('a2')
  const [dashboardSummary, setDashboardSummary] = useState(null)

  const showToast = useCallback((message) => {
    setToast(message)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(''), 2200)
  }, [])

  useEffect(() => () => clearTimeout(timer.current), [])

  const refreshAssignments = useCallback(async () => {
    try {
      const res = await getAssignments({ includeDrafts: true })
      const list = Array.isArray(res) ? res : (res?.assignments || [])
      setAssignments(list)
      return list
    } catch {
      return []
    }
  }, [])

  const courseAssignments = useMemo(
    () => assignments.filter((a) => (a.courseId || a.course_id || 'CS211').toUpperCase() === selectedCourseId.toUpperCase()),
    [assignments, selectedCourseId]
  )

  const refreshDashboardSummary = useCallback(async (assignmentId, courseId) => {
    const cid = courseId ?? selectedCourseId
    const aid = assignmentId !== undefined ? assignmentId : selectedAssignmentId
    try {
      const res = await getInstructorDashboard({
        courseId: cid,
        assignmentId: aid || undefined,
      })
      setDashboardSummary(res || null)
      return res
    } catch {
      return null
    }
  }, [selectedCourseId, selectedAssignmentId])

  useEffect(() => {
    let cancelled = false
    async function loadInitial(){
      try {
        const res = await getCourses()
        if (cancelled) return
        const list = Array.isArray(res) ? res : (res?.courses || [])
        setCourses(list)
        if (list.length > 0 && !list.some((c) => (c.code || c.id).toUpperCase() === selectedCourseId.toUpperCase())) {
          setSelectedCourseId(list[0].code || list[0].id)
        }
      } catch {
        // Keep empty list on error; pages handle their own error states
      }
    }
    loadInitial()
    refreshAssignments()
    return () => { cancelled = true }
  }, [refreshAssignments])

  useEffect(() => {
    if (courseAssignments.length === 0) {
      if (selectedAssignmentId !== '') setSelectedAssignmentId('')
      return
    }
    if (!courseAssignments.some((a) => a.id === selectedAssignmentId)) {
      const preferred =
        courseAssignments.find((a) => a.id === 'a2' && (a.phase === 'open' || a.status === 'open')) ||
        courseAssignments.find((a) => a.phase === 'open' || a.status === 'open') ||
        courseAssignments[0]
      setSelectedAssignmentId(preferred?.id || '')
    }
  }, [courseAssignments, selectedAssignmentId])

  useEffect(() => {
    refreshDashboardSummary(selectedAssignmentId, selectedCourseId)
  }, [selectedCourseId, selectedAssignmentId, refreshDashboardSummary])

  const selectedCourseObj = useMemo(
    () => courses.find((c) => (c.code || c.id || '').toUpperCase() === selectedCourseId.toUpperCase()) || null,
    [courses, selectedCourseId]
  )

  const enrolledCount = Number(
    dashboardSummary?.stats?.enrolledCount ??
    selectedCourseObj?.seatsTaken ??
    0
  )

  const outletContext = useMemo(() => ({
    courses,
    assignments,
    courseAssignments,
    selectedCourseId,
    setSelectedCourseId,
    selectedAssignmentId,
    setSelectedAssignmentId,
    refreshAssignments,
    dashboardSummary,
    refreshDashboardSummary,
  }), [
    courses,
    assignments,
    courseAssignments,
    selectedCourseId,
    selectedAssignmentId,
    refreshAssignments,
    dashboardSummary,
    refreshDashboardSummary,
  ])

  return (
    <div className={`app-shell ${SHELL_CLASS[pathname] || ''}`.trim()}>
      <CohortTopBar
        menuOpen={menuOpen}
        onToggleMenu={() => setMenuOpen((value) => !value)}
        onToast={showToast}
        courses={courses}
        assignments={courseAssignments}
        selectedCourseId={selectedCourseId}
        setSelectedCourseId={setSelectedCourseId}
        selectedAssignmentId={selectedAssignmentId}
        setSelectedAssignmentId={setSelectedAssignmentId}
        dashboardSummary={dashboardSummary}
      />
      <div className="body-row">
        <CohortSidebar
          open={menuOpen}
          onToast={showToast}
          onClose={() => setMenuOpen(false)}
          courses={courses}
          selectedCourseId={selectedCourseId}
          setSelectedCourseId={setSelectedCourseId}
          enrolledCount={enrolledCount}
          assignmentCount={courseAssignments.length}
        />
        <Outlet context={outletContext} />
      </div>
      {toast && <div className="app-toast" role="status">{toast}</div>}
    </div>
  )
}
