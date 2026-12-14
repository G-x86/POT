import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthProvider.jsx';
import { getAssignments, getCanvasSession } from '../lib/potApi.js';
import Workspace from '../components/Workspace.jsx';
import CognitiveGraph from '../components/CognitiveGraph.jsx';
import Progress from '../components/Progress.jsx';
import PotHistory from '../components/PotHistory.jsx';
import { IconCheck, IconResources, IconSpark } from '../components/PotIcons.jsx';

function buildWsUrl() {
  const apiUrl = import.meta.env.VITE_API_URL;
  if (apiUrl && /^https?:\/\//i.test(apiUrl)) {
    const u = new URL(apiUrl);
    u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:';
    u.pathname = '/ws';
    u.search = '';
    return u.toString();
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws`;
}

export default function SocraticWorkspace() {
  const { section, setSection, setRoundInfo, selectedCourseId = 'CS211' } = useOutletContext();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tab, setTab] = useState('workspace');
  const [assignments, setAssignments] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState(null);

  const [briefId, setBriefId] = useState(() => searchParams.get('assignment') || '');
  const [brief, setBrief] = useState(null);
  const [session, setSession] = useState(null);
  const [submission, setSubmission] = useState(null);
  const [remedials, setRemedials] = useState([]);
  const [pasteCount, setPasteCount] = useState(0);
  const [lastPasteAt, setLastPasteAt] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(false);

  const [messages, setMessages] = useState([]);
  const [focus, setFocus] = useState(null);
  const [pulse, setPulse] = useState(0);
  const [toast, setToast] = useState(null);

  const timers = useRef([]);
  const wsRef = useRef(null);
  const briefIdRef = useRef(briefId);
  briefIdRef.current = briefId;

  const showToast = useCallback((msg) => {
    setToast(msg);
    timers.current.push(setTimeout(() => setToast(null), 3000));
  }, []);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Load real assignment list whenever selectedCourseId changes
  useEffect(() => {
    let cancelled = false;
    setListLoading(true);
    setListError(null);
    setBriefId('');
    setBrief(null);
    setSession(null);
    setSubmission(null);
    setRemedials([]);
    setPasteCount(0);
    setLastPasteAt(null);
    setMessages([]);
    setFocus(null);

    getAssignments({ courseId: selectedCourseId })
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res) ? res : Array.isArray(res?.assignments) ? res.assignments : [];
        setAssignments(list);

        if (list.length === 0) {
          setBriefId('');
          return;
        }

        const paramId = searchParams.get('assignment');
        const preferred =
          (paramId && list.find((a) => a.id === paramId)) ||
          list.find((a) => a.phase === 'open' || a.status === 'active') ||
          list[0];

        if (preferred) {
          setBriefId(preferred.id);
        }
      })
      .catch((err) => {
        if (!cancelled) setListError(err?.message || 'โหลดรายการการบ้านไม่สำเร็จ');
      })
      .finally(() => {
        if (!cancelled) setListLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedCourseId]);

  // Sync URL ?assignment=<id> if user navigates via notification or link
  useEffect(() => {
    const paramId = searchParams.get('assignment');
    if (paramId && paramId !== briefId && assignments.some((a) => a.id === paramId)) {
      setBriefId(paramId);
      setSection('canvas');
      setTab('workspace');
    }
  }, [searchParams, assignments, briefId, setSection]);

  // Load real canvas session when briefId changes
  const loadSession = useCallback(
    async (id) => {
      if (!id) return;
      setSessionLoading(true);
      try {
        const res = await getCanvasSession(id);
        const listMatch = assignments.find((a) => a.id === id) || {};
        const mergedBrief = { ...listMatch, ...(res?.assignment || {}), id };
        const sess = res?.session || {};

        setBrief(mergedBrief);
        setSession(sess);
        setSubmission(res?.submission || null);
        setRemedials(Array.isArray(res?.remedials) ? res.remedials : []);
        setPasteCount(Number(res?.pasteCount ?? 0));
        setLastPasteAt(res?.latestPasteAt || res?.lastPasteAt || null);
        setMessages(Array.isArray(sess.messages) ? sess.messages : []);
        setFocus(null);
        setPulse((p) => p + 1);
      } catch (err) {
        showToast(err?.message || 'โหลดเซสชันไม่สำเร็จ');
      } finally {
        setSessionLoading(false);
      }
    },
    [assignments, showToast]
  );

  useEffect(() => {
    if (briefId) {
      void loadSession(briefId);
    }
  }, [briefId, loadSession]);

  // Keep TopBar round tracker synced with active session
  useEffect(() => {
    if (!setRoundInfo) return;
    const answersCount = messages.filter((m) => m.from === 'you').length;
    const total = Number(brief?.maxRounds ?? 3) || 3;
    const current = Number(session?.roundsCompleted ?? Math.min(total, answersCount));
    setRoundInfo({ current, total });
  }, [messages, brief?.maxRounds, session?.roundsCompleted, setRoundInfo]);

  // WebSocket /ws connection for live interventions & classroom heartbeat
  useEffect(() => {
    if (!user?.id) return undefined;
    let closedByUs = false;
    let ws;

    try {
      ws = new WebSocket(buildWsUrl());
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: 'REGISTER_CLIENT',
            userId: user.id,
            name: user.name,
            role: user.role || 'student',
            assignmentId: briefIdRef.current || 'a2',
            status: 'in_flow',
            depth: session?.depth ?? 50,
          })
        );
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'LIVE_INTERVENTION_RECEIVED' && msg.quest) {
            const q = msg.quest;
            const qAssignId = q.assignmentId ?? q.assignment_id;
            if (!qAssignId || qAssignId === briefIdRef.current) {
              setRemedials((prev) => {
                if (prev.some((r) => r.id === q.id)) return prev;
                return [q, ...prev];
              });
            }
            showToast(`คำแนะนำใหม่จากอาจารย์: ${q.prompt?.slice(0, 48) || 'โปรดตรวจสอบ'}`);
            window.dispatchEvent(new Event('pot:refresh-topbar'));
          }
        } catch {
          /* ignore malformed WS frames */
        }
      };

      ws.onclose = () => {};
      ws.onerror = () => {};
    } catch {
      /* ignore WS connection errors */
    }

    return () => {
      closedByUs = true;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };
  }, [user?.id, user?.name, user?.role, showToast]);

  // Send heartbeat on depth / assignment changes
  useEffect(() => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN || !briefId) return;
    ws.send(
      JSON.stringify({
        type: 'STUDENT_HEARTBEAT',
        assignmentId: briefId,
        depth: session?.depth ?? 50,
        status: (session?.frictionCount ?? 0) > 2 ? 'friction' : 'in_flow',
      })
    );
  }, [briefId, session?.depth, session?.frictionCount]);

  const openBrief = (id) => {
    setSection('canvas');
    setTab('workspace');
    setSearchParams({ assignment: id }, { replace: true });
    if (id === briefId) return;
    setBriefId(id);
    const next = assignments.find((a) => a.id === id);
    if (next) showToast(`เปลี่ยนไปทำ ${next.code} · ${next.title}`);
  };

  const handleSessionUpdate = (nextSession) => {
    if (!nextSession) return;
    setSession(nextSession);
    if (Array.isArray(nextSession.messages)) {
      setMessages(nextSession.messages);
    }
    setPulse((p) => p + 1);
  };

  const handleNotesSaved = (nextNotes) => {
    setSession((prev) => (prev ? { ...prev, notes: nextNotes } : { notes: nextNotes }));
  };

  const handleRemedialResolved = (id) => {
    setRemedials((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'resolved' } : r)));
  };

  const handlePasteLogged = () => {
    setPasteCount((c) => c + 1);
    const now = new Date();
    setLastPasteAt(
      `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    );
  };

  const onProgress = section === 'progress';
  const onHistory = section === 'history';

  return (
    <div className="pot-work">
      {!onProgress && !onHistory && (
        <div className="pot-tabs" role="tablist" aria-label="Panel">
          <button
            type="button"
            role="tab"
            className="pot-tab"
            aria-selected={tab === 'workspace'}
            onClick={() => setTab('workspace')}
          >
            Socratic Workspace
          </button>
          <button
            type="button"
            role="tab"
            className="pot-tab"
            aria-selected={tab === 'graph'}
            onClick={() => setTab('graph')}
          >
            Cognitive Graph
          </button>
        </div>
      )}

      <div className="pot-panels" data-view={onHistory ? 'history' : onProgress ? 'progress' : 'split'}>
        {onHistory ? (
          <section className="pot-panel" style={{ '--d': '80ms' }}>
            <div className="pot-panel-head">
              <h2 className="pot-panel-title">History</h2>
              <span className="pot-hint" aria-hidden="true">?</span>
              <div className="pot-spacer" />
              <span className="pot-chip pot-live">
                <i aria-hidden="true" />
                {selectedCourseId} · {assignments.length} assignments
              </span>
            </div>
            <PotHistory courseId={selectedCourseId} onOpenCanvas={openBrief} />
          </section>
        ) : onProgress ? (
          <section className="pot-panel" style={{ '--d': '80ms' }}>
            <div className="pot-panel-head">
              <h2 className="pot-panel-title">Progress</h2>
              <span className="pot-hint" aria-hidden="true">?</span>
              <div className="pot-spacer" />
              <span className="pot-chip pot-live">
                <i aria-hidden="true" />
                {selectedCourseId} {brief ? `· ${brief.code}` : ''}
              </span>
            </div>
            <Progress courseId={selectedCourseId} onOpen={openBrief} />
          </section>
        ) : listLoading && !brief ? (
          <section className="pot-panel" style={{ '--d': '120ms', padding: 24 }}>
            <p style={{ color: 'var(--ink-2)', fontSize: 13 }}>
              กำลังโหลดรายการการบ้านของวิชา {selectedCourseId}…
            </p>
          </section>
        ) : listError ? (
          <section className="pot-panel" style={{ '--d': '120ms', padding: 24 }}>
            <p style={{ color: 'var(--dead)', fontSize: 13 }}>{listError}</p>
          </section>
        ) : !brief ? (
          <section className="pot-panel" style={{ '--d': '120ms', display: 'flex' }}>
            <div className="ws-empty-course">
              <span
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 14,
                  display: 'grid',
                  placeItems: 'center',
                  background: 'var(--brand-tint)',
                  color: 'var(--brand)',
                }}
              >
                <IconSpark size={22} />
              </span>
              <h3>ยังไม่มีการบ้านในวิชา {selectedCourseId}</h3>
              <p>
                อาจารย์ยังไม่ได้เปิดการบ้านในรายวิชานี้ คุณสามารถสลับรายวิชาด้านบน หรือเข้าไปดูสื่อการเรียนและลงทะเบียนวิชาอื่นได้
              </p>
              <div className="ws-empty-course__actions">
                <Link to="/resources" className="pot-ghost-btn" style={{ textDecoration: 'none' }}>
                  <IconResources size={14} /> ดูสื่อการเรียน ({selectedCourseId})
                </Link>
                <Link to="/courses" className="pot-ghost-btn" style={{ textDecoration: 'none' }}>
                  ไปหน้าลงทะเบียนรายวิชา
                </Link>
              </div>
            </div>
          </section>
        ) : (
          <>
            <section
              className="pot-panel"
              style={{ '--d': '120ms' }}
              data-hidden={tab !== 'workspace'}
            >
              <div className="pot-panel-head">
                <h2 className="pot-panel-title">Socratic Workspace</h2>
                <span className="pot-hint" aria-hidden="true">?</span>
                <div className="pot-spacer" />
                <span className="pot-chip">
                  {sessionLoading ? 'กำลังโหลด…' : `${brief.code} · ${brief.title}`}
                </span>
              </div>
              <Workspace
                key={brief.id}
                brief={brief}
                assignments={assignments}
                session={session}
                submission={submission}
                remedials={remedials}
                pasteCount={pasteCount}
                lastPasteAt={lastPasteAt}
                messages={messages}
                setMessages={setMessages}
                focusId={focus}
                onFocus={setFocus}
                onSelectBrief={openBrief}
                onSessionUpdate={handleSessionUpdate}
                onSubmissionUpdate={setSubmission}
                onRemedialResolved={handleRemedialResolved}
                onPasteLogged={handlePasteLogged}
                onToast={showToast}
              />
            </section>

            <section
              className="pot-panel"
              style={{ '--d': '210ms' }}
              data-hidden={tab !== 'graph'}
            >
              <CognitiveGraph
                pulse={pulse}
                brief={brief}
                session={session}
                messages={messages}
                focusId={focus}
                onFocus={setFocus}
                onNotesSaved={handleNotesSaved}
                onToast={showToast}
              />
            </section>
          </>
        )}
      </div>

      <div className="pot-toast-slot" aria-live="polite">
        {toast && (
          <div className="pot-toast">
            <span className="pot-toast-mark">
              <IconCheck size={15} />
            </span>
            {toast}
          </div>
        )}
      </div>
    </div>
  );
}
