import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import * as adminService from "../services/admin";
import type { AdminUser } from "../types";

const TOKEN_KEY = "hitboss_admin_token";

interface AuthContextValue {
  admin: AdminUser | null;
  token: string | null;
  booting: boolean;
  login: (email: string, password: string) => Promise<AdminUser>;
  logout: () => void;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readToken(): string | null {
  try {
    return window.sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function writeToken(token: string | null): void {
  try {
    if (token) window.sessionStorage.setItem(TOKEN_KEY, token);
    else window.sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable (private mode) — session simply won't persist across reloads */
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => readToken());
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [booting, setBooting] = useState<boolean>(() => Boolean(readToken()));

  // Validate a stored token once on boot.
  useEffect(() => {
    const stored = readToken();
    if (!stored) {
      setBooting(false);
      return;
    }
    let active = true;
    adminService
      .fetchMe(stored)
      .then((me) => {
        if (!active) return;
        setAdmin(me);
        setToken(stored);
      })
      .catch(() => {
        if (!active) return;
        writeToken(null);
        setToken(null);
        setAdmin(null);
      })
      .finally(() => {
        if (active) setBooting(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const result = await adminService.login(email, password);
    writeToken(result.token);
    setToken(result.token);
    setAdmin(result.admin);
    return result.admin;
  }, []);

  const logout = useCallback(() => {
    writeToken(null);
    setToken(null);
    setAdmin(null);
  }, []);

  const refreshMe = useCallback(async () => {
    const current = readToken();
    if (!current) return;
    const me = await adminService.fetchMe(current);
    setAdmin(me);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ admin, token, booting, login, logout, refreshMe }),
    [admin, token, booting, login, logout, refreshMe]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>.");
  return ctx;
}
