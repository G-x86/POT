import React, { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  IconX, IconInfo, IconChevronDown, IconUploadCloud, IconCheck, IconBrain,
  IconTarget, IconLightbulb, IconAlertTriangle, IconRefresh, IconSave,
  IconEye, IconArrowRight, IconMascot, IconBotSmall,
  IconLayers2, IconShieldCheck, IconBarChart2, IconEdit, IconSliders
} from '../components/Icons.jsx'
import CohortTopBar from '../components/CohortTopBar.jsx'
import CohortSidebar from '../components/CohortSidebar.jsx'
import { RUBRIC_PRESETS, getPreset, cloneCriteria } from '../rubrics.js'
import './CreateAssignment.css'

const COURSES = [
  'CS211 · Algorithm Design',
  'CS101 · Introduction to Programming',
  'CS310 · Operating Systems',
  'CS420 · Distributed Systems',
]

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

const INTENSITIES = [
  { key:'guided',   label:'Guided' },
  { key:'adaptive', label:'Adaptive' },
  { key:'deep',     label:'Deep Challenge' },
]

const GROUNDED_TOPICS = ['Concurrency concepts', 'Race conditions', 'Synchronization', 'Deadlock prevention']

const FLOW = [
  { title:'Initial Idea', sub:'',                       tone:'peach'  },
  { title:'Friction',     sub:'(Race Condition)',       tone:'orange' },
  { title:'Revision',     sub:'(Refine Approach)',      tone:'green'  },
  { title:'Resolution',   sub:'(Thread-Safe Design)',   tone:'green-strong' },
]

const formatSize = (bytes) => `${(bytes / 1024 / 1024).toFixed(1)} MB`

