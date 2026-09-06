import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  IconCanvas,
  IconProgress,
  IconHistory,
  IconResources,
  IconSettings,
  IconBot,
} from './PotIcons.jsx';
import './SideRail.css';

export const navItems = [
  { id: 'canvas', label: 'Thought Canvas', Icon: IconCanvas },
  { id: 'progress', label: 'Progress', Icon: IconProgress },
  { id: 'history', label: 'History', Icon: IconHistory },
  { id: 'courses', label: 'Courses', Icon: IconResources, to: '/registration' },
  { id: 'resources', label: 'Resources', Icon: IconResources, to: '/resources' },
  { id: 'settings', label: 'Settings', Icon: IconSettings },
];

export default function SideRail({ active, onChange }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  // keep glyph lit when on standalone routes (history, registration, resources) even though pot-shell is not the active section
  const routeToId = { '/history': 'history', '/registration': 'courses', '/courses': 'courses', '/resources': 'resources' }
  const routeActive = routeToId[pathname]
  const effectiveActive = routeActive || active
  const index = Math.max(0, navItems.findIndex((n) => n.id === effectiveActive));

  return (
    <nav className="rail" aria-label="Workspace sections">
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

      <button type="button" className="rail-tutor" style={{ '--d': '520ms' }}>
        <span className="rail-tutor-face">
          <IconBot size={22} />
          <i className="rail-tutor-dot" />
        </span>
        <span className="rail-tutor-name">AI Tutor</span>
        <span className="rail-tutor-state">Online</span>
      </button>
    </nav>
  );
}
