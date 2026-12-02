"use client";
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';

const AuthContext = createContext({
  user: null,
  setUser: () => {},
  isAuthenticated: false,
  loading: true,
  login: async () => ({ success: false }),
  logout: async () => {},
  refreshUser: async () => null
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store'
      });
      if (!res.ok) {
        setUser(null);
        return null;
      }
      const data = await res.json();
      if (data.success && data.user) {
        setUser(data.user);
        return data.user;
      }
      setUser(null);
      return null;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (emailOrUser, password) => {
    if (emailOrUser && typeof emailOrUser === 'object') {
      setUser(emailOrUser);
      const verifiedUser = await refreshUser();
      return { success: !!verifiedUser, user: verifiedUser };
    }

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: emailOrUser, password })
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setUser(null);
        return {
          success: false,
          message: data.message || 'Invalid email or password.'
        };
      }

      if (data.user) {
        setUser(data.user);
      }
      const verifiedUser = await refreshUser();
      return {
        success: true,
        user: verifiedUser || data.user
      };
    } catch {
      return {
        success: false,
        message: 'Unable to reach authentication service.'
      };
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include'
      });
    } finally {
      setUser(null);
      router.push('/login');
      router.refresh();
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        isAuthenticated: !!user,
        loading,
        login,
        logout,
        refreshUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    return {
      user: null,
      setUser: () => {},
      isAuthenticated: false,
      loading: false,
      login: async () => ({ success: false }),
      logout: async () => {},
      refreshUser: async () => null
    };
  }
  return context;
};