export default function CreateAssignment(){
  const navigate = useNavigate()
  const fileInput = useRef(null)
  const toastTimer = useRef(null)

  const [name, setName] = useState('Homework 03 — Concurrent Algorithms')
  const [course, setCourse] = useState(COURSES[0])
  const [description, setDescription] = useState('Design an algorithm that safely handles concurrent access to a shared resource.')
  const [file, setFile] = useState({ name:'CS211_Concurrency_Lecture.pdf', size:'4.8 MB' })
  const [rubricId, setRubricId] = useState(RUBRIC_PRESETS[0].id)
  const [criteria, setCriteria] = useState(() => cloneCriteria(RUBRIC_PRESETS[0]))
  const [tweaked, setTweaked] = useState(false)
  const [challengeFirst, setChallengeFirst] = useState(true)
  const [intensity, setIntensity] = useState('adaptive')
  const [menuOpen, setMenuOpen] = useState(false)
  const [toast, setToast] = useState('')

  const preset = getPreset(rubricId)
  const total = criteria.reduce((sum, c) => sum + c.weight, 0)
  const balanced = total === 100

  const pickRubric = (id) => {
    setRubricId(id)
    setCriteria(cloneCriteria(getPreset(id)))
    setTweaked(false)
  }
  const setWeight = (key, weight) => {
    setCriteria(cs => cs.map(c => (c.key === key ? { ...c, weight } : c)))
    setTweaked(true)
  }

  const say = (msg) => {
    setToast(msg)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 2400)
  }
  const close = () => navigate('/dashboard')

  const takeFile = (f) => {
    if(!f) return
    if(f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')) return say('PDF files only')
    if(f.size > 20 * 1024 * 1024) return say('File is larger than 20 MB')
    setFile({ name:f.name, size:formatSize(f.size) })
    say('Material uploaded — PoT is grounded')
  }

  const publish = () => {
    if(!name.trim()) return say('Give the assignment a name first')
    if(!description.trim()) return say('Add a description so PoT has context')
    if(!balanced) return say(`Rubric must total 100% — currently ${total}%`)
    say(`Published with "${preset.name}"${tweaked ? ' (customised)' : ''} — 142 students notified`)
  }

  return (
    <div className="app-shell ca-shell">
      <CohortTopBar menuOpen={menuOpen} onToggleMenu={() => setMenuOpen(v => !v)} onToast={say} />

      <div className="body-row">
        <CohortSidebar open={menuOpen} onToast={say} onClose={() => setMenuOpen(false)} />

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
                <div className="ca-field-row">
                  <label className="ca-field">
                    <span className="ca-label">Assignment Name</span>
                    <input className="ca-input" value={name} onChange={e => setName(e.target.value)}
                      placeholder="e.g. Homework 03" />
                  </label>
                  <label className="ca-field">
                    <span className="ca-label">Course</span>
                    <span className="ca-select-wrap">
                      <select className="ca-input ca-select" value={course} onChange={e => setCourse(e.target.value)}>
                        {COURSES.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                      <span className="ca-select-chev"><IconChevronDown size={14}/></span>
                    </span>
                  </label>
                </div>
                <label className="ca-field">
                  <span className="ca-label">Assignment Description</span>
                  <textarea className="ca-input ca-textarea" rows={5} value={description}
                    onChange={e => setDescription(e.target.value)}
                    placeholder="Describe the task the student must reason through." />
                </label>
                <p className="ca-hint">
                  <IconInfo size={13}/> This description becomes the initial context for the Socratic Tutor.
                </p>
              </section>

              {/* 3 — Reasoning rubric */}
              <section className="ca-card">
                <SectionHead n={3}>Reasoning Rubric</SectionHead>
                <h3 className="ca-sub-title">What Should Good Thinking Look Like?</h3>
                <p className="ca-sub-copy">Pick a rubric, then tune how much each reasoning signal counts.</p>

                <label className="ca-field">
                  <span className="ca-label">Rubric</span>
                  <span className="ca-select-wrap">
                    <select className="ca-input ca-select" value={rubricId} onChange={e => pickRubric(e.target.value)}>
                      {RUBRIC_PRESETS.map(p => (
                        <option key={p.id} value={p.id}>{p.name} — {p.note}</option>
                      ))}
                    </select>
                    <span className="ca-select-chev"><IconChevronDown size={14}/></span>
                  </span>
                </label>

                <div className="ca-rubric-meta">
                  <span><IconSliders size={13}/> {criteria.length} criteria</span>
                  {tweaked && <span className="ca-chip-custom">Customised</span>}
                  <button type="button" className="ca-reset" onClick={() => pickRubric(rubricId)} disabled={!tweaked}>
                    Reset to preset
                  </button>
                </div>

                <div className="ca-rubric">
                  {criteria.map(({ key, title, sub, icon, tone, weight }) => {
                    const Icon = CRITERION_ICONS[icon] || IconTarget
                    return (
                      <div className="ca-rubric-row" key={key} style={{ '--tone': tone }}>
                        <span className="ca-rubric-icon"><Icon size={16}/></span>
                        <div className="ca-rubric-text">
                          <strong>{title}</strong>
                          <small>{sub}</small>
                        </div>
                        <input
                          className="ca-range" type="range" min="0" max="100" step="5"
                          value={weight} aria-label={`${title} weight`}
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
                    <p className="ca-hint ca-hint--warn"><IconInfo size={13}/> Weights should add up to 100%.</p>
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
                      <input ref={fileInput} type="file" accept="application/pdf" hidden
                        onChange={e => { takeFile(e.target.files?.[0]); e.target.value = '' }} />
                    </div>

                    {file && (
                      <div className="ca-file">
                        <span className="ca-file__chip">PDF</span>
                        <div className="ca-file__text">
                          <strong title={file.name}>{file.name}</strong>
                          <small>{file.size}</small>
                        </div>
                        <span className="ca-file__ready"><IconCheck size={12}/> Ready</span>
                      </div>
                    )}

                    <div className={`ca-grounded ${file ? '' : 'is-empty'}`}>
                      {file
                        ? <><IconCheck size={14}/> AI Grounded</>
                        : <>Upload material to ground PoT</>}
                    </div>
                  </div>

                  <aside className="ca-context">
                    <div className="ca-context__head"><IconBrain size={16}/> AI Context Preview</div>
                    <p className="ca-context__label">PoT understands</p>
                    <ul className="ca-context__list">
                      {GROUNDED_TOPICS.map(t => (
                        <li key={t}><IconCheck size={12}/> {t}</li>
                      ))}
                    </ul>
                    <p className="ca-context__note">
                      AI questions will be generated from the assignment and uploaded learning materials.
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
                <strong>{name || 'Untitled assignment'}</strong>
                <p>{description || 'No description yet.'}</p>
              </div>

              <div className="ca-chat">
                <div className="ca-bubble">
                  <span className="ca-bubble__who"><IconBotSmall size={14}/> AI Tutor</span>
                  <p>What assumptions are you making about how the threads behave?</p>
                </div>
                <div className="ca-bubble ca-bubble--student">
                  <span className="ca-bubble__who">
                    <img src="https://i.pravatar.cc/100?img=12" alt="" /> Student
                  </span>
                  <p>I think each thread will access the resource one at a time.</p>
                </div>
              </div>

              <div className="ca-flow">
                <div className="ca-flow__row">
                  {FLOW.map((n, i) => (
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
            <button type="button" className="ca-btn" onClick={() => say('Saved as draft')}>
              <IconSave size={15}/> Save as Draft
            </button>
            <div className="ca-footer__right">
              <button type="button" className="ca-btn" onClick={() => say('Opening the student view…')}>
                <IconEye size={15}/> Preview Student View
              </button>
              <div className="ca-publish-wrap">
                <button type="button" className="ca-btn ca-btn--primary" onClick={publish}>
                  Publish Assignment <IconArrowRight size={16}/>
                </button>
                <small>142 students will receive this assignment</small>
              </div>
            </div>
          </footer>
        </main>
      </div>

      {toast && <div className="ca-toast">{toast}</div>}
    </div>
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
