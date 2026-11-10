import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './AuthProvider.jsx';

export function homeForRole(role) {
  return role === 'instructor' ? '/dashboard' : '/';
}

export function AuthBootScreen() {
  return (
    <div className="auth-boot" role="status" aria-live="polite">
      <div className="auth-boot__mark">PoT</div>
      <p>กำลังโหลด...</p>
    </div>
  );
}

export function AuthErrorScreen({ message, onRetry, onLogout }) {
  return (
    <div className="auth-boot auth-boot--error" role="alert">
      <div className="auth-boot__mark">PoT</div>
      <h1>เชื่อมต่อเซิร์ฟเวอร์ไม่ได้</h1>
      <p>{message || 'ลองอีกครั้งเมื่อการเชื่อมต่อกลับมา'}</p>
      <div className="auth-boot__actions">
        <button type="button" className="auth-button" onClick={onRetry}>ลองอีกครั้ง</button>
        <button type="button" className="auth-link" onClick={onLogout}>ออกจากระบบ</button>
      </div>
    </div>
  );
}

export function ProtectedRoute({ role }) {
  const { status, user, error, retry, logout } = useAuth();

  if (status === 'loading') return <AuthBootScreen />;
  if (status === 'error') {
    return <AuthErrorScreen message={error} onRetry={retry} onLogout={logout} />;
  }
  if (status === 'anonymous') return <Navigate to="/login" replace />;
  if (role && user?.role !== role) {
    return <Navigate to={homeForRole(user?.role)} replace />;
  }
  return <Outlet />;
}

export function GuestRoute() {
  const { status, user, error, retry, logout } = useAuth();

  if (status === 'loading') return <AuthBootScreen />;
  if (status === 'error') {
    return <AuthErrorScreen message={error} onRetry={retry} onLogout={logout} />;
  }
  if (status === 'authenticated') {
    return <Navigate to={homeForRole(user?.role)} replace />;
  }
  return <Outlet />;
}
