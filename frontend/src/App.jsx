import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import SocraticWorkspace from './pages/SocraticWorkspace.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Assignments from './pages/Assignments.jsx'
import CreateAssignment from './pages/CreateAssignment.jsx'
import Rubric from './pages/Rubric.jsx'
import History from './pages/History.jsx'
import Analytics from './pages/Analytics.jsx'
import CourseRegistration from './pages/CourseRegistration.jsx'
import Resources from './pages/Resources.jsx'

export default function App(){
  return (
    <Routes>
      <Route path="/" element={<SocraticWorkspace/>} />
      <Route path="/dashboard" element={<Dashboard/>} />
      <Route path="/assignments" element={<Assignments/>} />
      <Route path="/assignments/new" element={<CreateAssignment/>} />
      <Route path="/rubric" element={<Rubric/>} />
      <Route path="/history" element={<History/>} />
      <Route path="/analytics" element={<Analytics/>} />
      <Route path="/registration" element={<CourseRegistration/>} />
      <Route path="/courses" element={<CourseRegistration/>} />
      <Route path="/resources" element={<Resources/>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
