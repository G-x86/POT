import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  IconFileText, IconBarChart2, IconClipboardList, IconShieldCheck,
  IconInfo, IconChevronDown, IconX, IconDownload, IconCheck,
  IconSparkles, IconClock, IconTarget, IconAward, IconSliders, IconLayers2,
  IconPlus, IconTrash, IconCopy, IconEdit, IconGrip, IconSave,
  IconChevronRight, IconAlertTriangle, IconLightbulb, IconRefresh
} from '../components/Icons.jsx'
import {
  getRubrics, createRubric, updateRubric, deleteRubric,
} from '../lib/potApi.js'

const DEFAULT_LEVELS = [
  { score: 5, label: 'Exemplary',  desc: 'อธิบายเหตุผลเชิงลึกครบถ้วน มีหลักฐานและวิเคราะห์ trade-off ชัดเจน' },
  { score: 4, label: 'Proficient', desc: 'แนวคิดถูกต้องและมีเหตุผลรองรับ แต่อาจยังไม่ครอบคลุมบางกรณี' },
  { score: 3, label: 'Developing', desc: 'มีทิศทางที่ถูก แต่ยังมีช่องว่างของเหตุผลหรือการเชื่อมโยง' },
  { score: 2, label: 'Beginning',  desc: 'กล่าวถึงแนวคิดผิวเผิน ยังขาดหลักฐานหรือข้อโต้แย้งที่เป็นรูปธรรม' },
  { score: 1, label: 'Incomplete', desc: 'ยังไม่แสดงร่องรอยความเข้าใจหรือเหตุผลในประเด็นนี้' },
]

const ICON_OPTIONS = [
  { key:'target',    label:'Target' },
  { key:'layers',    label:'Layers' },
  { key:'shield',    label:'Shield' },
  { key:'chart',     label:'Chart' },
  { key:'edit',      label:'Edit' },
  { key:'lightbulb', label:'Lightbulb' },
  { key:'alert',     label:'Alert' },
  { key:'refresh',   label:'Refresh' },
]

const WEIGHT_COLORS = ['#0E9F6B', '#FF6B11', '#2563EB', '#9333EA', '#E11D48', '#0891B2']

function makeBlankCriterion(idx = 0){
  return {
    id: `crit_${Date.now()}_${idx}`,
    key: `crit_${Date.now()}_${idx}`,
    title: 'New Criterion',
    icon: 'target',
    weight: 20,
    intent: 'ระบุสิ่งที่ต้องการประเมินจากกระบวนการคิดของนักศึกษา',
    levels: DEFAULT_LEVELS.map(l => ({ ...l })),
  }
}

function normalizeLevels(rawLevels){
  const byScore = new Map(
    (Array.isArray(rawLevels) ? rawLevels : []).map(l => [Number(l.score), l])
  )
  return DEFAULT_LEVELS.map(def => {
    const found = byScore.get(def.score)
    return {
      score: def.score,
      label: found?.label || def.label,
      desc: found?.desc || def.desc,
    }
  })
}

function normalizeCriterion(c, idx = 0){
  const id = c?.id ?? c?.key ?? `crit_${idx + 1}`
  return {
    id,
    key: c?.key || String(id),
    title: c?.title || `Criterion ${idx + 1}`,
    icon: c?.icon || 'target',
    tone: c?.tone || WEIGHT_COLORS[idx % WEIGHT_COLORS.length],
    weight: Number(c?.weight ?? 0),
    intent: c?.intent || c?.sub || 'ประเมินคุณภาพของเหตุผลและการปรับแก้แนวคิด',
    levels: normalizeLevels(c?.levels),
  }
}

function normalizeRubric(raw, idx = 0){
  const list = Array.isArray(raw?.criteria) ? raw.criteria : []
  return {
    id: raw?.id || `rubric_${idx}`,
    courseId: raw?.courseId || raw?.course_id || 'CS211',
    name: raw?.name || 'Untitled Rubric',
    note: raw?.note || '',
    version: raw?.version || 'v1.0',
    isPreset: Boolean(raw?.isPreset ?? raw?.is_preset),
    criteria: list.length ? list.map(normalizeCriterion) : [makeBlankCriterion(0)],
  }
}

function CriterionGlyph({ icon }){
  if(icon === 'target') return <IconTarget size={14}/>
  if(icon === 'layers') return <IconLayers2 size={14}/>
  if(icon === 'shield') return <IconShieldCheck size={14}/>
  if(icon === 'chart') return <IconBarChart2 size={14}/>
  if(icon === 'lightbulb') return <IconLightbulb size={14}/>
  if(icon === 'alert') return <IconAlertTriangle size={14}/>
  if(icon === 'refresh') return <IconRefresh size={14}/>
  return <IconEdit size={14}/>
}

