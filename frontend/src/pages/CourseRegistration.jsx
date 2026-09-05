import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import TopBar from '../components/TopBar.jsx';
import SideRail from '../components/SideRail.jsx';
import {
  IconCheck,
  IconPlus,
  IconAlert,
  IconHistory,
  IconTrophy,
  IconStats,
  IconShield,
  IconTimer,
  IconSpark,
  IconResources,
} from '../components/PotIcons.jsx';
import './CourseRegistration.css';

const MOCK_COURSES = [
  {
    id: 'cs211',
    code: 'CS211',
    title: 'Algorithm Design',
    dept: 'CS',
    level: '200',
    instructor: 'Dr. Nattapong K.',
    avatar: 'NK',
    credits: 3,
    schedule: 'Mon/Wed 10:00–11:30',
    location: 'S-201',
    seatsTotal: 80,
    seatsTaken: 62,
    prerequisites: [],
    description: 'Design and analysis of algorithms, divide-and-conquer, DP, graph algorithms.',
    rating: 4.8,
    reviews: 124,
    tags: ['Core', 'Theory'],
  },
  {
    id: 'cs230',
    code: 'CS230',
    title: 'Operating Systems',
    dept: 'CS',
    level: '200',
    instructor: 'Dr. Sirin P.',
    avatar: 'SP',
    credits: 3,
    schedule: 'Tue/Thu 13:00–14:30',
    location: 'S-105',
    seatsTotal: 60,
    seatsTaken: 58,
    prerequisites: ['CS211'],
    description: 'Processes, threads, scheduling, memory management, file systems.',
    rating: 4.6,
    reviews: 89,
    tags: ['Core', 'Systems'],
  },
  {
    id: 'cs318',
    code: 'CS318',
    title: 'Distributed Systems',
    dept: 'CS',
    level: '300',
    instructor: 'Prof. Ananda R.',
    avatar: 'AR',
    credits: 3,
    schedule: 'Mon/Wed 14:00–15:30',
    location: 'L-302',
    seatsTotal: 45,
    seatsTaken: 45,
    prerequisites: ['CS230'],
    description: 'Consensus, replication, fault tolerance, distributed storage.',
    rating: 4.9,
    reviews: 56,
    tags: ['Advanced', 'Systems'],
  },
  {
    id: 'cs201',
    code: 'CS201',
    title: 'Data Structures',
    dept: 'CS',
    level: '200',
    instructor: 'Dr. Chaya M.',
    avatar: 'CM',
    credits: 3,
    schedule: 'Tue/Thu 09:00–10:30',
    location: 'S-201',
    seatsTotal: 90,
    seatsTaken: 71,
    prerequisites: [],
    description: 'Lists, trees, graphs, hashing, balanced structures.',
    rating: 4.7,
    reviews: 203,
    tags: ['Core'],
  },
  {
    id: 'cs261',
    code: 'CS261',
    title: 'Database Systems',
    dept: 'CS',
    level: '200',
    instructor: 'Dr. Karin L.',
    avatar: 'KL',
    credits: 3,
    schedule: 'Mon/Wed 09:00–10:30',
    location: 'L-101',
    seatsTotal: 70,
    seatsTaken: 42,
    prerequisites: ['CS201'],
    description: 'Relational model, SQL, indexing, transactions, normal forms.',
    rating: 4.5,
    reviews: 67,
    tags: ['Systems'],
  },
  {
    id: 'cs301',
    code: 'CS301',
    title: 'Machine Learning',
    dept: 'CS',
    level: '300',
    instructor: 'Dr. Pim N.',
    avatar: 'PN',
    credits: 3,
    schedule: 'Tue/Thu 14:30–16:00',
    location: 'AI-201',
    seatsTotal: 50,
    seatsTaken: 48,
    prerequisites: ['CS211', 'MA201'],
    description: 'Supervised/unsupervised learning, neural nets, evaluation.',
    rating: 4.9,
    reviews: 142,
    tags: ['AI', 'Advanced'],
  },
  {
    id: 'ma201',
    code: 'MA201',
    title: 'Linear Algebra',
    dept: 'MA',
    level: '200',
    instructor: 'Dr. Somchai T.',
    avatar: 'ST',
    credits: 3,
    schedule: 'Mon/Wed/Fri 11:00–12:00',
    location: 'M-201',
    seatsTotal: 120,
    seatsTaken: 88,
    prerequisites: [],
    description: 'Vector spaces, matrices, eigenvalues, applications.',
    rating: 4.3,
    reviews: 98,
    tags: ['Math'],
  },
  {
    id: 'cs245',
    code: 'CS245',
    title: 'Software Engineering',
    dept: 'CS',
    level: '200',
    instructor: 'Dr. Emily W.',
    avatar: 'EW',
    credits: 3,
    schedule: 'Fri 13:00–16:00',
    location: 'S-301',
    seatsTotal: 65,
    seatsTaken: 33,
    prerequisites: ['CS201'],
    description: 'Agile, testing, CI/CD, design patterns, teamwork.',
    rating: 4.4,
    reviews: 76,
    tags: ['Project'],
  },
  {
    id: 'cs350',
    code: 'CS350',
    title: 'Computer Networks',
    dept: 'CS',
    level: '300',
    instructor: 'Dr. Kenji H.',
    avatar: 'KH',
    credits: 3,
    schedule: 'Tue/Thu 10:30–12:00',
    location: 'N-201',
    seatsTotal: 55,
    seatsTaken: 21,
    prerequisites: ['CS230'],
    description: 'Protocols, routing, congestion, security, wireless.',
    rating: 4.6,
    reviews: 61,
    tags: ['Systems'],
  },
];

