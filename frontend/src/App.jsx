import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import SocraticWorkspace from './pages/SocraticWorkspace.jsx'
import Dashboard from './pages/Dashboard.jsx'
import CreateAssignment from './pages/CreateAssignment.jsx'

export default function App(){
  return (
    <Routes>
      <Route path="/" element={<SocraticWorkspace/>} />
      <Route path="/dashboard" element={<Dashboard/>} />
      <Route path="/assignments/new" element={<CreateAssignment/>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
