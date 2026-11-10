import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { APIError } from '../../lib/apiClient.js';
import * as authApi from './authApi.js';
import { clearToken, getToken, setToken, TOKEN_KEY } from './token.js';

const AuthContext = createContext(null);

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}

export function AuthProvider({ children }) {
  const [token, setTokenState] = useState(() => getToken());
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(() => (getToken() ? 'loading' : 'anonymous'));
  const [error, setError] = useState(null);

  const clearSession = useCallback(() => {
    clearToken();
    setTokenState(null);
    setUser(null);
    setStatus('anonymous');
    setError(null);
  }, []);

  const refresh = useCallback(async () => {
    const current = getToken();
    if (!current) {
      setStatus('anonymous');
      return;
    }

    setStatus('loading');
    setError(null);
    try {
      const data = await authApi.me(current);
      setTokenState(current);
      setUser(data.user);
      setStatus('authenticated');
    } catch (err) {
      if (err instanceof APIError && (err.status === 401 || err.status === 403)) {
        clearSession();
        return;
      }
      setStatus('error');
      setError(err.message || 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ลองอีกครั้ง');
    }
  }, [clearSession]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === TOKEN_KEY && !event.newValue) {
        setTokenState(null);
        setUser(null);
        setStatus('anonymous');
        setError(null);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const login = useCallback(async (input) => {
    const data = await authApi.login(input);
    setToken(data.token);
    setTokenState(data.token);
    setUser(data.user);
    setStatus('authenticated');
    setError(null);
    return data.user;
  }, []);

  const register = useCallback(async (input) => {
    const data = await authApi.register(input);
    setToken(data.token);
    setTokenState(data.token);
    setUser(data.user);
    setStatus('authenticated');
    setError(null);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    const current = token || getToken();
    clearSession();
    if (current) void authApi.logout(current).catch(() => {});
  }, [clearSession, token]);

  const value = useMemo(() => ({
    token,
    user,
    status,
    error,
    login,
    register,
    logout,
    retry: refresh,
  }), [token, user, status, error, login, register, logout, refresh]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
