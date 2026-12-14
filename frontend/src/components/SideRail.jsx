import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  IconCanvas,
  IconProgress,
  IconHistory,
  IconResources,
  IconBot,
} from './PotIcons.jsx';
import './SideRail.css';

export const navItems = [
  { id: 'canvas', label: 'Canvas', Icon: IconCanvas },
  { id: 'progress', label: 'Progress', Icon: IconProgress },
  { id: 'history', label: 'History', Icon: IconHistory },
  { id: 'courses', label: 'Courses', Icon: IconResources, to: '/registration' },
  { id: 'resources', label: 'Resources', Icon: IconResources, to: '/resources' },
];

export default function SideRail({ active, onChange, aiStatus = null, onOpenAiModal }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  // keep glyph lit when on standalone routes (history, registration, resources) even though pot-shell is not the active section
  const routeToId = { '/history': 'history', '/registration': 'courses', '/courses': 'courses', '/resources': 'resources' }
  const routeActive = routeToId[pathname]
  const effectiveActive = routeActive || active
  const index = Math.max(0, navItems.findIndex((n) => n.id === effectiveActive));

  const isGeminiLive = Boolean(aiStatus?.configured);
  const isFallback = aiStatus !== null && !aiStatus.configured;
  const stateLabel = aiStatus === null ? 'Checking' : isGeminiLive ? 'Live' : 'Setup';
  const aiTitle = isGeminiLive
    ? `Gemini Live · ${aiStatus.model || 'gemini'} — คลิกเพื่อตั้งค่า`
    : 'Local Fallback — คลิกเพื่อตั้งค่า Gemini API Key';

  return (
    <nav className="rail" aria-label="Workspace sections" style={{ '--rail-count': navItems.length }}>
      <div className="rail-list">
        <span className="rail-marker" style={{ '--i': index }} aria-hidden="true" />
        {navItems.map((item, i) => {
          const { Icon } = item;
          const on = item.id === effectiveActive;
          const handleClick = () => {
            if(item.to){
              navigate(item.to)
              return
            }
            onChange(item.id)
          }
          return (
            <button
              key={item.id}
              type="button"
              className={on ? 'rail-item rail-item-on' : 'rail-item'}
              aria-current={on ? 'page' : undefined}
              onClick={handleClick}
              style={{ '--d': `${140 + i * 70}ms` }}
            >
              <span className="rail-glyph">
                <Icon size={21} />
              </span>
              <span className="rail-label">{item.label}</span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        className={`rail-tutor ${isFallback ? 'rail-tutor--fallback' : ''}`}
        onClick={onOpenAiModal}
        title={aiTitle}
        aria-label={aiTitle}
        style={{ '--d': '520ms' }}
      >
        <span className="rail-tutor-face">
          <IconBot size={22} />
          <i className="rail-tutor-dot" />
        </span>
        <span className="rail-tutor-name">AI Tutor</span>
        <span className="rail-tutor-state">{stateLabel}</span>
      </button>
    </nav>
  );
}
