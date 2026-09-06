import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { assignments, legend } from '../data.js';
import useCountUp from '../useCountUp.js';
import {
  IconPlus,
  IconFit,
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

/* The graph is a picture of the dialogue: one node per turn in the feed beside
   it, laid out as a zig-zag chain. Nodes carry the message id, so clicking a
   node highlights that message and clicking a message lights up its node. */
const PLANE_W = 520;
const NODE_W = 176;
const NODE_H = 92; // fixed in CSS, so the edge maths does not need to measure
const ROW_H = 128;
const TOP = 16;
const COLS = [34, 266];

const META = Object.fromEntries(assignments.map((a) => [a.id, a]));
const METRIC_ICONS = { route: IconRoute, shield: IconShield, refresh: IconSpark };

const place = (i) => ({ x: COLS[i % 2], y: TOP + i * ROW_H });

const link = (a, b) => {
  const x1 = a.x + NODE_W / 2;
  const y1 = a.y + NODE_H;
  const x2 = b.x + NODE_W / 2;
  const y2 = b.y;
  const dy = Math.max(18, (y2 - y1) / 2);
  return `M ${x1} ${y1} C ${x1} ${y1 + dy} ${x2} ${y2 - dy} ${x2} ${y2}`;
};

/* -------------------------------------------------------------------------- */

function DepthRing({ value: target, note }) {
  const value = useCountUp(target, { duration: 1600, delay: 900 });
  const r = 46;
  const c = 2 * Math.PI * r;

  return (
    <div className="cg-depth pot-enter" style={{ '--d': '620ms' }}>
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
            style={{ '--to': `${c * (1 - target / 100)}`, '--from': `${c}` }}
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
  const counted = useCountUp(numeric ? m.value : 0, { duration: 1100, delay: 1000 + index * 160 });

  return (
    <div className="cg-metric pot-enter" style={{ '--d': `${700 + index * 90}ms` }}>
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
    <div className="cg-legend pot-enter" style={{ '--d': '980ms' }}>
      <h4 className="cg-side-title">Node Legend</h4>
      <ul>
        {legend.map((l, i) => (
          <li key={l.kind} data-kind={l.kind} style={{ '--d': `${1050 + i * 60}ms` }}>
            <i />
            {l.label}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Minimap({ zoom, offset, nodeList, planeH }) {
  return (
    <div className="cg-minimap" aria-hidden="true">
      <div className="cg-minimap-plane">
        {nodeList.map((n) => (
          <span
            key={n.id}
            data-kind={n.kind}
            style={{
              left: `${(n.x / PLANE_W) * 100}%`,
              top: `${(n.y / planeH) * 100}%`,
              width: `${(NODE_W / PLANE_W) * 100}%`,
            }}
          />
        ))}
        <span
          className="cg-minimap-view"
          style={{
            transform: `translate(${(-offset.x / PLANE_W / zoom) * 100}%, ${(-offset.y / planeH / zoom) * 100}%)`,
          }}
        />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

export default function CognitiveGraph({ pulse, brief, messages, focusId, onFocus }) {
  const [extras, setExtras] = useState([]);
  const [undone, setUndone] = useState([]);
  const [hover, setHover] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [firing, setFiring] = useState(false);

  const viewRef = useRef(null);
  const drag = useRef(null);
  const fromGraph = useRef(false);

  // Manual notes belong to the assignment they were written on
  useEffect(() => {
    setExtras([]);
    setUndone([]);
  }, [brief.id]);

  const { nodeList, edgeList, planeH } = useMemo(() => {
    let q = 0;
    let a = 0;
    const turns = messages.map((m, i) => {
      const tutor = m.from === 'tutor';
      if (tutor) q += 1;
      else a += 1;
      return {
        id: m.id,
        msg: true,
        kind: i === 0 ? 'start' : tutor ? 'friction' : 'resolution',
        title: tutor ? `คำถามที่ ${q}` : `คำตอบที่ ${a}`,
        note: m.text,
        meta: `${tutor ? 'AI Tutor' : 'คุณ'}${m.time && m.time !== '—' ? ` · ${m.time}` : ''}`,
        flag: tutor && i > 0,
        solved: !!m.revision,
      };
    });

    // A trailing dashed node whenever the tutor's last question is unanswered
    const waiting = messages.length > 0 && messages[messages.length - 1].from === 'tutor';
    if (waiting) {
      turns.push({
        id: 'pending',
        kind: 'planned',
        title: 'รอคำตอบของคุณ',
        note: 'พิมพ์ในช่องด้านซ้าย แล้วโหนดนี้จะกลายเป็นคำตอบ',
      });
    }

    const list = [...turns, ...extras].map((n, i) => ({ ...n, badge: i + 1, ...place(i) }));
    const edges = list.slice(1).map((n, i) => ({
      from: list[i].id,
      to: n.id,
      path: link(list[i], n),
      dashed: n.kind === 'planned',
      flow: n.kind !== 'planned',
    }));

    return {
      nodeList: list,
      edgeList: edges,
      planeH: Math.max(320, TOP + list.length * ROW_H + 24),
    };
  }, [messages, extras]);

  const active = focusId ?? nodeList[nodeList.length - 1]?.id ?? null;

  const stats = useMemo(() => {
    const answers = messages.filter((m) => m.from === 'you').length;
    const questions = messages.filter((m) => m.from === 'tutor').length;
    const meta = META[brief.id];
    return {
      answers,
      questions,
      depth: Math.min(96, Math.round((answers / 4) * 100)),
      rows: [
        { id: 'steps', label: 'Reasoning Steps', value: messages.length, icon: 'route' },
        { id: 'answered', label: 'Questions Answered', value: `${answers} / ${questions}`, icon: 'shield' },
        { id: 'iter', label: 'Iterations', value: meta ? meta.rounds : '—', icon: 'refresh' },
      ],
    };
  }, [messages, brief.id]);

  /* fit() reads the height through a ref so it stays stable: the plane grows
     with every new turn, and refitting on each one would fight the pan below. */
  const planeRef = useRef(planeH);
  planeRef.current = planeH;

  const fit = useCallback(() => {
    const el = viewRef.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    if (!width || !height) return;
    const k = Math.min((width - 26) / PLANE_W, (height - 26) / planeRef.current);
    setZoom(Math.max(0.34, Math.min(1, k)));
    setOffset({ x: 0, y: 0 });
  }, []);

  useLayoutEffect(() => {
    fit();
    const el = viewRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fit]);

  // A new assignment is a new graph — start it framed
  useEffect(() => {
    fit();
  }, [brief.id, fit]);

  // Pan the focused node to the middle — unless the focus came from a click here
  useEffect(() => {
    if (fromGraph.current) {
      fromGraph.current = false;
      return;
    }
    const node = nodeList.find((n) => n.id === focusId);
    if (!node) return;
    setOffset({
      x: -((node.x + NODE_W / 2) - PLANE_W / 2) * zoom,
      y: -((node.y + NODE_H / 2) - planeH / 2) * zoom,
    });
  }, [focusId, nodeList, planeH, zoom]);

  useEffect(() => {
    if (!pulse) return undefined;
    setFiring(true);
    const t = setTimeout(() => setFiring(false), 400 + nodeList.length * 170);
    return () => clearTimeout(t);
  }, [pulse, nodeList.length]);

  const onPointerDown = (e) => {
    if (e.target.closest('.cg-node') || e.target.closest('.cg-controls')) return;
    drag.current = { x: e.clientX - offset.x, y: e.clientY - offset.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    if (!drag.current) return;
    setOffset({ x: e.clientX - drag.current.x, y: e.clientY - drag.current.y });
  };
  const endDrag = () => {
    drag.current = null;
  };

  const pick = (id) => {
    fromGraph.current = true;
    onFocus(id);
  };

  const addNote = () => {
    const id = `note-${Date.now()}`;
    setExtras((n) => [
      ...n,
      { id, kind: 'planned', title: 'โน้ตใหม่', note: 'จดความคิดที่ยังไม่ได้พูดในบทสนทนา', meta: 'เพิ่มเมื่อสักครู่' },
    ]);
    setUndone([]);
    fromGraph.current = true;
    onFocus(id);
  };

  const undo = () => {
    if (!extras.length) return;
    const last = extras[extras.length - 1];
    setUndone((u) => [...u, last]);
    setExtras((n) => n.slice(0, -1));
    if (focusId === last.id) onFocus(null);
  };

  const redo = () => {
    if (!undone.length) return;
    const node = undone[undone.length - 1];
    setUndone((u) => u.slice(0, -1));
    setExtras((n) => [...n, node]);
    fromGraph.current = true;
    onFocus(node.id);
  };

  const isLit = (edge) => hover != null && (edge.from === hover || edge.to === hover);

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
        <button type="button" className="pot-ghost-btn" onClick={fit}>
          <IconFit size={15} />
          <span>Fit View</span>
        </button>
        <button type="button" className="pot-icon-btn" aria-label="Graph options">
          <IconMore size={17} />
        </button>
      </div>

      <div className="cg-stage">
        <div
          className={firing ? 'cg-view cg-view-firing' : 'cg-view'}
          ref={viewRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <div
            className="cg-plane"
            style={{
              width: PLANE_W,
              height: planeH,
              marginLeft: -PLANE_W / 2,
              marginTop: -planeH / 2,
              transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
            }}
          >
            <svg className="cg-edges" viewBox={`0 0 ${PLANE_W} ${planeH}`} aria-hidden="true">
              {edgeList.map((e, i) => {
                const src = nodeList.find((n) => n.id === e.from);
                const kind = src ? src.kind : 'planned';
                return (
                  <g key={`${e.from}-${e.to}`} data-kind={kind} data-lit={isLit(e) || undefined}>
                    <path
                      className={e.dashed ? 'cg-edge cg-edge-dashed' : 'cg-edge'}
                      d={e.path}
                      pathLength="1"
                      style={{ '--d': `${640 + i * 130}ms` }}
                    />
                    {e.flow && (
                      <path
                        className="cg-edge-flow"
                        d={e.path}
                        pathLength="1"
                        style={{ '--d': `${1500 + i * 240}ms` }}
                      />
                    )}
                  </g>
                );
              })}
            </svg>

            {nodeList.map((n, i) => (
              <article
                key={n.id}
                className={['cg-node', active === n.id ? 'cg-node-on' : ''].join(' ').trim()}
                data-kind={n.kind}
                data-badged={n.flag || n.solved ? 'true' : undefined}
                style={{
                  left: n.x,
                  top: n.y,
                  '--d': `${520 + i * 120}ms`,
                  '--fd': `${i * 165}ms`,
                }}
                onMouseEnter={() => setHover(n.id)}
                onMouseLeave={() => setHover(null)}
                onClick={() => pick(n.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    pick(n.id);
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

          <div className="cg-controls">
            <button
              type="button"
              className="cg-ctl"
              onClick={undo}
              disabled={!extras.length}
              aria-label="Undo last note"
            >
              <IconUndo size={16} />
            </button>
            <button
              type="button"
              className="cg-ctl"
              onClick={redo}
              disabled={!undone.length}
              aria-label="Redo note"
            >
              <IconRedo size={16} />
            </button>
            <span className="cg-zoom">{Math.round(zoom * 100)}%</span>
          </div>

          <Minimap zoom={zoom} offset={offset} nodeList={nodeList} planeH={planeH} />
        </div>
      </div>

      <aside className="cg-side">
        <DepthRing
          value={stats.depth}
          note={
            stats.answers === 0
              ? 'ยังไม่ได้ตอบคำถามแรก — ตอบแล้วกราฟจะโตขึ้น'
              : `ตอบไปแล้ว ${stats.answers} คำถาม — ตอบต่ออีกนิดเพื่อลงลึกกว่านี้`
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
