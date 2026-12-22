import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('spendwise_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const persistAuth = useCallback((token, userData) => {
    localStorage.setItem('spendwise_token', token);
    localStorage.setItem('spendwise_user', JSON.stringify(userData));
    setUser(userData);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('spendwise_token');
    localStorage.removeItem('spendwise_user');
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const token = localStorage.getItem('spendwise_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await authService.getProfile();
      localStorage.setItem('spendwise_user', JSON.stringify(res.user));
      setUser(res.user);
    } catch {
      logout();
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = async (credentials) => {
    const res = await authService.login(credentials);
    persistAuth(res.token, res.user);
    return res.user;
  };

  const register = async (payload) => {
    const res = await authService.register(payload);
    persistAuth(res.token, res.user);
    return res.user;
  };

  const demoLogin = async () => {
    const res = await authService.demoLogin();
    persistAuth(res.token, res.user);
    return res.user;
  };

  const updateUser = (updatedUser) => {
    localStorage.setItem('spendwise_user', JSON.stringify(updatedUser));
    setUser(updatedUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        demoLogin,
        logout,
        updateUser,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
