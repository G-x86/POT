import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  IconShieldCheck, IconAlertTriangle, IconDownload, IconRefresh,
  IconArrowRight, IconCheckCircle, IconClock, IconFlag
} from '../components/Icons.jsx'
import ThoughtProcessModal from '../components/ThoughtProcessModal.jsx'
import { getInstructorIntegrity, exportGradebookCsv } from '../lib/potApi.js'

const AVATAR_TONES = [
  { bg:'#FFF3EA', color:'#C93C0D', bd:'#FFD9BE' },
  { bg:'#EAF7F0', color:'#0B7F55', bd:'#C6E9D9' },
  { bg:'#EFF6FF', color:'#1D4ED8', bd:'#BFDBFE' },
  { bg:'#F5F3FF', color:'#6D28D9', bd:'#DDD6FE' },
]

function initialsOf(name){
  const parts = String(name || 'S').trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return (parts[0] || 'S').slice(0, 2).toUpperCase()
}

function AvatarBadge({ name }){
  const tone = AVATAR_TONES[(String(name || 'S').charCodeAt(0)) % AVATAR_TONES.length]
  return (
    <span
      className="avatar"
      aria-hidden="true"
      style={{
        display:'grid', placeItems:'center',
        background: tone.bg, color: tone.color, borderColor: tone.bd,
        fontSize:12, fontWeight:800, letterSpacing:'-.02em',
      }}
    >
      {initialsOf(name)}
    </span>
  )
}

