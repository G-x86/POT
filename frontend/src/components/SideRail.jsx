import React from 'react';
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
  const index = Math.max(0, navItems.findIndex((n) => n.id === active));

  return (
    <nav className="rail" aria-label="Workspace sections">
      <div className="rail-list">
        <span className="rail-marker" style={{ '--i': index }} aria-hidden="true" />
        {navItems.map((item, i) => {
          const { Icon } = item;
          const on = item.id === active;
          return (
            <button
              key={item.id}
              type="button"
              className={on ? 'rail-item rail-item-on' : 'rail-item'}
              aria-current={on ? 'page' : undefined}
              onClick={() => onChange(item.id)}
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
