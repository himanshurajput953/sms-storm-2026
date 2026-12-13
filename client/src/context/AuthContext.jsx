import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState('login');
  const { addToast } = useToast();

  useEffect(() => {
    let active = true;
    const token = localStorage.getItem('sms_storm_token');
    if (!token) {
      setLoading(false);
      return;
    }

    api
      .me()
      .then((res) => {
        if (active) setUser(res.user);
      })
      .catch(() => {
        localStorage.removeItem('sms_storm_token');
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const persistSession = useCallback((res) => {
    localStorage.setItem('sms_storm_token', res.token);
    setUser(res.user);
    setAuthModalOpen(false);
    return res.user;
  }, []);

  const login = useCallback(
    async (email, password) => {
      const res = await api.login({ email, password });
      const signedIn = persistSession(res);
      addToast({
        type: 'success',
        title: 'Authenticated',
        message: `Signed in as ${signedIn.name} (${signedIn.role.toUpperCase()})`,
      });
      return signedIn;
    },
    [persistSession, addToast]
  );

  const register = useCallback(
    async (name, email, password) => {
      const res = await api.register({ name, email, password });
      const created = persistSession(res);
      addToast({
        type: 'success',
        title: 'Demo Account Created',
        message: `Welcome, ${created.name}!`,
      });
      return created;
    },
    [persistSession, addToast]
  );

  const demoLogin = useCallback(
    async (role = 'admin') => {
      const creds =
        role === 'admin'
          ? { email: 'admin@smsstorm.demo', password: 'AdminDemo!2026' }
          : { email: 'operator@smsstorm.demo', password: 'OperatorDemo!2026' };
      return login(creds.email, creds.password);
    },
    [login]
  );

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // Ignore network errors on logout
    }
    localStorage.removeItem('sms_storm_token');
    setUser(null);
    addToast({
      type: 'info',
      title: 'Signed Out',
      message: 'Returned to Public Sandbox Operator mode.',
    });
  }, [addToast]);

  const openAuthModal = useCallback((tab = 'login') => {
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAdmin: user?.role === 'admin',
        loading,
        authModalOpen,
        setAuthModalOpen,
        authModalTab,
        setAuthModalTab,
        openAuthModal,
        login,
        register,
        demoLogin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
