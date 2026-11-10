import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthProvider.jsx';
import { IconChevronDown } from './Icons.jsx';
import { IconChevron } from './PotIcons.jsx';
import './UserMenu.css';

const roleLabel = (role) => (role === 'instructor' ? 'Instructor' : 'Student');

function initialsFor(user) {
  if (user.initials) return user.initials;
  return String(user.name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'ST';
}

export default function UserMenu({ variant = 'student' }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const isStudent = variant === 'student';

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (!wrapRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!user) return null;

  const initials = initialsFor(user);
  const handleLogout = () => {
    setOpen(false);
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div
      className={`user-menu-wrap user-menu-wrap--${variant}${isStudent ? ' pot-enter' : ''}`}
      ref={wrapRef}
      style={isStudent ? { '--d': '310ms' } : undefined}
    >
      <button
        type="button"
        className={isStudent ? 'tb-user' : 'profile user-menu__profile'}
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="เมนูผู้ใช้"
      >
        {isStudent ? (
          <span className="tb-avatar">
            {initials}
            <i className="tb-avatar-dot" />
          </span>
        ) : (
          <span className="user-menu__avatar">{initials}</span>
        )}

        <span className={isStudent ? 'tb-user-text' : 'user-menu__text'}>
          <strong>{user.name}</strong>
          <span>{roleLabel(user.role)}</span>
        </span>

        {isStudent ? (
          <IconChevron size={15} className="tb-chev" />
        ) : (
          <span className="chev user-menu__chev"><IconChevronDown size={12} /></span>
        )}
      </button>

      {open && (
        <div className="user-menu" role="menu">
          <div className="user-menu__head">
            <strong>{user.name}</strong>
            <span>{user.email}</span>
          </div>
          <button type="button" className="user-menu__logout" role="menuitem" onClick={handleLogout}>
            ออกจากระบบ
          </button>
        </div>
      )}
    </div>
  );
}
