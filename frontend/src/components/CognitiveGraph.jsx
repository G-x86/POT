import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { nodes as seedNodes, edges as seedEdges, legend, metrics } from '../data.js';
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

const PLANE_W = 520;
const PLANE_H = 620;
const DEPTH = 85;

const METRIC_ICONS = { route: IconRoute, shield: IconShield, refresh: IconSpark };

/* -------------------------------------------------------------------------- */

function DepthRing() {
  const value = useCountUp(DEPTH, { duration: 1600, delay: 900 });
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
            style={{ '--to': `${c * (1 - DEPTH / 100)}`, '--from': `${c}` }}
          />
        </svg>
        <span className="cg-ring-read">
          <strong>{value}</strong>
          <em>%</em>
        </span>
      </div>
      <p className="cg-depth-note">Keep going — you are reaching the deep layer of the problem.</p>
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

function Minimap({ zoom, offset, nodeList }) {
  return (
    <div className="cg-minimap" aria-hidden="true">
      <div className="cg-minimap-plane">
        {nodeList.map((n) => (
          <span
            key={n.id}
            data-kind={n.kind}
            style={{
              left: `${(n.x / PLANE_W) * 100}%`,
              top: `${(n.y / PLANE_H) * 100}%`,
              width: `${(176 / PLANE_W) * 100}%`,
            }}
          />
        ))}
        <span
          className="cg-minimap-view"
          style={{
            transform: `translate(${(-offset.x / PLANE_W / zoom) * 100}%, ${(-offset.y / PLANE_H / zoom) * 100}%)`,
          }}
        />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

export default function CognitiveGraph({ pulse }) {
  const [nodeList, setNodeList] = useState(seedNodes);
  const [edgeList, setEdgeList] = useState(seedEdges);
  const [undone, setUndone] = useState([]);
  const [active, setActive] = useState(6);
  const [hover, setHover] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [firing, setFiring] = useState(false);

  const viewRef = useRef(null);
  const drag = useRef(null);

  const fit = useCallback(() => {
    const el = viewRef.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    if (!width || !height) return;
    const k = Math.min((width - 26) / PLANE_W, (height - 26) / PLANE_H);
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

  const addNote = () => {
    const last = nodeList[nodeList.length - 1];
    const id = Math.max(...nodeList.map((n) => n.id)) + 1;
    const node = {
      id,
      kind: 'planned',
      title: 'New Note',
      note: 'Untitled thought — open to edit',
      meta: 'Round 2 · just now',
      x: last.x % 2 === 0 ? last.x + 52 : last.x - 40,
      y: last.y + 104,
      fresh: true,
    };
    const edge = {
      from: last.id,
      to: id,
      path: `M ${last.x + 46} ${last.y + 62} C ${last.x + 52} ${last.y + 84} ${node.x + 30} ${node.y - 22} ${node.x + 36} ${node.y - 2}`,
      dashed: true,
    };
    setNodeList((n) => [...n, node]);
    setEdgeList((e) => [...e, edge]);
    setUndone([]);
    setActive(id);
  };

  const undo = () => {
    if (nodeList.length <= seedNodes.length) return;
    const node = nodeList[nodeList.length - 1];
    setUndone((u) => [...u, { node, edge: edgeList[edgeList.length - 1] }]);
    setNodeList((n) => n.slice(0, -1));
    setEdgeList((e) => e.slice(0, -1));
    setActive((a) => (a === node.id ? 6 : a));
  };

  const redo = () => {
    if (!undone.length) return;
    const { node, edge } = undone[undone.length - 1];
    setUndone((u) => u.slice(0, -1));
    setNodeList((n) => [...n, node]);
    setEdgeList((e) => [...e, edge]);
    setActive(node.id);
  };

  const isLit = (edge) =>
    hover != null && (edge.from === hover || edge.to === hover);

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
              height: PLANE_H,
              transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
            }}
          >
            <svg className="cg-edges" viewBox={`0 0 ${PLANE_W} ${PLANE_H}`} aria-hidden="true">
              {edgeList.map((e, i) => {
                const src = nodeList.find((n) => n.id === e.from);
                const kind = src ? src.kind : 'planned';
                return (
                  <g key={`${e.from}-${e.to}`} data-kind={kind} data-lit={isLit(e) || undefined}>
                    <path
                      className={e.dashed ? 'cg-edge cg-edge-dashed' : 'cg-edge'}
                      d={e.path}
                      pathLength="1"
                      style={{ '--d': `${640 + i * 130}ms`, opacity: e.ghost ? 0.55 : 1 }}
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

            <span className="cg-annotation" aria-hidden="true">
              recovered here
            </span>

            {nodeList.map((n, i) => (
              <article
                key={n.id}
                className={[
                  'cg-node',
                  active === n.id ? 'cg-node-on' : '',
                ]
                  .join(' ')
                  .trim()}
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
                onClick={() => setActive(n.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActive(n.id);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-pressed={active === n.id}
              >
                <span className="cg-node-fire" aria-hidden="true" />
                <span className="cg-node-badge">{n.id}</span>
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
              disabled={nodeList.length <= seedNodes.length}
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

          <Minimap zoom={zoom} offset={offset} nodeList={nodeList} />
        </div>
      </div>

      <aside className="cg-side">
        <DepthRing />
        <div className="cg-metrics">
          {metrics.map((m, i) => (
            <MetricRow key={m.id} m={m} index={i} />
          ))}
        </div>
        <Legend />
      </aside>
    </div>
  );
}