function formatTs(raw){
  if (!raw) return '—'
  const d = new Date(raw)
  if (Number.isNaN(d.getTime())) return String(raw)
  return d.toLocaleString('th-TH', { month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' })
}

export default function Integrity(){
  const outlet = useOutletContext() || {}
  const { selectedCourseId = 'CS211', courseAssignments = [] } = outlet

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)
  const [toastMsg, setToastMsg] = useState('')
  const toastTimer = useRef(null)

  const [modalOpen, setModalOpen] = useState(false)
  const [selectedItem, setSelectedItem] = useState(null)

  const toast = useCallback((m) => {
    setToastMsg(m)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToastMsg(''), 2200)
  }, [])

  useEffect(() => () => clearTimeout(toastTimer.current), [])

  const loadIntegrity = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getInstructorIntegrity({ courseId: selectedCourseId })
      setData(res)
    } catch (err) {
      toast(err?.message || 'โหลดข้อมูล Integrity Audit ไม่สำเร็จ')
    } finally {
      setLoading(false)
    }
  }, [selectedCourseId, toast])

  useEffect(() => {
    loadIntegrity()
  }, [loadIntegrity])

  const handleExport = async () => {
    if (exporting) return
    setExporting(true)
    try {
      await exportGradebookCsv({ courseId: selectedCourseId })
      toast(`Exported ${selectedCourseId} Gradebook CSV`)
    } catch (err) {
      toast(err?.message || 'ส่งออกไฟล์ไม่สำเร็จ')
    } finally {
      setExporting(false)
    }
  }

  const openInspect = (item) => {
    setSelectedItem({
      userId: item.userId,
      id: item.studentId || item.userId,
      studentId: item.studentId || item.userId,
      name: item.studentName || item.name || 'Student',
      depth: item.depth ?? 0,
      effort: item.effort ?? 0,
      score: item.score ?? 0,
      flag: item.flagReason || item.flag || 'Integrity Flag',
      flagConfirmed: Boolean(item.flagConfirmed),
      status: item.status,
      feedback: item.feedback || '',
      assignmentId: item.assignmentId,
      assignmentCode: item.assignmentCode,
      assignmentTitle: item.assignmentTitle,
    })
    setModalOpen(true)
  }

  const stats = data?.stats || {}
  const totalPastes = Number(stats.totalPastes ?? 0)
  const flaggedCount = Number(stats.flaggedCount ?? 0)
  const confirmedFlags = Number(stats.confirmedFlags ?? 0)
  const avgIntegrity = Number(stats.avgIntegrity ?? 100)

  const pasteEvents = Array.isArray(data?.pasteEvents) ? data.pasteEvents : []
  const flaggedSubmissions = Array.isArray(data?.flaggedSubmissions) ? data.flaggedSubmissions : []

  const activeAssignmentMeta = selectedItem
    ? (courseAssignments.find((a) => a.id === selectedItem.assignmentId) || {
        id: selectedItem.assignmentId,
        code: selectedItem.assignmentCode,
        title: selectedItem.assignmentTitle,
        courseId: selectedCourseId,
      })
    : null

  return (
    <>
      <main className="main">
        <div className="page-head">
          <div>
            <h1>Forensic Integrity Audit · {selectedCourseId}</h1>
            <p>ติดตามเหตุการณ์ Paste, การส่งที่ถูก Flag และยืนยันการหักคะแนนหรือส่งสอบปากเปล่า</p>
          </div>
          <div className="head-actions">
            <button className="btn" onClick={loadIntegrity} disabled={loading}>
              <IconRefresh size={14}/> {loading ? 'กำลังโหลด…' : 'Refresh'}
            </button>
            <button className="btn btn--dark" onClick={handleExport} disabled={exporting}>
              <IconDownload size={14}/> {exporting ? 'Exporting…' : 'Export CSV'}
            </button>
          </div>
        </div>

        {/* 4 KPI cards */}
        <div className="grid-top kpi-grid">
          <div className="card kpi-card">
            <div className="stat-title">Paste Events <IconAlertTriangle size={13} style={{ color:'#E53E3E' }}/></div>
            <div className="kpi-value">{totalPastes} <small>ครั้ง</small></div>
            <div className="kpi-sub kpi-sub--red"><b>Telemetry</b> จาก Thought Canvas</div>
            <div className="kpi-bar kpi-bar--red"><i style={{ width:`${Math.min(100, totalPastes * 10)}%` }} /></div>
          </div>

          <div className="card kpi-card">
            <div className="stat-title">Flagged Submissions <IconFlag size={13} style={{ color:'var(--orange-500)' }}/></div>
            <div className="kpi-value">{flaggedCount} <small>ฉบับ</small></div>
            <div className="kpi-sub"><b>Triage</b> รออาจารย์ตรวจสอบ</div>
            <div className="kpi-bar kpi-bar--orange"><i style={{ width:`${Math.min(100, flaggedCount * 15)}%` }} /></div>
          </div>

          <div className="card kpi-card">
            <div className="stat-title">Confirmed Flags <IconCheckCircle size={13} style={{ color:'var(--blue)' }}/></div>
            <div className="kpi-value">{confirmedFlags} <small>รายการ</small></div>
            <div className="kpi-sub"><b>Verified</b> ยืนยันผลแล้ว</div>
            <div className="kpi-bar kpi-bar--blue"><i style={{ width:`${flaggedCount > 0 ? Math.round((confirmedFlags / flaggedCount) * 100) : 0}%` }} /></div>
          </div>

          <div className="card kpi-card">
            <div className="stat-title">Avg Integrity <IconShieldCheck size={13} style={{ color:'var(--green)' }}/></div>
            <div className="kpi-value">{avgIntegrity} <small>/ 100</small></div>
            <div className="kpi-sub"><b>Cohort</b> ค่าเฉลี่ยความโปร่งใส</div>
            <div className="kpi-bar kpi-bar--green"><i style={{ width:`${Math.min(100, Math.max(0, avgIntegrity))}%` }} /></div>
          </div>
        </div>

        {/* Flagged Submissions */}
        <section className="card card-pad" style={{ marginBottom:14 }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:10, marginBottom:12, flexWrap:'wrap' }}>
            <div>
              <h2 style={{ fontSize:15, fontWeight:800 }}>Flagged Submissions ({flaggedSubmissions.length})</h2>
              <p style={{ fontSize:12, color:'var(--muted)', marginTop:2 }}>งานที่ถูกระบบแจ้งเตือนด้านพฤติกรรมหรือ Depth ต่ำกว่าเกณฑ์ใน {selectedCourseId}</p>
            </div>
          </div>

          {flaggedSubmissions.length === 0 ? (
            <div style={{ padding:'24px 12px', textAlign:'center', color:'var(--muted)', fontSize:12.5 }}>
              {loading ? 'กำลังโหลดรายการที่ถูก Flag…' : `ไม่พบการส่งที่ถูก Flag ในวิชา ${selectedCourseId}`}
            </div>
          ) : (
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(310px, 1fr))', gap:10 }}>
              {flaggedSubmissions.map((item) => (
                <div
                  key={`${item.userId}-${item.assignmentId}`}
                  className="student-card"
                  style={{ cursor:'default' }}
                >
                  <div className="student-row">
                    <AvatarBadge name={item.studentName || item.name} />
                    <div style={{ minWidth:0, flex:1 }}>
                      <div className="student-name">{item.studentName || item.name}</div>
                      <div className="student-id">
                        {item.studentId || item.userId} · {item.assignmentCode || item.assignmentId}
                      </div>
                    </div>
                    <div className="scores">
                      <div className="score"><label>Depth</label><strong style={{ color:'#C53030' }}>{item.depth ?? 0}</strong></div>
                      <div className="score"><label>Score</label><strong>{item.score ?? 0}</strong></div>
                    </div>
                  </div>

                  <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:8, flexWrap:'wrap' }}>
                    <span className="tag tag--red">
                      <IconAlertTriangle size={10}/> {item.flagReason || item.flag || 'Review Needed'}
                    </span>
                    {item.flagConfirmed && (
                      <span className="sent-badge">
                        <IconCheckCircle size={10}/> Confirmed (−{item.flagDeduction ?? 0}%)
                      </span>
                    )}
                  </div>

                  <button className="inspect-btn" onClick={() => openInspect(item)}>
                    Inspect Thought Process <IconArrowRight size={12}/>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Paste Telemetry Table */}
        <section className="card card-pad">
          <div style={{ marginBottom:12 }}>
            <h2 style={{ fontSize:15, fontWeight:800 }}>Paste Telemetry Log ({pasteEvents.length})</h2>
            <p style={{ fontSize:12, color:'var(--muted)', marginTop:2 }}>บันทึกการวางข้อความ/โค้ดขนาดใหญ่ในหน้าต่าง Socratic Workspace</p>
          </div>

          {pasteEvents.length === 0 ? (
            <div style={{ padding:'24px 12px', textAlign:'center', color:'var(--muted)', fontSize:12.5 }}>
              {loading ? 'กำลังโหลดบันทึก Telemetry…' : `ยังไม่มีเหตุการณ์ Paste ในวิชา ${selectedCourseId}`}
            </div>
          ) : (
            <div style={{ overflowX:'auto' }}>
              <table style={{ width:'100%', borderCollapse:'collapse', fontSize:12.5 }}>
                <thead>
                  <tr style={{ borderBottom:'1px solid var(--line)', textAlign:'left', color:'var(--muted)', fontSize:11 }}>
                    <th style={{ padding:'8px 10px' }}>นักศึกษา</th>
                    <th style={{ padding:'8px 10px' }}>การบ้าน</th>
                    <th style={{ padding:'8px 10px' }}>เวลา</th>
                    <th style={{ padding:'8px 10px' }}>ขนาด</th>
                    <th style={{ padding:'8px 10px' }}>ตัวอย่างข้อความที่วาง</th>
                  </tr>
                </thead>
                <tbody>
                  {pasteEvents.map((ev, idx) => (
                    <tr key={ev.id || idx} style={{ borderBottom:'1px solid var(--line)' }}>
                      <td style={{ padding:'10px' }}>
                        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                          <AvatarBadge name={ev.studentName || ev.name} />
                          <div>
                            <div style={{ fontWeight:700 }}>{ev.studentName || ev.name || 'Student'}</div>
                            <div style={{ fontSize:11, color:'var(--muted)' }}>{ev.studentId || ev.userId}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding:'10px', fontWeight:700 }}>
                        {ev.assignmentCode || ev.assignmentId}
                        {ev.assignmentTitle ? <div style={{ fontSize:11, fontWeight:500, color:'var(--muted)' }}>{ev.assignmentTitle}</div> : null}
                      </td>
                      <td style={{ padding:'10px', whiteSpace:'nowrap', color:'var(--muted)' }}>
                        <span style={{ display:'inline-flex', alignItems:'center', gap:4 }}>
                          <IconClock size={11}/> {formatTs(ev.createdAt)}
                        </span>
                      </td>
                      <td style={{ padding:'10px', whiteSpace:'nowrap', fontWeight:700 }}>
                        {ev.charCount ?? 0} chars · {ev.lines ?? 0} lines
                      </td>
                      <td style={{ padding:'10px', maxWidth:360 }}>
                        <code style={{
                          display:'block', padding:'6px 8px', borderRadius:8,
                          background:'#FFF7ED', border:'1px solid #FFE1C2',
                          fontSize:11, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis',
                        }}>
                          {ev.snippet || '—'}
                        </code>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {toastMsg && (
        <div style={{
          position:'fixed', bottom:18, left:'50%', transform:'translateX(-50%)',
          background:'var(--text)', color:'#fff', padding:'10px 16px', borderRadius:999,
          fontSize:13, fontWeight:600, boxShadow:'0 8px 24px rgba(0,0,0,.2)', zIndex:50
        }}>{toastMsg}</div>
      )}

      <ThoughtProcessModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        student={selectedItem}
        assignmentId={selectedItem?.assignmentId}
        assignment={activeAssignmentMeta}
        onUpdated={loadIntegrity}
      />
    </>
  )
}
