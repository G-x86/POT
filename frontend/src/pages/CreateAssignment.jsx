import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import {
  IconX, IconInfo, IconChevronDown, IconUploadCloud, IconCheck, IconBrain,
  IconTarget, IconLightbulb, IconAlertTriangle, IconRefresh, IconSave,
  IconEye, IconArrowRight, IconMascot, IconBotSmall, IconCalendar, IconSparkles,
  IconLayers2, IconShieldCheck, IconBarChart2, IconEdit, IconSliders
} from '../components/Icons.jsx'
import {
  getCourses, getRubrics, getAssignments, createAssignment, generateAiQuestions,
} from '../lib/potApi.js'
import { RUBRIC_PRESETS, cloneCriteria } from '../rubrics.js'
import './CreateAssignment.css'

/* Criterion glyphs, keyed the same way the Rubric Builder keys them. */
const CRITERION_ICONS = {
  target:    IconTarget,
  lightbulb: IconLightbulb,
  alert:     IconAlertTriangle,
  refresh:   IconRefresh,
  layers:    IconLayers2,
  shield:    IconShieldCheck,
  chart:     IconBarChart2,
  edit:      IconEdit,
}

const TONE_PALETTE = ['#0E9F6B', '#FF6B11', '#2563EB', '#9333EA', '#E11D48', '#0891B2']

const TOPIC_SUGGESTIONS = [
  'Concurrency',
  'Graph',
  'Distributed',
  'Algorithms',
  'Cache',
  'Operating Systems',
  'General',
]

const INTENSITIES = [
  { key:'guided',   label:'Guided' },
  { key:'adaptive', label:'Adaptive' },
  { key:'deep',     label:'Deep Challenge' },
]

const DEFAULT_STEPS = [
  'ระบุสมมติฐานหลักและเงื่อนไขขอบเขตของปัญหา',
  'เสนอแนวทางแก้ปัญหาพร้อมอธิบายเหตุผลทีละขั้น',
  'วิเคราะห์จุดเสี่ยงหรือ trade-off เมื่อโหลดหรือข้อมูลเปลี่ยน',
]

const DEFAULT_CONSTRAINTS = [
  'อธิบายเหตุผลเป็นขั้นตอน ห้ามคัดลอกคำตอบสำเร็จรูป',
  'ระบุข้อจำกัดและกรณีสุดขอบ (edge case) ของวิธีที่เลือก',
].join('\n')

