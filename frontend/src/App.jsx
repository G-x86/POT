import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import SocraticWorkspace from './pages/SocraticWorkspace.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Assignments from './pages/Assignments.jsx'
import CreateAssignment from './pages/CreateAssignment.jsx'
import Rubric from './pages/Rubric.jsx'
import History from './pages/History.jsx'
import Analytics from './pages/Analytics.jsx'
import Integrity from './pages/Integrity.jsx'
import CourseRegistration from './pages/CourseRegistration.jsx'
import Resources from './pages/Resources.jsx'
import StudentLayout from './components/StudentLayout.jsx'
import InstructorLayout from './components/InstructorLayout.jsx'
import { GuestRoute, ProtectedRoute } from './features/auth/ProtectedRoute.jsx'
import LoginPage from './features/auth/LoginPage.jsx'
import RegisterPage from './features/auth/RegisterPage.jsx'

export default function App(){
  return (
    <Routes>
      <Route element={<GuestRoute/>}>
        <Route path="/login" element={<LoginPage/>} />
        <Route path="/register" element={<RegisterPage/>} />
      </Route>

      <Route element={<ProtectedRoute/>}>
        <Route element={<StudentLayout/>}>
          <Route path="/" element={<SocraticWorkspace/>} />
          <Route path="/registration" element={<CourseRegistration/>} />
          <Route path="/courses" element={<CourseRegistration/>} />
          <Route path="/resources" element={<Resources/>} />
        </Route>

        <Route element={<ProtectedRoute role="instructor"/>}>
          <Route element={<InstructorLayout/>}>
            <Route path="/dashboard" element={<Dashboard/>} />
            <Route path="/assignments" element={<Assignments/>} />
            <Route path="/assignments/new" element={<CreateAssignment/>} />
            <Route path="/rubric" element={<Rubric/>} />
            <Route path="/history" element={<History/>} />
            <Route path="/analytics" element={<Analytics/>} />
            <Route path="/integrity" element={<Integrity/>} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace/>} />
      </Route>
    </Routes>
  )
}
