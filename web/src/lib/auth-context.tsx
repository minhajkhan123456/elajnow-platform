"use client";

import { createContext, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import { apiFetch } from "./api";

export type Role = "PATIENT" | "DOCTOR" | "AGENT" | "ADMIN";

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
  status?: string;
  profile: Record<string, unknown> | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  login: (role: Role, email: string, password: string) => Promise<AuthUser>;
  loginWithGoogle: (email: string, fullName: string, googleId: string) => Promise<AuthUser>;
  signupPatient: (email: string, password: string, fullName: string) => Promise<AuthUser>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const TOKEN_KEY = "elajnow_token";
const USER_KEY = "elajnow_user";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedToken = window.localStorage.getItem(TOKEN_KEY);
    const storedUser = window.localStorage.getItem(USER_KEY);
    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  function persist(newToken: string, newUser: AuthUser) {
    window.localStorage.setItem(TOKEN_KEY, newToken);
    window.localStorage.setItem(USER_KEY, JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  }

  async function login(role: Role, email: string, password: string) {
    const path = `/api/auth/${role.toLowerCase()}/login`;
    const data = await apiFetch<{ token: string; user: AuthUser }>(path, {
      method: "POST",
      body: { email, password },
      auth: false,
    });
    persist(data.token, data.user);
    return data.user;
  }

  async function loginWithGoogle(email: string, fullName: string, googleId: string) {
    const data = await apiFetch<{ token: string; user: AuthUser }>("/api/auth/patient/google", {
      method: "POST",
      body: { email, fullName, googleId },
      auth: false,
    });
    persist(data.token, data.user);
    return data.user;
  }

  async function signupPatient(email: string, password: string, fullName: string) {
    const data = await apiFetch<{ token: string; user: AuthUser }>("/api/auth/patient/signup", {
      method: "POST",
      body: { email, password, fullName },
      auth: false,
    });
    persist(data.token, data.user);
    return data.user;
  }

  function logout() {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }

  const value = useMemo(
    () => ({ user, token, loading, login, loginWithGoogle, signupPatient, logout }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user, token, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
