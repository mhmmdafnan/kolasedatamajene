import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authApi } from "../api";
import { onAuthProblem } from "../api/client";

const PUBLIC_USER = { id: null, role: "public" };
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(PUBLIC_USER);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const { data } = await authApi.me();
      setUser(data);
    } catch {
      setUser(PUBLIC_USER);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    refresh();
    // Kalau di tengah jalan sesi habis / wajib ganti password, sinkronkan state.
    return onAuthProblem((err) => {
      if (err.code === "PASSWORD_CHANGE_REQUIRED") setUser((u) => ({ ...u, must_change_password: true }));
      else if (err.status === 401) setUser((u) => (u.role === "public" ? u : PUBLIC_USER));
    });
  }, [refresh]);

  const login = useCallback(async (email, password) => {
    const { data } = await authApi.login(email, password);
    setUser(data);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(PUBLIC_USER);
    }
  }, []);

  const changePassword = useCallback(async (current, next) => {
    const { data } = await authApi.changePassword(current, next);
    setUser(data);
    return data;
  }, []);

  const value = useMemo(() => {
    const isSuperAdmin = user.role === "super_admin";
    const isLoggedIn = isSuperAdmin || user.role === "internal";
    return { user, ready, isLoggedIn, isSuperAdmin, login, logout, changePassword, refresh };
  }, [user, ready, login, logout, changePassword, refresh]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth harus dipakai di dalam <AuthProvider>.");
  return ctx;
}