export default function Rubric(){
  const outlet = useOutletContext() || {}
  const selectedCourseId = outlet.selectedCourseId || 'CS211'
  const toastTimer = useRef(null)

  const [rubrics, setRubrics] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [isNewMode, setIsNewMode] = useState(false)

  const [rubricName, setRubricName] = useState('')
  const [rubricNote, setRubricNote] = useState('')
  const [rubricVersion, setRubricVersion] = useState('v1.0')
  const [rubricCourseId, setRubricCourseId] = useState(selectedCourseId)
  const [criteria, setCriteria] = useState([])
  const [expanded, setExpanded] = useState({})
  const [dirty, setDirty] = useState(false)

  const [editingCriterionId, setEditingCriterionId] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [editIntent, setEditIntent] = useState('')
  const [editIcon, setEditIcon] = useState('target')

  const [editingLevel, setEditingLevel] = useState(null) // { criterionId, score, desc }
  const [saving, setSaving] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [toast, setToast] = useState('')

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  const showToast = useCallback((m) => {
    setToast(m)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 2400)
  }, [])

  const applyRubricToEditor = useCallback((rubric) => {
    if(!rubric) return
    setSelectedId(rubric.id)
    setIsNewMode(false)
    setRubricName(rubric.name)
    setRubricNote(rubric.note || '')
    setRubricVersion(rubric.version || 'v1.0')
    setRubricCourseId(rubric.courseId || selectedCourseId)
    setCriteria(rubric.criteria.map((c, idx) => normalizeCriterion(c, idx)))
    const openMap = {}
    rubric.criteria.forEach((c, i) => {
      const id = c?.id ?? c?.key ?? `crit_${i + 1}`
      openMap[id] = i < 2
    })
    setExpanded(openMap)
    setEditingCriterionId(null)
    setEditingLevel(null)
    setConfirmDelete(false)
    setDirty(false)
  }, [])

  const fetchRubrics = useCallback(async (preferredId = null) => {
    setLoading(true)
    setLoadError('')
    try {
      const res = await getRubrics({ courseId: selectedCourseId })
      const raw = Array.isArray(res) ? res : (res?.rubrics || [])
      const normalized = raw.map(normalizeRubric)
      setRubrics(normalized)
      if(normalized.length){
        const pick = (preferredId && normalized.find(r => r.id === preferredId))
          || normalized.find(r => !r.isPreset && String(r.courseId).toUpperCase() === selectedCourseId.toUpperCase())
          || normalized.find(r => !r.isPreset)
          || normalized[0]
        applyRubricToEditor(pick)
      } else {
        setIsNewMode(true)
        setSelectedId(null)
        setRubricName(`New ${selectedCourseId} Reasoning Rubric`)
        setRubricNote(`${selectedCourseId} · Custom rubric`)
        setRubricVersion('v1.0')
        setRubricCourseId(selectedCourseId)
        setCriteria([
          { ...makeBlankCriterion(0), title:'Problem Understanding', weight:35 },
          { ...makeBlankCriterion(1), title:'Friction & Revision', icon:'refresh', weight:35 },
          { ...makeBlankCriterion(2), title:'Evidence & Trade-offs', icon:'shield', weight:30 },
        ])
        setDirty(true)
      }
    } catch (err) {
      setLoadError(err?.message || 'โหลดรายการ Rubric ไม่สำเร็จ')
    } finally {
      setLoading(false)
    }
  }, [applyRubricToEditor, selectedCourseId])

  useEffect(() => {
    fetchRubrics()
  }, [fetchRubrics])

  useEffect(() => {
    if(!previewOpen) return undefined
    const onKey = (e) => { if(e.key === 'Escape') setPreviewOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [previewOpen])

  const selectedRubric = useMemo(
    () => rubrics.find(r => r.id === selectedId) || null,
    [rubrics, selectedId]
  )

  const total = useMemo(() => criteria.reduce((s, c) => s + Number(c.weight || 0), 0), [criteria])
  const isBalanced = total === 100

  const sampleScore = useMemo(() => {
    if(!criteria.length || total <= 0) return 0
    const raw = criteria.reduce((sum, c, i) => {
      const lvl = 3.5 + (i % 2 ? 0.6 : -0.2)
      return sum + (lvl / 5) * Number(c.weight || 0)
    }, 0)
    return Math.round(raw)
  }, [criteria, total])

  const startNewRubric = () => {
    const starterCriteria = [
      { ...makeBlankCriterion(0), title:'Problem Framing', icon:'target', weight:30 },
      { ...makeBlankCriterion(1), title:'Hypothesis & Evidence', icon:'lightbulb', weight:30 },
      { ...makeBlankCriterion(2), title:'Response to Friction', icon:'alert', weight:20 },
      { ...makeBlankCriterion(3), title:'Revision Quality', icon:'refresh', weight:20 },
    ]
    setIsNewMode(true)
    setSelectedId(null)
    setRubricName(`${selectedCourseId} Reasoning Rubric`)
    setRubricNote(`${selectedCourseId} · Custom rubric`)
    setRubricVersion('v1.0')
    setRubricCourseId(selectedCourseId)
    setCriteria(starterCriteria)
    setExpanded({ [starterCriteria[0].id]: true, [starterCriteria[1].id]: true })
    setEditingCriterionId(null)
    setEditingLevel(null)
    setConfirmDelete(false)
    setDirty(true)
  }

  const toggle = (id) => setExpanded(e => ({ ...e, [id]: !e[id] }))

  const updateWeight = (id, w) => {
    const v = Math.max(0, Math.min(100, Number(w) || 0))
    setCriteria(cs => cs.map(c => (c.id === id ? { ...c, weight: v } : c)))
    setDirty(true)
  }

  const startEditCriterion = (c) => {
    setEditingCriterionId(c.id)
    setEditTitle(c.title)
    setEditIntent(c.intent)
    setEditIcon(c.icon || 'target')
  }

  const saveEditCriterion = () => {
    if(!editTitle.trim()) return showToast('Criterion title cannot be empty')
    setCriteria(cs => cs.map(c => (
      c.id === editingCriterionId
        ? {
            ...c,
            title: editTitle.trim(),
            intent: editIntent.trim() || c.intent,
            icon: editIcon,
          }
        : c
    )))
    setEditingCriterionId(null)
    setDirty(true)
  }

  const dupCriterion = (id) => {
    const src = criteria.find(c => c.id === id)
    if(!src) return
    const newId = `crit_${Date.now()}`
    const copy = {
      ...src,
      id: newId,
      key: newId,
      title: `${src.title} (copy)`,
      weight: Math.min(15, src.weight),
      levels: src.levels.map(l => ({ ...l })),
    }
    setCriteria(cs => [...cs, copy])
    setExpanded(e => ({ ...e, [newId]: true }))
    setDirty(true)
    showToast('Duplicated criterion')
  }

  const delCriterion = (id) => {
    if(criteria.length <= 1) return showToast('Need at least 1 criterion')
    setCriteria(cs => cs.filter(c => c.id !== id))
    if(editingCriterionId === id) setEditingCriterionId(null)
    if(editingLevel?.criterionId === id) setEditingLevel(null)
    setDirty(true)
    showToast('Criterion removed')
  }

  const addCriterion = () => {
    const n = makeBlankCriterion(criteria.length)
    setCriteria(cs => [...cs, n])
    setExpanded(e => ({ ...e, [n.id]: true }))
    setDirty(true)
    showToast('Added criterion')
  }

  const startEditLevel = (criterionId, level) => {
    setEditingLevel({ criterionId, score: level.score, desc: level.desc })
  }

  const saveLevelDesc = () => {
    if(!editingLevel) return
    const nextDesc = editingLevel.desc.trim()
    if(!nextDesc) return showToast('Level description cannot be empty')
    setCriteria(cs => cs.map(c => (
      c.id === editingLevel.criterionId
        ? {
            ...c,
            levels: c.levels.map(l => (
              l.score === editingLevel.score ? { ...l, desc: nextDesc } : l
            )),
          }
        : c
    )))
    setEditingLevel(null)
    setDirty(true)
    showToast('Updated level description')
  }

  const buildPayload = (publish = false) => {
    const cleanCriteria = criteria.map((c, idx) => ({
      key: c.key || String(c.id || `c_${idx}`),
      id: c.id,
      title: c.title,
      sub: c.intent,
      intent: c.intent,
      icon: c.icon || 'target',
      tone: c.tone || WEIGHT_COLORS[idx % WEIGHT_COLORS.length],
      weight: Number(c.weight || 0),
      levels: c.levels,
    }))
    return {
      courseId: isNewMode ? selectedCourseId : (rubricCourseId || selectedCourseId),
      name: rubricName.trim() || 'Untitled Rubric',
      note: rubricNote.trim() || `${cleanCriteria.length} criteria · ${publish ? 'Published' : 'Draft'}`,
      version: publish ? (rubricVersion.includes('draft') ? 'v1.0' : rubricVersion) : rubricVersion,
      criteria: cleanCriteria,
    }
  }

  const handleSave = async (publish = false) => {
    if(saving) return
    if(!rubricName.trim()) return showToast('Enter a rubric name first')
    if(publish && !isBalanced) return showToast(`Weights must total 100% before publishing (currently ${total}%)`)

    setSaving(publish ? 'publish' : 'draft')
    try {
      const payload = buildPayload(publish)
      let savedRaw
      if(isNewMode || !selectedId){
        const res = await createRubric(payload)
        savedRaw = res?.rubric || res
      } else {
        const res = await updateRubric(selectedId, payload)
        savedRaw = res?.rubric || res
      }
      const saved = normalizeRubric(savedRaw)
      setRubrics(prev => {
        const exists = prev.some(r => r.id === saved.id)
        return exists ? prev.map(r => (r.id === saved.id ? saved : r)) : [saved, ...prev]
      })
      applyRubricToEditor(saved)
      showToast(publish ? `Published "${saved.name}"` : `Saved "${saved.name}"`)
    } catch (err) {
      showToast(err?.message || 'Failed to save rubric')
    } finally {
      setSaving('')
    }
  }

  const handleDuplicateRubric = async () => {
    if(saving) return
    setSaving('duplicate')
    try {
      const payload = buildPayload(false)
      const res = await createRubric({
        ...payload,
        name: `${payload.name} (Copy)`,
        note: `Duplicated · ${criteria.length} criteria`,
        isPreset: false,
      })
      const created = normalizeRubric(res?.rubric || res)
      setRubrics(prev => [...prev, created])
      applyRubricToEditor(created)
      showToast(`Created "${created.name}"`)
    } catch (err) {
      showToast(err?.message || 'Could not duplicate rubric')
    } finally {
      setSaving('')
    }
  }

  const handleDeleteRubric = async () => {
    if(!selectedId || isNewMode || saving) return
    setSaving('delete')
    try {
      await deleteRubric(selectedId)
      const remaining = rubrics.filter(r => r.id !== selectedId)
      setRubrics(remaining)
      setConfirmDelete(false)
      if(remaining.length){
        applyRubricToEditor(remaining[0])
      } else {
        startNewRubric()
      }
      showToast('Rubric deleted')
    } catch (err) {
      showToast(err?.message || 'Cannot delete this rubric')
      setConfirmDelete(false)
    } finally {
      setSaving('')
    }
  }

  const handleExport = () => {
    const payload = buildPayload(isBalanced)
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type:'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${(payload.name || 'rubric').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    showToast('Exported rubric JSON')
  }

  return (
    <>
      <main className="main">
          <div className="page-head" style={{ alignItems:'center' }}>
            <div>
              <h1 style={{ display:'flex', gap:8, alignItems:'center', flexWrap:'wrap' }}>
                Rubric Builder
                <span style={{ fontSize:11, fontWeight:800, background:'#FFF6EE', border:'1px solid #FFD9BE', color:'#B85C00', padding:'3px 8px', borderRadius:999, display:'inline-flex', alignItems:'center', gap:4 }}>
                  <IconAward size={12}/> {selectedCourseId} · {rubricVersion}
                </span>
              </h1>
              <p>Define how thinking is measured — depth over answers, revision over perfection.</p>
            </div>
            <div className="head-actions">
              <button className="btn" onClick={handleExport} disabled={loading}>
                <IconDownload size={14}/> Export
              </button>
              <button
                className="btn"
                onClick={() => setPreviewOpen(true)}
                disabled={loading}
                style={{ background:'#FFF6EE', borderColor:'#FFD9BE', color:'#9A5A12' }}
              >
                <IconFileText size={14}/> Preview
              </button>
              <button
                className="btn"
                disabled={loading || Boolean(saving)}
                onClick={() => handleSave(true)}
                style={{
                  background: isBalanced ? '#0E9F6B' : '#CBD5E1',
                  color:'#fff',
                  borderColor: isBalanced ? '#0E9F6B' : '#CBD5E1',
                }}
              >
                <IconCheck size={14}/> {saving === 'publish' ? 'Publishing…' : 'Publish'}
              </button>
            </div>
          </div>

          {/* Rubric Selector & Name Bar */}
          <div
            className="card"
            style={{
              padding:'12px 14px', marginBottom:12, display:'flex',
              flexWrap:'wrap', gap:10, alignItems:'center', justifyContent:'space-between',
              border:'1px solid #F2E6D8',
            }}
          >
            <div style={{ display:'flex', flexWrap:'wrap', gap:10, alignItems:'center', flex:1, minWidth:260 }}>
              <label style={{ display:'flex', flexDirection:'column', gap:3, minWidth:220 }}>
                <span style={{ fontSize:10, fontWeight:800, color:'var(--muted)', textTransform:'uppercase' }}>
                  Active Rubric ({rubrics.length})
                </span>
                <select
                  className="rbc-input"
                  value={isNewMode ? '__new__' : (selectedId || '')}
                  disabled={loading}
                  onChange={e => {
                    const val = e.target.value
                    if(val === '__new__') return startNewRubric()
                    const found = rubrics.find(r => r.id === val)
                    if(found) applyRubricToEditor(found)
                  }}
                >
                  {isNewMode && <option value="__new__">+ New Unsaved Rubric</option>}
                  {rubrics.map(r => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.version}){r.isPreset ? ' · Preset' : ''}
                    </option>
                  ))}
                </select>
              </label>

              <label style={{ display:'flex', flexDirection:'column', gap:3, flex:1, minWidth:200 }}>
                <span style={{ fontSize:10, fontWeight:800, color:'var(--muted)', textTransform:'uppercase' }}>
                  Rubric Name
                </span>
                <input
                  className="rbc-input"
                  value={rubricName}
                  onChange={e => { setRubricName(e.target.value); setDirty(true) }}
                  placeholder="Enter rubric title…"
                />
              </label>

              <label style={{ display:'flex', flexDirection:'column', gap:3, minWidth:180 }}>
                <span style={{ fontSize:10, fontWeight:800, color:'var(--muted)', textTransform:'uppercase' }}>
                  Note / Tagline
                </span>
                <input
                  className="rbc-input"
                  value={rubricNote}
                  onChange={e => { setRubricNote(e.target.value); setDirty(true) }}
                  placeholder="e.g. CS211 · 5 criteria"
                />
              </label>
            </div>

            <div style={{ display:'flex', gap:6, alignItems:'center', flexWrap:'wrap' }}>
              <button
                type="button"
                className="rbc-btn rbc-btn--primary"
                onClick={startNewRubric}
                disabled={Boolean(saving)}
              >
                <IconPlus size={13}/> New Rubric
              </button>
              <button
                type="button"
                className="rbc-btn rbc-btn--ghost"
                onClick={handleDuplicateRubric}
                disabled={loading || Boolean(saving)}
              >
                <IconCopy size={13}/> Duplicate
              </button>
              {!isNewMode && selectedId && (
                confirmDelete ? (
                  <>
                    <button
                      type="button"
                      className="rbc-btn rbc-btn--ghost"
                      onClick={() => setConfirmDelete(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="rbc-btn"
                      style={{ background:'#DC2626', borderColor:'#DC2626', color:'#fff' }}
                      disabled={saving === 'delete'}
                      onClick={handleDeleteRubric}
                    >
                      <IconTrash size={13}/> {saving === 'delete' ? 'Deleting…' : 'Confirm Delete'}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="rbc-btn rbc-btn--ghost"
                    style={{ color:'#C53030', borderColor:'#FECACA' }}
                    disabled={selectedRubric?.isPreset || rubrics.length <= 1}
                    title={selectedRubric?.isPreset ? 'Preset rubrics cannot be deleted — duplicate to customize' : 'Delete rubric'}
                    onClick={() => setConfirmDelete(true)}
                  >
                    <IconTrash size={13}/> Delete
                  </button>
                )
              )}
            </div>
          </div>

          {loading ? (
            <div className="card" style={{ padding:32, textAlign:'center', color:'var(--muted)' }}>
              กำลังโหลด Rubric จากฐานข้อมูล…
            </div>
          ) : loadError ? (
            <div className="card" style={{ padding:32, textAlign:'center' }}>
              <p style={{ color:'#C53030', fontWeight:700, marginBottom:10 }}>{loadError}</p>
              <button className="rbc-btn rbc-btn--primary" onClick={() => fetchRubrics()}>ลองใหม่</button>
            </div>
          ) : (
            <>
              {/* summary stats */}
              <div className="rbc-stats">
                <div className="card rbc-stat">
                  <div className="rbc-stat__head">Total Weight <span style={{ display:'inline-flex' }}><IconInfo size={12}/></span></div>
                  <div className="rbc-stat__main">
                    <div className={`rbc-weight ${isBalanced ? 'is-ok' : 'is-warn'}`}>{total}<small>%</small></div>
                    <div className="rbc-donut" style={{ '--p': Math.min(100, total) }}>
                      <div className="rbc-donut__inner"><b>{total}%</b><span>balanced</span></div>
                    </div>
                  </div>
                  <div className="rbc-progress"><div className="rbc-progress__fill" style={{ width:`${Math.min(100, total)}%`, background: isBalanced ? '#0E9F6B' : '#E53E3E' }}/></div>
                  <div className="rbc-stat__foot">{isBalanced ? 'Weights sum to 100% — ready to publish' : `${100 - total > 0 ? `Need ${100 - total}% more` : `Over by ${total - 100}%`} to reach 100%`}</div>
                </div>

                <div className="card rbc-stat">
                  <div className="rbc-stat__head">Criteria <span style={{ display:'inline-flex' }}><IconClipboardList size={12}/></span></div>
                  <div className="rbc-stat__big">{criteria.length}<small> topics</small></div>
                  <div className="rbc-chip-row">
                    {criteria.map((c, i) => (
                      <span key={c.id} className="rbc-chip" style={{ '--c': WEIGHT_COLORS[i % WEIGHT_COLORS.length] }}>
                        <span className="rbc-chip__dot" style={{ background: WEIGHT_COLORS[i % WEIGHT_COLORS.length] }}/>
                        {c.title.split(' ')[0]} {c.weight}%
                      </span>
                    ))}
                  </div>
                  <div className="rbc-stat__foot">
                    {isNewMode ? 'New rubric (not saved yet)' : (dirty ? 'Unsaved edits — click Save Draft or Publish' : 'Synced with PostgreSQL')}
                  </div>
                </div>

                <div className="card rbc-stat rbc-stat--levels">
                  <div className="rbc-stat__head">Levels System <span style={{ display:'inline-flex' }}><IconSliders size={12}/></span></div>
                  <div className="rbc-levels-legend">
                    <span className="rbc-lvl lvl-5">5 Exemplary</span>
                    <span className="rbc-lvl lvl-4">4 Proficient</span>
                    <span className="rbc-lvl lvl-3">3 Developing</span>
                    <span className="rbc-lvl lvl-2">2 Beginning</span>
                    <span className="rbc-lvl lvl-1">1 Incomplete</span>
                  </div>
                  <div className="rbc-stat__foot">Click any level card (1–5) inside a criterion to edit its description</div>
                  <button
                    className="rbc-link"
                    onClick={() => {
                      const next = {}
                      criteria.forEach(c => { next[c.id] = true })
                      setExpanded(next)
                    }}
                  >
                    Expand all criteria levels <IconChevronRight size={12}/>
                  </button>
                </div>
              </div>

              {/* main grid */}
              <div className="rbc-grid">
                <div className="rbc-list">
                  <div className="rbc-list__head">
                    <h3>Criteria <span>{criteria.length}</span></h3>
                    <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                      <span style={{ fontSize:11, color: dirty ? '#B85C00' : 'var(--muted)', fontWeight:700, display:'inline-flex', gap:4, alignItems:'center' }}>
                        <IconClock size={12}/> {dirty ? 'Unsaved changes' : 'Saved'}
                      </span>
                      <button className="rbc-add" onClick={addCriterion}><IconPlus size={12}/> Add Criterion</button>
                    </div>
                  </div>

                  {criteria.map((c, idx) => (
                    <div key={c.id} className={`card rbc-card ${expanded[c.id] ? 'is-open' : ''}`} style={{ '--d': `${idx * 70}ms` }}>
                      <div className="rbc-card__head">
                        <span className="rbc-grip" aria-hidden="true"><IconGrip size={12}/></span>
                        <span className="rbc-num">{idx + 1}</span>
                        <span
                          className="rbc-icon"
                          style={{
                            color: WEIGHT_COLORS[idx % WEIGHT_COLORS.length],
                            background: `${WEIGHT_COLORS[idx % WEIGHT_COLORS.length]}14`,
                            borderColor: `${WEIGHT_COLORS[idx % WEIGHT_COLORS.length]}30`,
                          }}
                        >
                          <CriterionGlyph icon={c.icon}/>
                        </span>

                        <div className="rbc-title-wrap">
                          {editingCriterionId === c.id ? (
                            <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                              <div style={{ display:'flex', gap:6, alignItems:'center' }}>
                                <input
                                  className="rbc-input"
                                  value={editTitle}
                                  onChange={e => setEditTitle(e.target.value)}
                                  autoFocus
                                  placeholder="Criterion title"
                                  onKeyDown={e => {
                                    if(e.key === 'Enter') saveEditCriterion()
                                    if(e.key === 'Escape') setEditingCriterionId(null)
                                  }}
                                />
                                <select
                                  className="rbc-input"
                                  style={{ flex:'0 0 auto', width:110 }}
                                  value={editIcon}
                                  onChange={e => setEditIcon(e.target.value)}
                                  aria-label="Criterion icon"
                                >
                                  {ICON_OPTIONS.map(opt => (
                                    <option key={opt.key} value={opt.key}>{opt.label}</option>
                                  ))}
                                </select>
                                <button className="rbc-icon-btn" onClick={saveEditCriterion} aria-label="Save criterion">
                                  <IconCheck size={12}/>
                                </button>
                                <button className="rbc-icon-btn" onClick={() => setEditingCriterionId(null)} aria-label="Cancel edit">
                                  <IconX size={12}/>
                                </button>
                              </div>
                              <input
                                className="rbc-input"
                                style={{ fontSize:11.5, fontWeight:500 }}
                                value={editIntent}
                                onChange={e => setEditIntent(e.target.value)}
                                placeholder="Describe what this criterion measures…"
                                onKeyDown={e => {
                                  if(e.key === 'Enter') saveEditCriterion()
                                  if(e.key === 'Escape') setEditingCriterionId(null)
                                }}
                              />
                            </div>
                          ) : (
                            <>
                              <div className="rbc-title" onClick={() => startEditCriterion(c)} title="Click to edit title & intent">
                                {c.title}
                              </div>
                              <div className="rbc-intent" onClick={() => startEditCriterion(c)} style={{ cursor:'text' }}>
                                {c.intent}
                              </div>
                            </>
                          )}
                        </div>

                        <span
                          className="rbc-weight-badge"
                          style={{
                            background: isBalanced ? '#EAF7F0' : '#FFF7ED',
                            color: isBalanced ? '#0E7A52' : '#B85C00',
                            borderColor: isBalanced ? '#C6E9D9' : '#FFD9A8',
                          }}
                        >
                          <IconSliders size={10}/>{c.weight}%
                        </span>

                        <div className="rbc-actions">
                          <button className="rbc-icon-btn" onClick={() => startEditCriterion(c)} aria-label="edit criterion">
                            <IconEdit size={12}/>
                          </button>
                          <button
                            className="rbc-icon-btn"
                            onClick={() => toggle(c.id)}
                            aria-label="expand"
                            style={{ transform: expanded[c.id] ? 'rotate(180deg)' : 'rotate(0)' }}
                          >
                            <IconChevronDown size={14}/>
                          </button>
                          <button className="rbc-icon-btn" onClick={() => dupCriterion(c.id)} aria-label="duplicate criterion">
                            <IconCopy size={12}/>
                          </button>
                          <button className="rbc-icon-btn rbc-icon-btn--danger" onClick={() => delCriterion(c.id)} aria-label="delete criterion">
                            <IconTrash size={12}/>
                          </button>
                        </div>
                      </div>

                      <div className="rbc-weight-row">
                        <div className="rbc-weight__label">Weight</div>
                        <input
                          type="range" min={0} max={100} step={5}
                          value={c.weight}
                          onChange={e => updateWeight(c.id, e.target.value)}
                          className="rbc-range"
                          style={{ '--p': c.weight, '--c': WEIGHT_COLORS[idx % WEIGHT_COLORS.length] }}
                        />
                        <span className="rbc-weight__val">{c.weight}%</span>
                      </div>

                      {expanded[c.id] && (
                        <div className="rbc-levels">
                          <div className="rbc-levels__head">
                            <span>Scoring levels</span>
                            <span style={{ fontSize:10, color:'var(--muted)', fontWeight:600 }}>Click any level card to edit description</span>
                          </div>
                          <div className="rbc-levels__grid">
                            {c.levels.map(l => {
                              const isEditingThisLevel = editingLevel?.criterionId === c.id && editingLevel?.score === l.score
                              if(isEditingThisLevel){
                                return (
                                  <div
                                    key={l.score}
                                    className={`rbc-lvl-card lvl-${l.score}`}
                                    style={{ cursor:'default' }}
                                  >
                                    <span className="rbc-lvl-card__score">{l.score}</span>
                                    <span className="rbc-lvl-card__label">{l.label}</span>
                                    <textarea
                                      rows={3}
                                      autoFocus
                                      value={editingLevel.desc}
                                      onChange={e => setEditingLevel(prev => ({ ...prev, desc: e.target.value }))}
                                      onKeyDown={e => {
                                        if(e.key === 'Enter' && (e.metaKey || e.ctrlKey)) saveLevelDesc()
                                        if(e.key === 'Escape') setEditingLevel(null)
                                      }}
                                      style={{
                                        width:'100%', fontSize:10.5, lineHeight:1.4, padding:'5px 6px',
                                        border:'1px solid #FFC79A', borderRadius:7, resize:'vertical', outline:'none',
                                        fontFamily:'inherit',
                                      }}
                                    />
                                    <div style={{ display:'flex', gap:4, justifyContent:'flex-end', marginTop:4 }}>
                                      <button
                                        type="button"
                                        className="rbc-icon-btn"
                                        style={{ width:24, height:24 }}
                                        onClick={() => setEditingLevel(null)}
                                        aria-label="Cancel level edit"
                                      >
                                        <IconX size={11}/>
                                      </button>
                                      <button
                                        type="button"
                                        className="rbc-icon-btn"
                                        style={{ width:24, height:24, background:'#0E9F6B', color:'#fff', borderColor:'#0E9F6B' }}
                                        onClick={saveLevelDesc}
                                        aria-label="Save level edit"
                                      >
                                        <IconCheck size={11}/>
                                      </button>
                                    </div>
                                  </div>
                                )
                              }
                              return (
                                <button
                                  type="button"
                                  key={l.score}
                                  className={`rbc-lvl-card lvl-${l.score}`}
                                  onClick={() => startEditLevel(c.id, l)}
                                >
                                  <span className="rbc-lvl-card__score">{l.score}</span>
                                  <span className="rbc-lvl-card__label">{l.label}</span>
                                  <span className="rbc-lvl-card__desc">{l.desc}</span>
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}

                  <button className="rbc-add rbc-add--dashed" onClick={addCriterion}>
                    <IconPlus size={14}/> Add another criterion
                  </button>
                </div>

                {/* right summary */}
                <div className="rbc-side">
                  <div className="card rbc-side__card">
                    <div className="rbc-side__head">Weight Distribution <IconInfo size={11}/></div>
                    <div className="rbc-side__donut-wrap">
                      <div
                        className="rbc-side__donut"
                        style={{
                          background: total > 0
                            ? `conic-gradient(${criteria.map((c, i) => `${WEIGHT_COLORS[i % WEIGHT_COLORS.length]} ${criteria.slice(0, i).reduce((s, x) => s + Number(x.weight || 0), 0)}% ${criteria.slice(0, i + 1).reduce((s, x) => s + Number(x.weight || 0), 0)}%`).join(', ')})`
                            : '#FFF0DE',
                        }}
                      >
                        <div className="rbc-side__donut-inner">
                          <b>{total}%</b><span>total</span>
                          <small style={{ color: isBalanced ? '#0E9F6B' : '#E53E3E', fontWeight:800, marginTop:2 }}>
                            {isBalanced ? 'Balanced' : 'Unbalanced'}
                          </small>
                        </div>
                      </div>
                      <div className="rbc-legend">
                        {criteria.map((c, i) => (
                          <div key={c.id} className="rbc-legend__row">
                            <span className="rbc-legend__dot" style={{ background: WEIGHT_COLORS[i % WEIGHT_COLORS.length] }}/>
                            <span className="rbc-legend__name">{c.title}</span>
                            <span className="rbc-legend__val">{c.weight}%</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    {!isBalanced && (
                      <div className="rbc-warn"><IconAlertTriangle size={12}/> Weights must total 100% to publish</div>
                    )}
                  </div>

                  <div className="card rbc-side__card">
                    <div className="rbc-side__head">How it scores <IconSparkles size={12}/></div>
                    <div className="rbc-score-demo">
                      <div className="rbc-score-demo__row">
                        <span>Simulation preview</span><b>{sampleScore}/100</b>
                      </div>
                      <div className="rbc-score-bars">
                        {criteria.map((c, i) => {
                          const lvl = Math.round(3.5 + (i % 2 ? 0.6 : -0.2))
                          return (
                            <div key={c.id} className="rbc-score-bar">
                              <div className="rbc-score-bar__head"><span>{c.title}</span><b>{lvl} / 5</b></div>
                              <div className="rbc-score-bar__track">
                                <div className="rbc-score-bar__fill" style={{ width: `${(lvl / 5) * 100}%`, background: WEIGHT_COLORS[i % WEIGHT_COLORS.length] }}/>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                      <div className="rbc-score-total">
                        <span>Weighted total</span><b>{sampleScore}<span> / 100</span></b>
                      </div>
                      <div className="rbc-score-foot">Calculated as Σ (level/5 × weight) · Depth modifier</div>
                    </div>
                  </div>

                  <div className="card rbc-side__card rbc-side__tips">
                    <div className="rbc-side__head">Tips for depth <IconAward size={12}/></div>
                    <ul className="rbc-tips">
                      <li><span className="rbc-tips__dot" style={{ background:'#FF6B11' }}/> Use “Friction” criteria to reward revision after struggle</li>
                      <li><span className="rbc-tips__dot" style={{ background:'#0E9F6B' }}/> Keep 4–6 criteria — fewer, high-signal topics assess thinking better</li>
                      <li><span className="rbc-tips__dot" style={{ background:'#2563EB' }}/> Levels should describe thinking, not just code output</li>
                    </ul>
                    <button className="rbc-btn rbc-btn--ghost" onClick={() => setPreviewOpen(true)}>
                      <IconFileText size={12}/> Preview rubric table
                    </button>
                  </div>

                  <div className="rbc-side__actions">
                    <button
                      className="rbc-btn rbc-btn--ghost"
                      disabled={Boolean(saving)}
                      onClick={() => handleSave(false)}
                    >
                      <IconSave size={14}/> {saving === 'draft' ? 'Saving…' : 'Save Draft'}
                    </button>
                    <button
                      className="rbc-btn rbc-btn--primary"
                      disabled={Boolean(saving)}
                      onClick={() => handleSave(true)}
                    >
                      <IconCheck size={14}/>
                      {saving === 'publish' ? 'Publishing…' : (isBalanced ? 'Publish Rubric' : 'Fix Weights to Publish')}
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
      </main>

      {previewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Rubric Preview"
          onClick={() => setPreviewOpen(false)}
          style={{
            position:'fixed', inset:0, zIndex:80,
            background:'rgba(26,30,43,.45)', backdropFilter:'blur(4px)',
            display:'grid', placeItems:'center', padding:18,
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              width:'min(760px, 100%)', maxHeight:'88vh', overflow:'auto',
              background:'#fff', borderRadius:18, border:'1px solid var(--line)',
              boxShadow:'0 24px 60px rgba(26,30,43,.24)', display:'flex', flexDirection:'column',
            }}
          >
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'14px 18px', borderBottom:'1px solid var(--line)' }}>
              <div>
                <h3 style={{ fontSize:15, fontWeight:800 }}>{rubricName || 'Untitled Rubric'}</h3>
                <p style={{ fontSize:11, color:'var(--muted)' }}>{rubricCourseId} · {rubricVersion} · Total {total}%</p>
              </div>
              <button className="rbc-icon-btn" onClick={() => setPreviewOpen(false)} aria-label="Close preview">
                <IconX size={14}/>
              </button>
            </div>
            <div style={{ padding:16, display:'flex', flexDirection:'column', gap:10, background:'#FFFCF8' }}>
              {criteria.map((c, idx) => (
                <div key={c.id} className="card" style={{ padding:12, border:'1px solid #F2E6D8' }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:6 }}>
                    <strong style={{ fontSize:13 }}>{idx + 1}. {c.title}</strong>
                    <span className="rbc-weight-badge" style={{ background:'#EAF7F0', color:'#0E7A52', borderColor:'#C6E9D9' }}>
                      {c.weight}%
                    </span>
                  </div>
                  <p style={{ fontSize:11.5, color:'var(--muted)', marginBottom:8 }}>{c.intent}</p>
                  <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(120px, 1fr))', gap:6 }}>
                    {c.levels.map(l => (
                      <div key={l.score} style={{ background:'#FFFBF5', border:'1px solid #F2E6D8', borderRadius:8, padding:7 }}>
                        <div style={{ fontSize:10.5, fontWeight:800 }}>{l.score} · {l.label}</div>
                        <div style={{ fontSize:10, color:'var(--muted)', lineHeight:1.35, marginTop:2 }}>{l.desc}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div style={{ padding:'12px 18px', borderTop:'1px solid var(--line)', display:'flex', justifyContent:'flex-end' }}>
              <button className="rbc-btn rbc-btn--primary" onClick={() => setPreviewOpen(false)}>Close Preview</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="rbc-toast">{toast}</div>}
    </>
  )
}
