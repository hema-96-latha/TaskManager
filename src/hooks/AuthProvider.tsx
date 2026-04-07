import React, { createContext, useState, useEffect, useCallback } from 'react'
import { api } from '../lib/api'
import type { User, AuthTokens } from '../lib/api'

export interface AuthContextType {
  user: User | null
  loading: boolean
  pendingOtpEmail: string | null
  login: (userData: User, tokens: AuthTokens) => void
  setPendingOtpEmail: (email: string | null) => void
  logout: () => Promise<void>
  refreshAccessToken: () => Promise<boolean>
  isAuthenticated: boolean
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [pendingOtpEmail, setPendingOtpEmail] = useState<string | null>(null)

  useEffect(() => {
    const storedUser = localStorage.getItem('user')
    const token = localStorage.getItem('accessToken')

    if (storedUser && token) {
      try {
        setUser(JSON.parse(storedUser))
      } catch (e) {
        console.error('Failed to parse stored user', e)
      }
    }
    setLoading(false)
  }, [])

  const login = (userData: User, tokens: AuthTokens) => {
    localStorage.setItem('user', JSON.stringify(userData))
    localStorage.setItem('accessToken', tokens.accessToken)
    localStorage.setItem('refreshToken', tokens.refreshToken)
    setUser(userData)
  }

  const logout = useCallback(async () => {
    const refreshToken = localStorage.getItem('refreshToken')
    // Call server logout (best-effort — clear locally regardless)
    if (refreshToken) {
      try {
        await api.auth.logout(refreshToken)
      } catch (e) {
        console.warn('Server logout failed, clearing locally', e)
      }
    }
    localStorage.removeItem('user')
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    setUser(null)
  }, [])

  const refreshAccessToken = useCallback(async (): Promise<boolean> => {
    const refreshToken = localStorage.getItem('refreshToken')
    if (!refreshToken) return false
    try {
      const res = await api.auth.refresh(refreshToken)
      if (res?.data?.tokens?.accessToken) {
        localStorage.setItem('accessToken', res.data.tokens.accessToken)
        if (res.data.tokens.refreshToken) {
          localStorage.setItem('refreshToken', res.data.tokens.refreshToken)
        }
        return true
      }
    } catch {
      await logout()
    }
    return false
  }, [logout])

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        pendingOtpEmail,
        login,
        setPendingOtpEmail,
        logout,
        refreshAccessToken,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
