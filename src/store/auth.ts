import type { User } from "../types/api";

export interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
}

const STORAGE_KEY = "tm_auth";

export function getAuthState(): AuthState {
  if (typeof window === "undefined")
    return { user: null, accessToken: null, refreshToken: null };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : { user: null, accessToken: null, refreshToken: null };
  } catch {
    return { user: null, accessToken: null, refreshToken: null };
  }
}

export function setAuthState(state: AuthState): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  // Also set accessToken separately for apiFetch
  if (state.accessToken) {
    localStorage.setItem("accessToken", state.accessToken);
  } else {
    localStorage.removeItem("accessToken");
  }
}

export function clearAuthState(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem("accessToken");
}

export function isAuthenticated(): boolean {
  const state = getAuthState();
  return !!state.accessToken && !!state.user;
}
