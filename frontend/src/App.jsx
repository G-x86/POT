import React, { useEffect, useState } from 'react';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import ArenaSelection from './pages/ArenaSelection.jsx';
import Interview from './pages/Interview.jsx';
import { clearSession, getSession } from './services/api.js';

/**
 * สลับหน้าแบบง่าย ๆ ยังไม่ใส่ router
 * รองรับ hash: #dashboard, #arena, #interview — เพื่อให้เพื่อนเข้า branch อื่นได้
 */
function getInitialView() {
  const h = window.location.hash;
  if (h === '#arena') return 'arena';
  if (h === '#interview') return 'interview';
  return 'dashboard';
}

export default function App() {
  const [signedIn, setSignedIn] = useState(
    () => Boolean(getSession()) || ['#dashboard', '#arena', '#interview'].includes(window.location.hash)
  );
  const [view, setView] = useState(getInitialView);

  // สนามและระดับที่เลือกจากหน้า Arena ส่งต่อให้ห้องสัมภาษณ์ใช้ตั้งหัวเรื่อง
  const [session, setSession] = useState({ arena: null, mode: 'normal' });

  // ซิงค์ view กับ hash เมื่อกด back/forward หรือพิมพ์ hash เอง
  useEffect(() => {
    const onHash = () => setView(getInitialView());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  function handleLogout() {
    clearSession();
    window.location.hash = '';
    setSignedIn(false);
    setView('dashboard');
  }

  const navigate = (next) => {
    window.location.hash = `#${next}`;
    setView(next);
  };

  if (!signedIn) return <Login onSuccess={() => setSignedIn(true)} />;

  if (view === 'arena') {
    return (
      <ArenaSelection
        onBack={() => navigate('dashboard')}
        onEnter={(arena, mode) => {
          setSession({ arena, mode });
          navigate('interview');
        }}
      />
    );
  }

  if (view === 'interview') {
    return (
      <Interview
        arena={session.arena}
        mode={session.mode}
        onBack={() => navigate(session.arena ? 'arena' : 'dashboard')}
      />
    );
  }

  return <Dashboard onLogout={handleLogout} onOpenArena={() => navigate('arena')} />;
}