function defaultDueLocal(){
  const d = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
  d.setHours(23, 59, 0, 0)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const COURSE_CODE_PREFIX = {
  CS211: 'A',
  CS230: 'OS',
  CS245: 'SE',
  CS318: 'DS',
  CS201: 'DSA',
}

function suggestNextCode(assignments, courseCode = 'CS211'){
  const upperCourse = String(courseCode || 'CS211').toUpperCase()
  const fallbackPrefix = COURSE_CODE_PREFIX[upperCourse] || 'A'
  if(!Array.isArray(assignments) || assignments.length === 0) return `${fallbackPrefix}1`

  const prefixCounts = new Map()
  let maxNum = 0
  let dominantPrefix = fallbackPrefix
  let bestCount = 0

  for(const a of assignments){
    const m = String(a?.code || '').trim().match(/^([A-Za-z]+)(\d+)$/)
    if(!m) continue
    const prefix = m[1].toUpperCase()
    const num = Number(m[2])
    const cnt = (prefixCounts.get(prefix) || 0) + 1
    prefixCounts.set(prefix, cnt)
    if(cnt > bestCount){
      bestCount = cnt
      dominantPrefix = prefix
    }
    if(num > maxNum) maxNum = num
  }

  let prefixMax = 0
  for(const a of assignments){
    const m = String(a?.code || '').trim().match(/^([A-Za-z]+)(\d+)$/)
    if(m && m[1].toUpperCase() === dominantPrefix){
      prefixMax = Math.max(prefixMax, Number(m[2]))
    }
  }
  return `${dominantPrefix}${(prefixMax || maxNum) + 1}`
}

function normalizeRubric(raw, idx = 0){
  const list = Array.isArray(raw?.criteria) ? raw.criteria : []
  return {
    id: raw?.id || `rubric-${idx}`,
    name: raw?.name || 'Untitled Rubric',
    note: raw?.note || (raw?.version ? `${raw.version} · ${list.length} criteria` : `${list.length} criteria`),
    version: raw?.version || 'v1.0',
    criteria: list.map((c, i) => ({
      key: c.key || String(c.id || `c_${i}`),
      title: c.title || 'Criterion',
      sub: c.sub || c.intent || '',
      icon: c.icon || 'target',
      tone: c.tone || TONE_PALETTE[i % TONE_PALETTE.length],
      weight: Number(c.weight ?? 0),
      levels: Array.isArray(c.levels) ? c.levels : undefined,
    })),
  }
}

function normalizeCourse(raw){
  return {
    id: raw?.id || raw?.code || 'CS211',
    code: raw?.code || raw?.id || 'CS211',
    title: raw?.title || '',
    seatsTaken: raw?.seatsTaken ?? raw?.seats_taken ?? null,
  }
}

const formatSize = (bytes) => {
  if(!Number.isFinite(bytes)) return String(bytes || '')
  if(bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

const formatDuePreview = (val) => {
  if(!val) return 'ยังไม่กำหนด'
  const d = new Date(val)
  if(Number.isNaN(d.getTime())) return val
  return d.toLocaleDateString('th-TH', { day:'2-digit', month:'short', year:'numeric' })
}

export default function CreateAssignment(){
  const navigate = useNavigate()
  const outlet = useOutletContext() || {}
  const outletCourseId = outlet.selectedCourseId || 'CS211'
  const fileInput = useRef(null)
  const toastTimer = useRef(null)

  const [courses, setCourses] = useState(() => (
    Array.isArray(outlet.courses) && outlet.courses.length ? outlet.courses.map(normalizeCourse) : []
  ))
  const [rubrics, setRubrics] = useState(() => RUBRIC_PRESETS.map(normalizeRubric))
  const [loadingMeta, setLoadingMeta] = useState(true)

  const [courseId, setCourseId] = useState(outletCourseId)
  const [courseTouched, setCourseTouched] = useState(false)
  const [code, setCode] = useState(() => suggestNextCode(outlet.assignments, outletCourseId))
  const [codeTouched, setCodeTouched] = useState(false)
  const [topic, setTopic] = useState('Concurrency')
  const [title, setTitle] = useState('Homework 03 — Concurrent Algorithms')
  const [deadline, setDeadline] = useState(defaultDueLocal)
  const [goal, setGoal] = useState('วิเคราะห์การป้องกัน race condition และ trade-off ของการล็อกข้อมูล')
  const [description, setDescription] = useState('Design an algorithm that safely handles concurrent access to a shared resource.')
  const [starterPrompt, setStarterPrompt] = useState('คุณกำลังสมมติอะไรอยู่เกี่ยวกับลำดับการทำงานของ thread แต่ละตัวเมื่อเข้าถึงทรัพยากรร่วมกัน?')
  const [aiStarterAlts, setAiStarterAlts] = useState([])
  const [generatingStarter, setGeneratingStarter] = useState(false)
  const [steps, setSteps] = useState(DEFAULT_STEPS)
  const [constraintsText, setConstraintsText] = useState(DEFAULT_CONSTRAINTS)

  const [file, setFile] = useState(null)
  const [rubricId, setRubricId] = useState(RUBRIC_PRESETS[0].id)
  const [criteria, setCriteria] = useState(() => cloneCriteria(normalizeRubric(RUBRIC_PRESETS[0])))
  const [tweaked, setTweaked] = useState(false)
  const [challengeFirst, setChallengeFirst] = useState(true)
  const [intensity, setIntensity] = useState('adaptive')

  const [savingPhase, setSavingPhase] = useState('')
  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewReply, setPreviewReply] = useState('I think each thread will access the resource one at a time.')
  const [toast, setToast] = useState('')

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  useEffect(() => {
    if(courseTouched) return
    if(courses.length){
      const matched = courses.find(
        c => c.code.toUpperCase() === outletCourseId.toUpperCase() || c.id.toUpperCase() === outletCourseId.toUpperCase()
      )
      setCourseId(matched ? matched.id : outletCourseId)
    } else {
      setCourseId(outletCourseId)
    }
  }, [outletCourseId, courses, courseTouched])

  useEffect(() => {
    let alive = true
    getCourses()
      .then((coursesRes) => {
        if(!alive) return
        const rawCourses = Array.isArray(coursesRes) ? coursesRes : (coursesRes?.courses || [])
        if(rawCourses.length){
          setCourses(rawCourses.map(normalizeCourse))
        }
      })
      .catch(() => {})
    return () => { alive = false }
  }, [])

  const selectedCourse = useMemo(
    () => courses.find(c => c.id === courseId || c.code.toUpperCase() === String(courseId).toUpperCase()) || null,
    [courses, courseId]
  )
  const activeCourseCode = selectedCourse?.code || String(courseId || outletCourseId || 'CS211').toUpperCase()

  useEffect(() => {
    let alive = true
    setLoadingMeta(true)
    Promise.allSettled([
      getRubrics({ courseId: activeCourseCode }),
      getAssignments({ includeDrafts: true, courseId: activeCourseCode }),
    ]).then(([rubricsRes, assignmentsRes]) => {
      if(!alive) return
      if(rubricsRes.status === 'fulfilled'){
        const rawRubrics = Array.isArray(rubricsRes.value)
          ? rubricsRes.value
          : (rubricsRes.value?.rubrics || [])
        if(rawRubrics.length){
          const mapped = rawRubrics.map(normalizeRubric)
          setRubrics(mapped)
          setRubricId(mapped[0].id)
          setCriteria(cloneCriteria(mapped[0]))
          setTweaked(false)
        }
      }
      if(assignmentsRes.status === 'fulfilled' && !codeTouched){
        const rawAssignments = Array.isArray(assignmentsRes.value)
          ? assignmentsRes.value
          : (assignmentsRes.value?.assignments || [])
        setCode(suggestNextCode(rawAssignments, activeCourseCode))
      }
    }).finally(() => {
      if(alive) setLoadingMeta(false)
    })
    return () => { alive = false }
  }, [activeCourseCode, codeTouched])

  useEffect(() => {
    if(!previewOpen) return undefined
    const onKey = (e) => { if(e.key === 'Escape') setPreviewOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [previewOpen])

  const activeRubric = useMemo(
    () => rubrics.find(r => r.id === rubricId) || rubrics[0],
    [rubrics, rubricId]
  )

  const total = criteria.reduce((sum, c) => sum + Number(c.weight || 0), 0)
  const balanced = total === 100

  const validSteps = useMemo(
    () => steps.map(s => s.trim()).filter(Boolean),
    [steps]
  )
  const validConstraints = useMemo(
    () => constraintsText.split(/\r?\n/).map(s => s.trim()).filter(Boolean),
    [constraintsText]
  )
  const effectiveGoal = useMemo(() => {
    if(goal.trim()) return goal.trim()
    const firstLine = description.trim().split(/\r?\n/)[0] || ''
    return firstLine.slice(0, 120) || title.trim() || 'วิเคราะห์และอธิบายเหตุผลอย่างเป็นระบบ'
  }, [goal, description, title])

  const effectiveStarterPrompt = useMemo(() => {
    if(starterPrompt.trim()) return starterPrompt.trim()
    return `จากโจทย์ "${title.trim() || 'งานนี้'}" สมมติฐานแรกของคุณคืออะไร และทำไมแนวทางนั้นถึงน่าจะใช้ได้?`
  }, [starterPrompt, title])

  const contextItems = useMemo(() => {
    const items = [
      `หัวข้อ: ${topic.trim() || 'General'}`,
      `เป้าหมาย: ${effectiveGoal.length > 52 ? `${effectiveGoal.slice(0, 52)}…` : effectiveGoal}`,
      validSteps.length ? `ลำดับคิด ${validSteps.length} ขั้น` : 'เน้นถามไล่เหตุผลทีละขั้น',
    ]
    if(validConstraints.length){
      const firstC = validConstraints[0]
      items.push(`ข้อจำกัด: ${firstC.length > 44 ? `${firstC.slice(0, 44)}…` : firstC}`)
    }
    if(file?.name){
      items.push(`อ้างอิงไฟล์: ${file.name}`)
    }
    return items
  }, [topic, effectiveGoal, validSteps, validConstraints, file])

  const flowNodes = useMemo(() => [
    { title:'Initial Idea', sub:topic.trim() ? `(${topic.trim()})` : '', tone:'peach' },
    { title:'Friction',     sub:challengeFirst ? '(Challenge)' : '(Probe)', tone:'orange' },
    { title:'Revision',     sub:`(${intensity})`,                          tone:'green' },
    { title:'Resolution',   sub:'(Proof of Thought)',                      tone:'green-strong' },
  ], [topic, challengeFirst, intensity])

  const pickRubric = (id) => {
    const next = rubrics.find(r => r.id === id) || rubrics[0]
    if(!next) return
    setRubricId(next.id)
    setCriteria(cloneCriteria(next))
    setTweaked(false)
  }

  const setWeight = (key, weight) => {
    setCriteria(cs => cs.map(c => (c.key === key ? { ...c, weight } : c)))
    setTweaked(true)
  }

  const say = (msg) => {
    setToast(msg)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 2600)
  }

  const close = () => navigate('/assignments')

  const takeFile = (f) => {
    if(!f) return
    if(f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')) return say('PDF files only')
    if(f.size > 20 * 1024 * 1024) return say('File is larger than 20 MB')
    setFile({ name: f.name, size: f.size })
    say('Material uploaded — PoT is grounded')
  }

  const handleGenerateStarter = async () => {
    if(generatingStarter) return
    setGeneratingStarter(true)
    try {
      const res = await generateAiQuestions({
        title: title.trim() || 'Assignment',
        topic: topic.trim() || 'General',
        goal: effectiveGoal,
        statement: description.trim() || effectiveGoal,
        constraints: validConstraints,
        count: 3,
      })
      const items = Array.isArray(res?.questions) ? res.questions : []
      if(items.length){
        setStarterPrompt(items[0].text)
        setAiStarterAlts(items.map(q => q.text).filter(Boolean))
        say(res?.isLiveAI ? 'Gemini สร้างคำถามนำให้แล้ว' : 'สร้างคำถามนำตัวอย่างแล้ว (Local fallback)')
      } else {
        say('ไม่สามารถสร้างคำถามนำได้')
      }
    } catch (err) {
      say(err?.message || 'เรียก AI สร้างคำถามนำไม่สำเร็จ')
    } finally {
      setGeneratingStarter(false)
    }
  }

  const submitAssignmentForm = async (phase) => {
    if(savingPhase) return
    if(!code.trim()) return say('ระบุรหัสงานก่อน (เช่น A5)')
    if(!title.trim()) return say('Give the assignment a name first')
    if(!description.trim()) return say('Add a description so PoT has context')
    if(phase === 'open' && !balanced) return say(`Rubric must total 100% — currently ${total}%`)

    setSavingPhase(phase)
    try {
      const targetCourseCode = selectedCourse?.code || courseId || 'CS211'
      const payload = {
        code: code.trim().toUpperCase(),
        courseId: targetCourseCode,
        title: title.trim(),
        topic: topic.trim() || 'General',
        goal: effectiveGoal,
        statement: description.trim(),
        steps: validSteps.length ? validSteps : DEFAULT_STEPS,
        constraints: validConstraints,
        starterPrompt: effectiveStarterPrompt,
        deadline: deadline ? new Date(deadline).toISOString() : null,
        phase,
        rubricId: activeRubric?.id || null,
        rubricVersion: tweaked ? `${activeRubric?.version || 'v1.0'}-custom` : (activeRubric?.version || 'v1.0'),
        rubricCriteria: criteria.map(c => ({
          key: c.key,
          title: c.title,
          sub: c.sub,
          intent: c.sub,
          icon: c.icon,
          tone: c.tone,
          weight: Number(c.weight),
          ...(c.levels ? { levels: c.levels } : {}),
        })),
        socraticConfig: { challengeFirst, intensity },
        materialMeta: file ? { name: file.name, size: file.size } : null,
        summary: effectiveGoal,
        maxRounds: 3,
      }
      await createAssignment(payload)
      await outlet.refreshAssignments?.()
      say(
        phase === 'draft'
          ? `บันทึกร่าง ${payload.code} เรียบร้อยแล้ว`
          : `เผยแพร่งาน ${payload.code} ด้วย "${activeRubric?.name || 'Rubric'}" เรียบร้อยแล้ว`
      )
      window.setTimeout(() => navigate('/assignments'), 550)
    } catch (err) {
      say(err?.message || 'บันทึกงานไม่สำเร็จ ลองใหม่อีกครั้ง')
      setSavingPhase('')
    }
  }

  const recipientNote = selectedCourse?.seatsTaken != null
    ? `${selectedCourse.seatsTaken} students in ${selectedCourse.code} will receive this assignment`
    : `Enrolled students in ${selectedCourse?.code || courseId || 'this course'} will receive this assignment`

  return (
    <>
      <main className="main ca-main">
          <header className="ca-head">
            <div className="ca-head__mascot"><IconMascot size={64}/></div>
            <div className="ca-head__text">
              <h1>Create New Assignment</h1>
              <p>Design a learning task that reveals how students think — not just what they answer.</p>
            </div>
            <button className="ca-close" onClick={close} aria-label="Close">
              <IconX size={20}/>
            </button>
          </header>

          <div className="ca-cols">
            <div className="ca-col">

              {/* 1 — Assignment basics */}
              <section className="ca-card">
                <SectionHead n={1}>Assignment Basics</SectionHead>
                <div className="ca-field-row--3">
                  <label className="ca-field">
                    <span className="ca-label">Code</span>
                    <input
                      className="ca-input"
                      value={code}
                      onChange={e => { setCodeTouched(true); setCode(e.target.value) }}
                      placeholder="A5"
                    />
                  </label>
                  <label className="ca-field">
                    <span className="ca-label">Assignment Name</span>
                    <input
                      className="ca-input"
                      value={title}
                      onChange={e => setTitle(e.target.value)}
                      placeholder="e.g. Homework 03 — Concurrent Algorithms"
                    />
                  </label>
                  <label className="ca-field">
                    <span className="ca-label">Topic</span>
                    <input
                      className="ca-input"
                      list="ca-topic-options"
                      value={topic}
                      onChange={e => setTopic(e.target.value)}
                      placeholder="Concurrency, Graph, Distributed…"
                    />
                    <datalist id="ca-topic-options">
                      {TOPIC_SUGGESTIONS.map(t => <option key={t} value={t} />)}
                    </datalist>
                  </label>
                </div>

                <div className="ca-field-row">
                  <label className="ca-field">
                    <span className="ca-label">Course</span>
                    <span className="ca-select-wrap">
                      <select
                        className="ca-input ca-select"
                        value={selectedCourse?.id || courseId}
                        onChange={e => {
                          setCourseTouched(true)
                          setCodeTouched(false)
                          setCourseId(e.target.value)
                        }}
                        disabled={loadingMeta && courses.length === 0}
                      >
                        {courses.length === 0 ? (
                          <option value={courseId}>Loading courses…</option>
                        ) : courses.map(c => (
                          <option key={c.id} value={c.id}>{c.code} · {c.title}</option>
                        ))}
                      </select>
                      <span className="ca-select-chev"><IconChevronDown size={14}/></span>
                    </span>
                  </label>
                  <label className="ca-field">
                    <span className="ca-label">Due Date</span>
                    <input
                      type="datetime-local"
                      className="ca-input"
                      value={deadline}
                      onChange={e => setDeadline(e.target.value)}
                    />
                  </label>
                </div>

                <label className="ca-field">
                  <span className="ca-label">Learning Goal <small>(1-line goal on student Canvas card)</small></span>
                  <input
                    className="ca-input"
                    value={goal}
                    onChange={e => setGoal(e.target.value)}
                    placeholder="สรุปเป้าหมาย 1 บรรทัด — หากเว้นว่างจะดึงจากคำอธิบาย"
                  />
                </label>

                <label className="ca-field">
                  <span className="ca-label">Assignment Description</span>
                  <textarea
                    className="ca-input ca-textarea"
                    rows={4}
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    placeholder="Describe the task the student must reason through."
                  />
                </label>

                <div className="ca-field">
                  <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:8, flexWrap:'wrap' }}>
                    <span className="ca-label">Starter Prompt <small>(AI tutor opening question)</small></span>
                    <button
                      type="button"
                      className="ca-reset"
                      style={{ display:'inline-flex', alignItems:'center', gap:4, textDecoration:'none' }}
                      disabled={generatingStarter}
                      onClick={handleGenerateStarter}
                    >
                      <IconSparkles size={12}/>
                      {generatingStarter ? 'กำลังคิดคำถามนำ…' : '✨ ให้ Gemini ช่วยคิดคำถามนำ'}
                    </button>
                  </div>
                  <input
                    className="ca-input"
                    value={starterPrompt}
                    onChange={e => setStarterPrompt(e.target.value)}
                    placeholder="คำถามแรกที่ AI ติวเตอร์จะถามนักศึกษาเมื่อเปิดงาน"
                  />
                  {aiStarterAlts.length > 1 && (
                    <div style={{ display:'flex', flexWrap:'wrap', gap:6, marginTop:4 }}>
                      {aiStarterAlts.map((alt, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setStarterPrompt(alt)}
                          style={{
                            fontSize:11, textAlign:'left', padding:'4px 8px', borderRadius:999,
                            border: starterPrompt === alt ? '1px solid var(--orange-500)' : '1px solid var(--line)',
                            background: starterPrompt === alt ? 'var(--orange-50)' : '#FAF8F5',
                            color: starterPrompt === alt ? 'var(--orange-600)' : 'var(--muted)',
                            cursor:'pointer', maxWidth:'100%', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap',
                          }}
                          title={alt}
                        >
                          ตัวเลือก {idx + 1}: {alt}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="ca-field">
                  <span className="ca-label">3 Reasoning Steps</span>
                  <div className="ca-steps">
                    {steps.map((s, idx) => (
                      <div key={idx} className="ca-step-item">
                        <span className="ca-step-num">{idx + 1}</span>
                        <input
                          className="ca-input"
                          value={s}
                          onChange={e => {
                            const next = [...steps]
                            next[idx] = e.target.value
                            setSteps(next)
                          }}
                          placeholder={`Step ${idx + 1}`}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <label className="ca-field">
                  <span className="ca-label">Constraints <small>(one per line)</small></span>
                  <textarea
                    className="ca-input"
                    rows={2}
                    value={constraintsText}
                    onChange={e => setConstraintsText(e.target.value)}
                    placeholder="ข้อจำกัดของโจทย์ แยกบรรทัดละ 1 ข้อ"
                  />
                </label>

                <p className="ca-hint">
                  <IconInfo size={13}/> Description, goal, steps, and constraints become the live context for the Socratic Tutor.
                </p>
              </section>

              {/* 3 — Reasoning rubric */}
              <section className="ca-card">
                <SectionHead n={3}>Reasoning Rubric</SectionHead>
                <h3 className="ca-sub-title">What Should Good Thinking Look Like?</h3>
                <p className="ca-sub-copy">Pick a rubric from your library, then tune how much each reasoning signal counts.</p>

                <label className="ca-field">
                  <span className="ca-label">Rubric</span>
                  <span className="ca-select-wrap">
                    <select
                      className="ca-input ca-select"
                      value={activeRubric?.id || rubricId}
                      onChange={e => pickRubric(e.target.value)}
                    >
                      {rubrics.map(p => (
                        <option key={p.id} value={p.id}>{p.name} — {p.note}</option>
                      ))}
                    </select>
                    <span className="ca-select-chev"><IconChevronDown size={14}/></span>
                  </span>
                </label>

                <div className="ca-rubric-meta">
                  <span><IconSliders size={13}/> {criteria.length} criteria</span>
                  {tweaked && <span className="ca-chip-custom">Customised</span>}
                  <button
                    type="button"
                    className="ca-reset"
                    onClick={() => pickRubric(activeRubric?.id || rubricId)}
                    disabled={!tweaked}
                  >
                    Reset to preset
                  </button>
                </div>

                <div className="ca-rubric">
                  {criteria.map(({ key, title: cTitle, sub, icon, tone, weight }) => {
                    const Icon = CRITERION_ICONS[icon] || IconTarget
                    return (
                      <div className="ca-rubric-row" key={key} style={{ '--tone': tone }}>
                        <span className="ca-rubric-icon"><Icon size={16}/></span>
                        <div className="ca-rubric-text">
                          <strong>{cTitle}</strong>
                          <small>{sub}</small>
                        </div>
                        <input
                          className="ca-range" type="range" min="0" max="100" step="5"
                          value={weight} aria-label={`${cTitle} weight`}
                          onChange={e => setWeight(key, Number(e.target.value))}
                        />
                        <span className="ca-rubric-pct">{weight}%</span>
                      </div>
                    )
                  })}
                </div>

                <div className="ca-balance">
                  <div className="ca-balance__top">
                    <span className="ca-balance__label">Rubric Balance</span>
                    <span className={`ca-balance__total ${balanced ? '' : 'is-off'}`}>{total}%</span>
                  </div>
                  <div className="ca-balance__bar">
                    {criteria.map(({ key, tone, weight }) => (
                      <i key={key} style={{ flexGrow: weight, background: tone }} />
                    ))}
                  </div>
                  <div className="ca-balance__scale">
                    <span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span>
                  </div>
                  {!balanced && (
                    <p className="ca-hint ca-hint--warn"><IconInfo size={13}/> Weights should add up to 100% before publishing.</p>
                  )}
                </div>
              </section>
            </div>

            <div className="ca-col">

              {/* 2 — Learning materials */}
              <section className="ca-card">
                <SectionHead n={2}>Learning Materials</SectionHead>
                <p className="ca-sub-copy">Upload course materials so PoT can ground its questions in what students were taught.</p>

                <div className="ca-materials">
                  <div className="ca-upload-side">
                    <div
                      className="ca-drop"
                      onDragOver={e => e.preventDefault()}
                      onDrop={e => { e.preventDefault(); takeFile(e.dataTransfer.files?.[0]) }}
                    >
                      <span className="ca-drop__icon"><IconUploadCloud size={26}/></span>
                      <p>Drop syllabus, lecture slides,<br/>or reference PDF here</p>
                      <button type="button" className="ca-browse" onClick={() => fileInput.current?.click()}>
                        or Browse Files
                      </button>
                      <small>PDF · Maximum 20 MB</small>
                      <input
                        ref={fileInput} type="file" accept="application/pdf" hidden
                        onChange={e => { takeFile(e.target.files?.[0]); e.target.value = '' }}
                      />
                    </div>

                    {file && (
                      <div className="ca-file">
                        <span className="ca-file__chip">PDF</span>
                        <div className="ca-file__text">
                          <strong title={file.name}>{file.name}</strong>
                          <small>{formatSize(file.size)}</small>
                        </div>
                        <span className="ca-file__ready"><IconCheck size={12}/> Ready</span>
                        <button
                          type="button"
                          className="ca-file__remove"
                          aria-label="Remove uploaded file"
                          onClick={() => setFile(null)}
                        >
                          <IconX size={12}/>
                        </button>
                      </div>
                    )}

                    <div className={`ca-grounded ${file ? '' : 'is-empty'}`}>
                      {file
                        ? <><IconCheck size={14}/> AI Grounded · {file.name}</>
                        : <>Optional — Upload PDF or rely on brief context</>}
                    </div>
                  </div>

                  <aside className="ca-context">
                    <div className="ca-context__head"><IconBrain size={16}/> AI Context Preview</div>
                    <p className="ca-context__label">PoT understands</p>
                    <ul className="ca-context__list">
                      {contextItems.map(item => (
                        <li key={item}><IconCheck size={12}/> {item}</li>
                      ))}
                    </ul>
                    <p className="ca-context__note">
                      AI questions will be generated from {file ? `${file.name} and ` : ''}the assignment brief, steps, and constraints.
                    </p>
                  </aside>
                </div>
              </section>

              {/* 4 — Socratic behavior */}
              <section className="ca-card">
                <SectionHead n={4}>Socratic Behavior</SectionHead>

                <div className="ca-toggle-row">
                  <span>Challenge reasoning before giving feedback</span>
                  <button
                    type="button"
                    className={`ca-toggle ${challengeFirst ? 'is-on' : ''}`}
                    role="switch" aria-checked={challengeFirst}
                    aria-label="Challenge reasoning before giving feedback"
                    onClick={() => setChallengeFirst(v => !v)}
                  ><i/></button>
                </div>

                <label className="ca-field">
                  <span className="ca-label">Question Intensity</span>
                  <span className="ca-select-wrap">
                    <select className="ca-input ca-select" value={intensity} onChange={e => setIntensity(e.target.value)}>
                      {INTENSITIES.map(i => <option key={i.key} value={i.key}>{i.label}</option>)}
                    </select>
                    <span className="ca-select-chev"><IconChevronDown size={14}/></span>
                  </span>
                </label>

                <div className="ca-segmented">
                  {INTENSITIES.map(i => (
                    <button
                      key={i.key} type="button"
                      className={`ca-seg ${intensity === i.key ? 'is-active' : ''}`}
                      aria-pressed={intensity === i.key}
                      onClick={() => setIntensity(i.key)}
                    >{i.label}</button>
                  ))}
                </div>

                <div className="ca-note">
                  <span className="ca-note__icon"><IconInfo size={15}/></span>
                  <p>
                    PoT will never reveal the solution directly.<br/>
                    It will ask questions that expose assumptions, contradictions, edge cases, and reasoning gaps.
                  </p>
                </div>
              </section>
            </div>
          </div>

          {/* 5 — Student experience preview */}
          <section className="ca-card ca-preview">
            <SectionHead n={5}>Student Experience Preview</SectionHead>

            <div className="ca-preview-grid">
              <div className="ca-mini-task">
                <strong>{code ? `${code} · ` : ''}{title || 'Untitled assignment'}</strong>
                <p>{effectiveGoal}</p>
              </div>

              <div className="ca-chat">
                <div className="ca-bubble">
                  <span className="ca-bubble__who"><IconBotSmall size={14}/> AI Tutor</span>
                  <p>{effectiveStarterPrompt}</p>
                </div>
                <div className="ca-bubble ca-bubble--student">
                  <span className="ca-bubble__who">Student</span>
                  <p>{previewReply || 'Student reasoning response appears here…'}</p>
                </div>
              </div>

              <div className="ca-flow">
                <div className="ca-flow__row">
                  {flowNodes.map((n, i) => (
                    <React.Fragment key={n.title}>
                      {i > 0 && <span className="ca-flow__arrow" aria-hidden="true">&rarr;</span>}
                      <div className={`ca-node ca-node--${n.tone}`}>
                        <strong>{n.title}</strong>
                        {n.sub && <small>{n.sub}</small>}
                      </div>
                    </React.Fragment>
                  ))}
                </div>
                <svg className="ca-flow__loop" viewBox="0 0 400 24" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M6 3 V15 H394 V3" fill="none" stroke="#D9D2C8" strokeWidth="1.3" strokeDasharray="5 5"/>
                  <path d="M2 8 L6 3 L10 8" fill="none" stroke="#D9D2C8" strokeWidth="1.3"/>
                  <path d="M200 3 V15" fill="none" stroke="#D9D2C8" strokeWidth="1.3" strokeDasharray="5 5"/>
                </svg>
                <p className="ca-flow__caption">Students will solve the problem through iterative Socratic dialogue.</p>
              </div>
            </div>
          </section>

          <footer className="ca-footer">
            <button
              type="button"
              className="ca-btn"
              disabled={Boolean(savingPhase)}
              onClick={() => submitAssignmentForm('draft')}
            >
              <IconSave size={15}/> {savingPhase === 'draft' ? 'Saving Draft…' : 'Save as Draft'}
            </button>
            <div className="ca-footer__right">
              <button type="button" className="ca-btn" onClick={() => setPreviewOpen(true)}>
                <IconEye size={15}/> Preview Student View
              </button>
              <div className="ca-publish-wrap">
                <button
                  type="button"
                  className="ca-btn ca-btn--primary"
                  disabled={Boolean(savingPhase)}
                  onClick={() => submitAssignmentForm('open')}
                >
                  {savingPhase === 'open' ? 'Publishing…' : 'Publish Assignment'} <IconArrowRight size={16}/>
                </button>
                <small>{recipientNote}</small>
              </div>
            </div>
          </footer>
      </main>

      {previewOpen && (
        <div
          className="ca-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Student Experience Preview"
          onClick={() => setPreviewOpen(false)}
        >
          <div className="ca-modal" onClick={e => e.stopPropagation()}>
            <div className="ca-modal__head">
              <h3>
                <IconEye size={16}/> Student Canvas Preview
                <span className="ca-modal__badge">{selectedCourse?.code || courseId}</span>
              </h3>
              <button type="button" className="ca-close" onClick={() => setPreviewOpen(false)} aria-label="Close preview">
                <IconX size={18}/>
              </button>
            </div>

            <div className="ca-modal__body">
              <div className="ca-modal__brief">
                <div className="ca-modal__brief-top">
                  <span className="ca-modal__code">{code || 'A5'}</span>
                  <strong>{title || 'Untitled assignment'}</strong>
                  <span className="ca-modal__topic">{topic || 'General'}</span>
                  <span className="ca-modal__due"><IconCalendar size={12}/> กำหนดส่ง {formatDuePreview(deadline)}</span>
                </div>
                <div className="ca-modal__goal">เป้าหมาย: {effectiveGoal}</div>
                <p className="ca-modal__stmt">{description || 'No description yet.'}</p>

                <div className="ca-modal__cols">
                  <div className="ca-modal__box">
                    <h4>ขั้นตอนการคิด</h4>
                    <ol>
                      {(validSteps.length ? validSteps : DEFAULT_STEPS).map((s, idx) => (
                        <li key={idx}>{s}</li>
                      ))}
                    </ol>
                  </div>
                  <div className="ca-modal__box">
                    <h4>ข้อจำกัด (Constraints)</h4>
                    <ul>
                      {(validConstraints.length ? validConstraints : ['ตอบเป็นเหตุผลเป็นขั้นตอน']).map((c, idx) => (
                        <li key={idx}>{c}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="ca-modal__rubric-pills">
                  {criteria.map(c => (
                    <span key={c.key}>{c.title} · {c.weight}%</span>
                  ))}
                </div>
              </div>

              <div className="ca-modal__tutor">
                <div className="ca-bubble">
                  <span className="ca-bubble__who"><IconBotSmall size={14}/> AI Socratic Tutor ({intensity})</span>
                  <p>{effectiveStarterPrompt}</p>
                </div>
                <label className="ca-field">
                  <span className="ca-label">Try typing a sample student hypothesis</span>
                  <input
                    className="ca-input"
                    value={previewReply}
                    onChange={e => setPreviewReply(e.target.value)}
                    placeholder="Type how a student might answer…"
                  />
                </label>
              </div>
            </div>

            <div className="ca-modal__foot">
              <span style={{ fontSize: 11, color: 'var(--muted)' }}>
                {challengeFirst ? 'Challenge-first mode enabled' : 'Supportive probe mode'} · {total}% rubric balance
              </span>
              <button type="button" className="ca-btn ca-btn--primary" onClick={() => setPreviewOpen(false)}>
                กลับไปแก้ไข
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="ca-toast">{toast}</div>}
    </>
  )
}

function SectionHead({ n, children }){
  return (
    <div className="ca-sec-head">
      <span className="ca-sec-num">{n}</span>
      <h2>{children}</h2>
    </div>
  )
}
