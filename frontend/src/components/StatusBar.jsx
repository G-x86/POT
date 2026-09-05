import React, { useEffect, useState } from 'react';
import {
  IconCpu,
  IconTimer,
  IconMessage,
  IconShield,
  IconCloud,
  IconWifi,
} from './PotIcons.jsx';
import './StatusBar.css';

const pad = (n) => String(n).padStart(2, '0');

function Clock() {
  const [secs, setSecs] = useState(24 * 60 + 18);
  useEffect(() => {
    const id = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  return (
    <span className="sb-value sb-clock">
      {pad(h)}:{pad(m)}:<span key={s} className="sb-tick">{pad(s)}</span>
    </span>
  );
}

function AutoSave() {
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const id = setInterval(() => {
      setSaving(true);
      setTimeout(() => setSaving(false), 1100);
    }, 14000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className={saving ? 'sb-value sb-saving' : 'sb-value'}>
      {saving ? 'Saving…' : 'Just now'}
    </span>
  );
}

export default function StatusBar({ responses }) {
  return (
    <footer className="sb">
      <div className="sb-item" style={{ '--d': '820ms' }}>
        <span className="sb-glyph sb-glyph-brand"><IconCpu size={16} /></span>
        <span className="sb-text">
          <span className="sb-label">AI Model</span>
          <span className="sb-value">Socratic v2.1</span>
        </span>
      </div>

      <div className="sb-item" style={{ '--d': '870ms' }}>
        <span className="sb-glyph"><IconTimer size={16} /></span>
        <span className="sb-text">
          <span className="sb-label">Session Time</span>
          <Clock />
        </span>
      </div>

      <div className="sb-item" style={{ '--d': '920ms' }}>
        <span className="sb-glyph"><IconMessage size={16} /></span>
        <span className="sb-text">
          <span className="sb-label">Responses</span>
          <span className="sb-value">{responses}</span>
        </span>
      </div>

      <div className="sb-item" style={{ '--d': '970ms' }}>
        <span className="sb-glyph sb-glyph-ok"><IconShield size={16} /></span>
        <span className="sb-text">
          <span className="sb-label">Integrity</span>
          <span className="sb-value">100%</span>
        </span>
      </div>

      <div className="pot-spacer" />

      <div className="sb-item" style={{ '--d': '1020ms' }}>
        <span className="sb-glyph"><IconCloud size={16} /></span>
        <span className="sb-text">
          <span className="sb-label">Auto-save</span>
          <AutoSave />
        </span>
      </div>

      <div className="sb-item" style={{ '--d': '1070ms' }}>
        <span className="sb-glyph sb-glyph-ok sb-signal"><IconWifi size={16} /></span>
        <span className="sb-text">
          <span className="sb-label">Connection</span>
          <span className="sb-value">Stable</span>
        </span>
      </div>
    </footer>
  );
}