const DEPTS = ['All', 'CS', 'MA'];
const LEVELS = ['All', '200', '300'];

function SearchIcon(props){
  return (
    <svg viewBox="0 0 24 24" width={props.size||16} height={props.size||16} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>
    </svg>
  );
}

export default function CourseRegistration(){
  const navigate = useNavigate();
  const [section, setSection] = useState('courses');
  const [query, setQuery] = useState('');
  const [dept, setDept] = useState('All');
  const [level, setLevel] = useState('All');
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [sortBy, setSortBy] = useState('recommended');
  const [view, setView] = useState('grid');
  const [enrolledIds, setEnrolledIds] = useState(new Set(['cs201']));
  const [waitlistedIds, setWaitlistedIds] = useState(new Set());
  const [toast, setToast] = useState(null);
  const [showCartMobile, setShowCartMobile] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(()=> setToast(null), 2400);
  };

  const toggleEnroll = (c) => {
    if(enrolledIds.has(c.id)){
      const next = new Set(enrolledIds);
      next.delete(c.id);
      setEnrolledIds(next);
      showToast(`Dropped ${c.code}`);
      return;
    }
    if(c.seatsTaken >= c.seatsTotal){
      if(waitlistedIds.has(c.id)){
        const next = new Set(waitlistedIds);
        next.delete(c.id);
        setWaitlistedIds(next);
        showToast(`Left waitlist ${c.code}`);
      } else {
        const next = new Set(waitlistedIds);
        next.add(c.id);
        setWaitlistedIds(next);
        showToast(`Waitlisted ${c.code} (#${c.seatsTaken - c.seatsTotal + 1})`);
      }
      return;
    }
    const hasPrereq = c.prerequisites.every(p => {
      const code = p;
      return enrolledIds.has(code.toLowerCase()) || MOCK_COURSES.find(x=>x.code===code && enrolledIds.has(x.id));
    });
    // allow but warn if missing prereq - still enroll for demo
    if(!hasPrereq && c.prerequisites.length>0){
      showToast(`Enrolled ${c.code} — missing prereq ${c.prerequisites.join(', ')} (advisor approval needed)`);
    } else {
      showToast(`Enrolled ${c.code}`);
    }
    const next = new Set(enrolledIds);
    next.add(c.id);
    setEnrolledIds(next);
  };

  const filtered = useMemo(()=>{
    let list = [...MOCK_COURSES];
    if(query.trim()){
      const q = query.toLowerCase();
      list = list.filter(c => c.code.toLowerCase().includes(q) || c.title.toLowerCase().includes(q) || c.instructor.toLowerCase().includes(q) || c.description.toLowerCase().includes(q));
    }
    if(dept!=='All') list = list.filter(c=>c.dept===dept);
    if(level!=='All') list = list.filter(c=>c.level===level);
    if(onlyOpen) list = list.filter(c=> c.seatsTaken < c.seatsTotal);
    if(sortBy==='recommended') list.sort((a,b)=> b.rating - a.rating);
    else if(sortBy==='seats') list.sort((a,b)=> (a.seatsTotal - a.seatsTaken) - (b.seatsTotal - b.seatsTaken));
    else if(sortBy==='credits') list.sort((a,b)=> a.credits - b.credits);
    else if(sortBy==='code') list.sort((a,b)=> a.code.localeCompare(b.code));
    return list;
  }, [query, dept, level, onlyOpen, sortBy]);

  const enrolledCourses = MOCK_COURSES.filter(c=> enrolledIds.has(c.id));
  const waitlistedCourses = MOCK_COURSES.filter(c=> waitlistedIds.has(c.id));
  const totalCredits = enrolledCourses.reduce((s,c)=> s + c.credits, 0);
  const creditLimit = 18;
  const creditPct = Math.min(100, (totalCredits/creditLimit)*100);

  const handleSection = (id) => {
    if(id==='courses') { setSection('courses'); return; }
    if(id==='canvas' || id==='progress' || id==='history'){
      navigate('/');
      return;
    }
    showToast(`${id} — Coming soon`);
  };

  return (
    <div className="pot-shell">
      <div className="pot-ambient" aria-hidden><span/><span/><span/></div>
      <TopBar onGenerate={()=> showToast('Registration — use Enroll buttons')} generating={false} />
      <div className="pot-body">
        <SideRail active={section} onChange={handleSection} />
        <div className="pot-work">
          <div className="pot-panels" data-view="progress">
            <section className="pot-panel pot-enter" style={{'--d':'80ms'}}>
              <div className="pot-panel-head">
                <h2 className="pot-panel-title">Course Registration</h2>
                <span className="pot-hint" aria-hidden>?</span>
                <div className="pot-spacer" />
                <span className="pot-chip pot-live"><i aria-hidden/> Fall 2025 · Open</span>
                <span className="cr-head-credits">Enrolled: <b>{enrolledCourses.length}</b> · {totalCredits} cr</span>
                <button type="button" className="pot-ghost-btn cr-cart-toggle" onClick={()=> setShowCartMobile(v=>!v)}>
                  <IconResources size={14}/> Cart ({enrolledCourses.length})
                </button>
              </div>

              <div className="cr-scroll">
                {/* hero stats */}
                <div className="cr-hero">
                  <div className="cr-hero__text">
                    <h3>Build your semester</h3>
                    <p>Search, filter and enroll — seats update live. Max {creditLimit} credits. Prerequisites are checked instantly.</p>
                    <div className="cr-hero__chips">
                      <span><IconCheck size={12}/> {enrolledCourses.length} enrolled</span>
                      <span><IconAlert size={12}/> {waitlistedCourses.length} waitlisted</span>
                      <span><IconTrophy size={12}/> {filtered.length} available</span>
                    </div>
                  </div>
                  <div className="cr-hero__meter">
                    <div className="cr-ring" style={{'--p': creditPct}}>
                      <svg viewBox="0 0 120 120" aria-hidden>
                        <circle cx="60" cy="60" r="46" className="cr-ring__track"/>
                        <circle cx="60" cy="60" r="46" className="cr-ring__val" style={{'--to': `${2*Math.PI*46*(1-creditPct/100)}`}}/>
                      </svg>
                      <span className="cr-ring__read"><b>{totalCredits}</b><em>/{creditLimit}</em><small>credits</small></span>
                    </div>
                    <div className="cr-meter__meta">
                      <div className="cr-meter__bar"><i style={{width:`${creditPct}%`}}/></div>
                      <span>{creditLimit - totalCredits} credits remaining</span>
                    </div>
                  </div>
                </div>

                {/* filter bar */}
                <div className="cr-filter">
                  <div className="cr-search">
                    <SearchIcon size={14}/>
                    <input placeholder="Search code, title, instructor…" value={query} onChange={e=> setQuery(e.target.value)} />
                    {query && <button className="cr-clear" onClick={()=> setQuery('')} aria-label="clear">×</button>}
                  </div>
                  <div className="cr-filters">
                    <label className="cr-select">
                      <select value={dept} onChange={e=> setDept(e.target.value)}>
                        {DEPTS.map(d=> <option key={d} value={d}>{d==='All'?'All Depts':d}</option>)}
                      </select>
                    </label>
                    <label className="cr-select">
                      <select value={level} onChange={e=> setLevel(e.target.value)}>
                        {LEVELS.map(l=> <option key={l} value={l}>{l==='All'?'All Levels':`${l}-level`}</option>)}
                      </select>
                    </label>
                    <label className="cr-toggle">
                      <input type="checkbox" checked={onlyOpen} onChange={e=> setOnlyOpen(e.target.checked)} />
                      <span>Only open</span>
                    </label>
                    <label className="cr-select">
                      <select value={sortBy} onChange={e=> setSortBy(e.target.value)}>
                        <option value="recommended">Recommended</option>
                        <option value="seats">Most seats</option>
                        <option value="code">Code A→Z</option>
                        <option value="credits">Credits</option>
                      </select>
                    </label>
                    <div className="cr-view">
                      <button className={view==='grid'?'is-on':''} onClick={()=> setView('grid')} aria-label="grid">Grid</button>
                      <button className={view==='list'?'is-on':''} onClick={()=> setView('list')} aria-label="list">List</button>
                    </div>
                  </div>
                </div>

                <div className="cr-layout">
                  <div className={view==='grid'?'cr-grid':'cr-list'}>
                    {filtered.length===0 ? (
                      <div className="cr-empty pot-enter" style={{'--d':'120ms'}}>
                        <IconAlert size={22}/>
                        <h4>No courses match</h4>
                        <p>Try clearing filters or searching another code.</p>
                        <button className="pot-ghost-btn" onClick={()=>{setQuery(''); setDept('All'); setLevel('All'); setOnlyOpen(false);}}>Clear filters</button>
                      </div>
                    ) : filtered.map((c,i)=>{
                      const isEnrolled = enrolledIds.has(c.id);
                      const isWaitlisted = waitlistedIds.has(c.id);
                      const seatsLeft = c.seatsTotal - c.seatsTaken;
                      const pct = Math.round((c.seatsTaken / c.seatsTotal)*100);
                      const isFull = seatsLeft <= 0;
                      const canEnroll = !isEnrolled && !isFull;
                      let status = 'Open';
                      let tone = 'ok';
                      if(isEnrolled){ status='Enrolled'; tone='ok'; }
                      else if(isWaitlisted){ status='Waitlisted'; tone='warn'; }
                      else if(isFull){ status='Full'; tone='idle'; }
                      else if(seatsLeft <=5){ status=`${seatsLeft} left`; tone='warn'; }
                      return (
                        <article key={c.id} className={`cr-card pot-enter ${isEnrolled?'is-enrolled':''}`} style={{'--d':`${120+i*45}ms`}} data-tone={tone}>
                          <div className="cr-card__top">
                            <span className="cr-code" data-tone={tone}>{c.code}</span>
                            <span className="cr-credits">{c.credits} cr</span>
                            <span className="cr-status" data-tone={tone}>{status}</span>
                          </div>
                          <h4 className="cr-title">{c.title}</h4>
                          <div className="cr-instructor">
                            <span className="cr-avatar">{c.avatar}</span>
                            <span>{c.instructor}</span>
                            <span className="cr-rating"><IconTrophy size={11}/> {c.rating} <em>({c.reviews})</em></span>
                          </div>
                          <p className="cr-desc">{c.description}</p>
                          <div className="cr-meta">
                            <span><IconTimer size={12}/> {c.schedule}</span>
                            <span><IconHistory size={12}/> {c.location}</span>
                          </div>
                          {c.prerequisites.length>0 && (
                            <div className="cr-prereq">
                              {c.prerequisites.map(p=> <span key={p} className="cr-prereq__tag">{p}</span>)}
                            </div>
                          )}
                          <div className="cr-tags">
                            {c.tags.map(t=> <span key={t} className="cr-tag">{t}</span>)}
                            <span className="cr-tag cr-tag--dept">{c.dept} {c.level}</span>
                          </div>
                          <div className="cr-seats">
                            <div className="cr-seats__head"><span>Seats {c.seatsTaken}/{c.seatsTotal}</span><span>{pct}% filled</span></div>
                            <div className="cr-seats__bar"><i style={{width:`${pct}%`}} data-tone={tone}/></div>
                          </div>
                          <div className="cr-card__actions">
                            <button
                              className={isEnrolled ? 'cr-btn cr-btn--enrolled' : isWaitlisted ? 'cr-btn cr-btn--wait' : isFull ? 'cr-btn cr-btn--full' : 'cr-btn cr-btn--primary'}
                              onClick={()=> toggleEnroll(c)}
                            >
                              {isEnrolled ? <><IconCheck size={14}/> Enrolled — Drop</> : isWaitlisted ? <>Waitlisted — Leave</> : isFull ? <>Full — Waitlist</> : <><IconPlus size={14}/> Enroll</>}
                            </button>
                            <button className="pot-ghost-btn cr-btn--ghost" onClick={()=> showToast(`${c.code} details — Coming soon`)}>Details</button>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  <aside className={`cr-cart ${showCartMobile?'is-open':''}`}>
                    <div className="cr-cart__head">
                      <h4><IconResources size={16}/> My Courses</h4>
                      <span className="cr-cart__count">{enrolledCourses.length}</span>
                      <button className="cr-cart__close" onClick={()=> setShowCartMobile(false)} aria-label="close">×</button>
                    </div>
                    <div className="cr-cart__summary">
                      <div className="cr-cart__credits"><b>{totalCredits}</b> / {creditLimit} credits<div className="cr-cart__bar"><i style={{width:`${creditPct}%`, background: creditPct>90? 'var(--dead)': creditPct>75? 'var(--friction)':'var(--resolution)'}}/></div></div>
                      {totalCredits > creditLimit && <div className="cr-cart__warn"><IconAlert size={12}/> Over credit limit</div>}
                      {totalCredits >0 && totalCredits <12 && <div className="cr-cart__warn" data-tone="warn"><IconAlert size={12}/> Minimum 12 credits recommended</div>}
                    </div>

                    <ul className="cr-cart__list">
                      {enrolledCourses.length===0 && <li className="cr-cart__empty">No courses yet — enroll to build your schedule.</li>}
                      {enrolledCourses.map(c=>(
                        <li key={c.id} className="cr-cart__item">
                          <span className="cr-cart__code">{c.code}</span>
                          <span className="cr-cart__info"><b>{c.title}</b><em>{c.schedule} · {c.credits}cr</em></span>
                          <button className="cr-cart__remove" onClick={()=> toggleEnroll(c)} aria-label={`drop ${c.code}`}>×</button>
                        </li>
                      ))}
                      {waitlistedCourses.length>0 && (
                        <>
                          <li className="cr-cart__sep">Waitlisted</li>
                          {waitlistedCourses.map(c=>(
                            <li key={c.id} className="cr-cart__item is-wait">
                              <span className="cr-cart__code">{c.code}</span>
                              <span className="cr-cart__info"><b>{c.title}</b><em>Position #{c.seatsTaken - c.seatsTotal + 1}</em></span>
                              <button className="cr-cart__remove" onClick={()=> toggleEnroll(c)} aria-label={`leave ${c.code}`}>×</button>
                            </li>
                          ))}
                        </>
                      )}
                    </ul>

                    <div className="cr-cart__schedule">
                      <h5><IconTimer size={12}/> Weekly preview</h5>
                      <div className="cr-sched-grid">
                        {['Mon','Tue','Wed','Thu','Fri'].map(day=>(
                          <div key={day} className="cr-sched__col">
                            <span>{day}</span>
                            <div className="cr-sched__slots">
                              {enrolledCourses.filter(c=> c.schedule.includes(day.slice(0,3))).map(c=>(
                                <i key={c.id} title={`${c.code} ${c.schedule}`}>{c.code}</i>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="cr-cart__actions">
                      <button className="pot-ghost-btn" onClick={()=> { setEnrolledIds(new Set(['cs201'])); setWaitlistedIds(new Set()); showToast('Cart reset'); }}>Reset</button>
                      <button
                        className="cr-btn cr-btn--primary cr-btn--fullwidth"
                        disabled={enrolledCourses.length===0}
                        onClick={()=> showToast(`Registered ${enrolledCourses.length} courses · ${totalCredits} credits`)}
                      >
                        <IconShield size={14}/> Confirm Registration
                      </button>
                    </div>
                    <p className="cr-cart__note">You can drop courses until the add/drop deadline. Waitlisted courses auto-enroll if seats open.</p>
                  </aside>
                </div>
              </div>

              {toast && (
                <div className="pot-toast-slot" style={{position:'fixed', bottom:18, left:'50%', transform:'translateX(-50%)', zIndex:80}}>
                  <div className="pot-toast"><span className="pot-toast-mark"><IconCheck size={14}/></span>{toast}</div>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
