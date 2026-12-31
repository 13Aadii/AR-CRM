import { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch } from '../services/api';

const AuthContext = createContext(null);

// eslint-disable-next-line react-refresh/only-export-components
export function getDashboardPath(user, memberships = []) {
  if (!user) return '/login';
  if (user.isSuperAdmin) return '/dashboard/super-admin';
  const role = memberships[0]?.role;
  switch (role) {
    case 'CARRIER_ADMIN':
      return '/dashboard/carrier-admin';
    case 'COMPLIANCE_MANAGER':
      return '/dashboard/compliance';
    case 'DRIVER':
      return '/dashboard/driver';
    default:
      return '/dashboard';
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [memberships, setMemberships] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadSession = async () => {
    try {
      const data = await apiFetch('/api/auth/me');
      setUser(data.user);
      setMemberships(data.memberships || []);
    } catch {
      setUser(null);
      setMemberships([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await loadSession();
    })();
    return () => {
      active = false;
    };
  }, []);

  const login = async (email, password, captchaToken) => {
    await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, captchaToken }),
    });
    const data = await apiFetch('/api/auth/me');
    setUser(data.user);
    setMemberships(data.memberships || []);
    return data;
  };

  const logout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
      setMemberships([]);
    }
  };

  return (
    <AuthContext.Provider value={{ user, memberships, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}
