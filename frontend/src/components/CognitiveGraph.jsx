import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import useCountUp from '../useCountUp.js';
import { saveCanvasNotes } from '../lib/potApi.js';
import {
  IconPlus,
  IconMore,
  IconUndo,
  IconRedo,
  IconAlert,
  IconCheck,
  IconRoute,
  IconShield,
  IconSpark,
} from './PotIcons.jsx';
import './CognitiveGraph.css';

const LEGEND = [
  { kind: 'start', label: 'จุดเริ่มต้น' },
  { kind: 'friction', label: 'คำถามจาก AI' },
  { kind: 'resolution', label: 'คำตอบของคุณ' },
  { kind: 'planned', label: 'รอตอบ · โน้ตใหม่' },
];

const METRIC_ICONS = { route: IconRoute, shield: IconShield, refresh: IconSpark };

function getBoxInPlane(el, plane) {
  let x = 0;
  let y = 0;
  let cur = el;
  while (cur && cur !== plane) {
    x += cur.offsetLeft;
    y += cur.offsetTop;
    cur = cur.offsetParent;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

function linkBoxes(a, b) {
  const x1 = a.x + a.w / 2;
  const y1 = a.y + a.h;
  const x2 = b.x + b.w / 2;
  const y2 = b.y;
  const dy = Math.max(18, (y2 - y1) / 2);
  return {
    path: `M ${x1} ${y1} C ${x1} ${y1 + dy} ${x2} ${y2 - dy} ${x2} ${y2 - 2}`,
    x2,
    y2,
  };
}

function DepthRing({ value: target, note }) {
  const safeTarget = Number.isFinite(Number(target)) ? Math.max(0, Math.min(100, Number(target))) : 0;
  const value = useCountUp(safeTarget, { duration: 1200, delay: 200 });
  const r = 46;
  const c = 2 * Math.PI * r;

  return (
    <div className="cg-depth">
      <h4 className="cg-side-title">Cognitive Depth</h4>
      <div className="cg-ring">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <defs>
            <linearGradient id="cg-ring-g" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor="#16a56a" />
              <stop offset="60%" stopColor="#5ac48f" />
              <stop offset="100%" stopColor="#a7dcc0" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r={r} className="cg-ring-track" />
          <circle
            cx="60"
            cy="60"
            r={r}
            className="cg-ring-value"
            stroke="url(#cg-ring-g)"
            strokeDasharray={c}
            style={{ '--to': `${c * (1 - safeTarget / 100)}`, '--from': `${c}` }}
          />
        </svg>
        <span className="cg-ring-read">
          <strong>{value}</strong>
          <em>%</em>
        </span>
      </div>
      <p className="cg-depth-note">{note}</p>
    </div>
  );
}

function MetricRow({ m, index }) {
  const Icon = METRIC_ICONS[m.icon] || IconRoute;
  const numeric = typeof m.value === 'number';
  const counted = useCountUp(numeric ? m.value : 0, { duration: 1000, delay: 300 + index * 100 });

  return (
    <div className="cg-metric">
      <span className="cg-metric-glyph">
        <Icon size={17} />
      </span>
      <span className="cg-metric-label">{m.label}</span>
      <strong className="cg-metric-value">{numeric ? counted : m.value}</strong>
    </div>
  );
}

function Legend() {
  return (
    <div className="cg-legend">
      <h4 className="cg-side-title">Node Legend</h4>
      <ul>
        {LEGEND.map((l) => (
          <li key={l.kind} data-kind={l.kind}>
            <i />
            {l.label}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function CognitiveGraph({
  pulse,
  brief,
  session,
  messages = [],
  focusId,
  onFocus,
  onNotesSaved,
  onSaveState,
  onToast,
}) {
  const [extras, setExtras] = useState(() => (Array.isArray(session?.notes) ? session.notes : []));
  const [undone, setUndone] = useState([]);
  const [hover, setHover] = useState(null);
  const [firing, setFiring] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editNote, setEditNote] = useState('');

  const planeRef = useRef(null);
  const nodeRefs = useRef(new Map());
  const [graphLayout, setGraphLayout] = useState({ w: 0, h: 0, edges: [] });

  useEffect(() => {
    setExtras(Array.isArray(session?.notes) ? session.notes : []);
    setUndone([]);
    setEditingId(null);
  }, [brief?.id, session?.notes]);

  const persistNotes = async (nextNotes) => {
    if (!brief?.id) return;
    onSaveState?.('saving');
    try {
      const res = await saveCanvasNotes(brief.id, nextNotes);
      onSaveState?.('saved');
      onNotesSaved?.(res?.session?.notes ?? nextNotes);
    } catch (err) {
      onSaveState?.('error');
      onToast?.(err?.message || 'บันทึกโน้ตไม่สำเร็จ');
    }
  };

  const nodeList = useMemo(() => {
    let q = 0;
    let a = 0;
    const turns = messages.map((m, i) => {
      const tutor = m.from === 'tutor';
      if (tutor) q += 1;
      else a += 1;
      return {
        id: m.id,
        msg: true,
        kind: i === 0 ? 'start' : tutor ? (m.nodeKind === 'dead' ? 'dead' : 'friction') : 'resolution',
        title: m.nodeLabel || (tutor ? `คำถามที่ ${q}` : `คำตอบที่ ${a}`),
        note: m.text,
        meta: `${tutor ? 'AI Tutor' : 'คุณ'}${m.time && m.time !== '—' ? ` · ${m.time}` : ''}`,
        flag: tutor && i > 0,
        solved: !!m.revision,
      };
    });

    const waiting = messages.length > 0 && messages[messages.length - 1].from === 'tutor';
    if (waiting) {
      turns.push({
        id: 'pending',
        kind: 'planned',
        title: 'รอคำตอบของคุณ',
        note: 'พิมพ์ในช่องด้านซ้าย แล้วโหนดนี้จะกลายเป็นคำตอบ',
      });
    }

    return [...turns, ...extras.map((n) => ({ ...n, isNote: true }))].map((n, i) => ({
      ...n,
      badge: i + 1,
    }));
  }, [messages, extras]);

  const measureGraph = useCallback(() => {
    const plane = planeRef.current;
    if (!plane || plane.clientWidth === 0) return;

    const nextW = plane.clientWidth;
    const nextH = plane.clientHeight;
    const boxes = nodeList.map((n) => {
      const el = nodeRefs.current.get(n.id);
      return el ? getBoxInPlane(el, plane) : null;
    });

    const nextEdges = [];
    for (let i = 0; i < nodeList.length - 1; i += 1) {
      const boxA = boxes[i];
      const boxB = boxes[i + 1];
      if (!boxA || !boxB) continue;
      const src = nodeList[i];
      const dst = nodeList[i + 1];
      nextEdges.push({
        from: src.id,
        to: dst.id,
        kind: src.kind || 'planned',
        dashed: dst.kind === 'planned',
        flow: dst.kind !== 'planned',
        ...linkBoxes(boxA, boxB),
      });
    }

    setGraphLayout((prev) => {
      if (
        prev.w === nextW &&
        prev.h === nextH &&
        prev.edges.length === nextEdges.length &&
        prev.edges.every(
          (e, i) =>
            e.from === nextEdges[i].from &&
            e.to === nextEdges[i].to &&
            e.kind === nextEdges[i].kind &&
            e.dashed === nextEdges[i].dashed &&
            e.path === nextEdges[i].path
        )
      ) {
        return prev;
      }
      return { w: nextW, h: nextH, edges: nextEdges };
    });
  }, [nodeList]);

  useLayoutEffect(() => {
    let cancelled = false;
    measureGraph();

    let observer;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => measureGraph());
      if (planeRef.current) observer.observe(planeRef.current);
      for (const el of nodeRefs.current.values()) {
        observer.observe(el);
      }
    }

    document.fonts?.ready?.then(() => {
      if (!cancelled) measureGraph();
    });

    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, [measureGraph]);

  const active = focusId ?? nodeList[nodeList.length - 1]?.id ?? null;

  const stats = useMemo(() => {
    const answers = messages.filter((m) => m.from === 'you').length;
    const questions = messages.filter((m) => m.from === 'tutor').length;
    const serverDepth = session?.depth;
    const depth =
      typeof serverDepth === 'number' && Number.isFinite(serverDepth)
        ? Math.max(0, Math.min(100, Math.round(serverDepth)))
        : Math.min(96, Math.round((answers / 4) * 100));
    const maxRounds = brief?.maxRounds ?? 3;
    const roundsDone = session?.roundsCompleted ?? Math.min(maxRounds, answers);

    return {
      answers,
      questions,
      depth,
      rows: [
        { id: 'steps', label: 'Reasoning Steps', value: messages.length, icon: 'route' },
        { id: 'answered', label: 'Questions Answered', value: `${answers} / ${questions}`, icon: 'shield' },
        { id: 'iter', label: 'Iterations', value: `${roundsDone} / ${maxRounds}`, icon: 'refresh' },
      ],
    };
  }, [messages, session?.depth, session?.roundsCompleted, brief?.maxRounds]);

  useEffect(() => {
    if (!pulse) return undefined;
    setFiring(true);
    const t = setTimeout(() => setFiring(false), 400 + nodeList.length * 170);
    return () => clearTimeout(t);
  }, [pulse, nodeList.length]);

  const pick = (n) => {
    onFocus(n.id);
    if (n.isNote && editingId !== n.id) {
      setEditingId(n.id);
      setEditTitle(n.title || '');
      setEditNote(n.note || '');
    }
  };

  const addNote = () => {
    const id = `note-${Date.now()}`;
    const nextNote = {
      id,
      kind: 'planned',
      title: 'โน้ตใหม่',
      note: 'คลิกเพื่อแก้ไขโน้ตความคิดของคุณ',
      meta: 'โน้ตส่วนตัว',
    };
    const nextNotes = [...extras, nextNote];
    setExtras(nextNotes);
    setUndone([]);
    onFocus(id);
    setEditingId(id);
    setEditTitle(nextNote.title);
    setEditNote(nextNote.note);
    void persistNotes(nextNotes);
  };

  const saveEditNote = (e) => {
    e?.preventDefault();
    if (!editingId) return;
    const nextNotes = extras.map((n) =>
      n.id === editingId
        ? {
            ...n,
            title: editTitle.trim() || 'โน้ตส่วนตัว',
            note: editNote.trim() || '—',
            meta: 'บันทึกแล้ว',
          }
        : n
    );
    setExtras(nextNotes);
    setEditingId(null);
    void persistNotes(nextNotes);
  };

  const undo = () => {
    if (!extras.length) return;
    const last = extras[extras.length - 1];
    const nextNotes = extras.slice(0, -1);
    setUndone((u) => [...u, last]);
    setExtras(nextNotes);
    if (focusId === last.id) onFocus(null);
    if (editingId === last.id) setEditingId(null);
    void persistNotes(nextNotes);
  };

  const redo = () => {
    if (!undone.length) return;
    const node = undone[undone.length - 1];
    const nextNotes = [...extras, node];
    setUndone((u) => u.slice(0, -1));
    setExtras(nextNotes);
    onFocus(node.id);
    void persistNotes(nextNotes);
  };

  const isLit = (edge) => hover != null && (edge.from === hover || edge.to === hover);
  const editingNode = extras.find((n) => n.id === editingId);

  return (
    <div className="cg">
      <div className="cg-head">
        <h2 className="pot-panel-title">Live Cognitive Graph</h2>
        <span className="pot-chip pot-live">
          <i />
          Live
        </span>
        <span className="pot-hint" aria-hidden="true">
          ?
        </span>
        <div className="pot-spacer" />
        <span className="cg-tie">ผูกกับบทสนทนา · {messages.length} ข้อความ</span>
        <button type="button" className="pot-ghost-btn" onClick={addNote}>
          <IconPlus size={15} />
          <span>New Note</span>
        </button>
        <button
          type="button"
          className="pot-ghost-btn"
          onClick={undo}
          disabled={!extras.length}
          aria-label="Undo last note"
        >
          <IconUndo size={15} />
        </button>
        <button
          type="button"
          className="pot-ghost-btn"
          onClick={redo}
          disabled={!undone.length}
          aria-label="Redo note"
        >
          <IconRedo size={15} />
        </button>
        <button type="button" className="pot-icon-btn" aria-label="Graph options">
          <IconMore size={17} />
        </button>
      </div>

      <div className="cg-stage">
        {editingNode && (
          <form
            onSubmit={saveEditNote}
            style={{
              position: 'absolute',
              right: 12,
              top: 12,
              zIndex: 20,
              width: 248,
              padding: 10,
              borderRadius: 12,
              border: '1px solid var(--line)',
              background: 'var(--surface)',
              boxShadow: 'var(--sh-2)',
              display: 'flex',
              flexDirection: 'column',
              gap: 7,
            }}
          >
            <strong style={{ fontSize: 12, color: 'var(--ink)' }}>แก้ไขโน้ต</strong>
            <input
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              placeholder="หัวข้อโน้ต"
              style={{
                padding: '5px 8px',
                borderRadius: 8,
                border: '1px solid var(--line)',
                background: 'var(--surface-2)',
                fontSize: 12,
              }}
            />
            <textarea
              rows={3}
              value={editNote}
              onChange={(e) => setEditNote(e.target.value)}
              placeholder="รายละเอียดความคิด..."
              style={{
                padding: '5px 8px',
                borderRadius: 8,
                border: '1px solid var(--line)',
                background: 'var(--surface-2)',
                fontSize: 12,
                resize: 'vertical',
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
              <button
                type="button"
                className="pot-ghost-btn"
                onClick={() => setEditingId(null)}
                style={{ padding: '4px 9px', fontSize: 11.5 }}
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="pot-ghost-btn"
                style={{
                  padding: '4px 10px',
                  fontSize: 11.5,
                  background: 'var(--brand)',
                  color: '#fff',
                  borderColor: 'var(--brand)',
                }}
              >
                บันทึก
              </button>
            </div>
          </form>
        )}

        <div className={firing ? 'cg-view cg-view-firing' : 'cg-view'}>
          <div className="cg-plane" ref={planeRef}>
            {graphLayout.w > 0 && graphLayout.h > 0 && (
              <svg
                className="cg-edges"
                width={graphLayout.w}
                height={graphLayout.h}
                viewBox={`0 0 ${graphLayout.w} ${graphLayout.h}`}
                aria-hidden="true"
              >
                {graphLayout.edges.map((e) => (
                  <g key={`${e.from}-${e.to}`} data-kind={e.kind} data-lit={isLit(e) || undefined}>
                    <path
                      className={e.dashed ? 'cg-edge cg-edge-dashed' : 'cg-edge'}
                      d={e.path}
                      pathLength="1"
                    />
                    {e.flow && <path className="cg-edge-flow" d={e.path} pathLength="1" />}
                    <path
                      className="cg-edge-head"
                      d={`M ${e.x2 - 4.5} ${e.y2 - 8} L ${e.x2 + 4.5} ${e.y2 - 8} L ${e.x2} ${e.y2 - 1} Z`}
                    />
                  </g>
                ))}
              </svg>
            )}

            <div className="cg-nodes">
              {nodeList.map((n, i) => (
                <article
                  key={n.id}
                  ref={(el) => {
                    if (el) nodeRefs.current.set(n.id, el);
                    else nodeRefs.current.delete(n.id);
                  }}
                  className={['cg-node', active === n.id ? 'cg-node-on' : ''].join(' ').trim()}
                  data-kind={n.kind}
                  data-side={i % 2 === 0 ? 'left' : 'right'}
                  data-badged={n.flag || n.solved ? 'true' : undefined}
                  style={{ '--fd': `${n.badge * 165}ms` }}
                  onMouseEnter={() => setHover(n.id)}
                  onMouseLeave={() => setHover(null)}
                  onClick={() => pick(n)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      pick(n);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  aria-pressed={active === n.id}
                >
                  <span className="cg-node-fire" aria-hidden="true" />
                  <span className="cg-node-badge">{n.badge}</span>
                  {n.flag && (
                    <span className="cg-node-flag">
                      <IconAlert size={13} />
                    </span>
                  )}
                  {n.solved && (
                    <span className="cg-node-solved">
                      <IconCheck size={13} />
                    </span>
                  )}
                  <h4 className="cg-node-title">{n.title}</h4>
                  {n.note && <p className="cg-node-note">{n.note}</p>}
                  {n.meta && <span className="cg-node-meta">{n.meta}</span>}
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>

      <aside className="cg-side">
        <DepthRing
          value={stats.depth}
          note={
            stats.answers === 0
              ? 'ยังไม่ได้ตอบคำถามแรก — ตอบแล้วกราฟจะโตขึ้น'
              : `ตอบไปแล้ว ${stats.answers} คำถาม · Depth ${stats.depth}%`
          }
        />
        <div className="cg-metrics">
          {stats.rows.map((m, i) => (
            <MetricRow key={m.id} m={m} index={i} />
          ))}
        </div>
        <Legend />
      </aside>
    </div>
  );
}
