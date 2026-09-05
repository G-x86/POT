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
  { id: 'resources', label: 'Resources', Icon: IconResources },
  { id: 'settings', label: 'Settings', Icon: IconSettings },
];

export default function SideRail({ active, onChange }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  // when on /history, keep the History glyph lit even though pot-shell is not mounted
  // inside pot-shell, active comes from section state; on /history route it comes from pathname
  const isHistoryRoute = pathname === '/history'
  const effectiveActive = isHistoryRoute ? 'history' : active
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
