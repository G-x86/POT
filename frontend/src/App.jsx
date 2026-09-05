import React from 'react'
import { Routes, Route, Navigate, Link } from 'react-router-dom'
import Dashboard from './pages/Dashboard.jsx'

function HomePlaceholder(){
  return (
    <div style={{minHeight:'100vh',display:'grid',placeItems:'center',background:'#FFF8F1',padding:24,fontFamily:'Anuphan, system-ui, sans-serif'}}>
      <div style={{background:'#fff',border:'1px solid #F2E6D8',borderRadius:16,padding:24,maxWidth:520,width:'100%',textAlign:'center',boxShadow:'0 2px 12px rgba(45,20,0,.06)'}}>
        <div style={{fontSize:13,color:'#6B7280'}}>Main page placeholder</div>
        <h1 style={{fontSize:20,fontWeight:800,marginTop:6}}>หน้าหลัก (/) — ต่อ main ของคุณตรงนี้</h1>
        <p style={{fontSize:13,color:'#6B7280',marginTop:8}}>Dashboard ย้ายไปอยู่ที่ <code style={{background:'#FFF6EE',padding:'2px 6px',borderRadius:6}}>/dashboard</code> เรียบร้อย</p>
        <Link to="/dashboard" style={{display:'inline-flex',alignItems:'center',gap:6,marginTop:16,background:'#FF6B11',color:'#fff',padding:'10px 16px',borderRadius:10,fontWeight:700,fontSize:13,textDecoration:'none'}}>ไปหน้า Dashboard</Link>
      </div>
    </div>
  )
}

export default function App(){
  return (
    <Routes>
      <Route path="/" element={<HomePlaceholder/>} />
      <Route path="/dashboard" element={<Dashboard/>} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
