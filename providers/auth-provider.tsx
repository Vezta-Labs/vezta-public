"use client"

import { createContext, useContext, type ReactNode } from "react"
import type { AuthUser } from "@/lib/api/auth"

interface AuthContextValue {
  isAuthenticated: boolean
  isLoading: boolean
  user: AuthUser | null
  setUser: (user: AuthUser | null) => void
  hasBetaAccess: boolean
  activateKey: (key: string, fingerprint?: string | null) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue>({
  isAuthenticated: false,
  isLoading: true,
  user: null,
  setUser: () => {},
  hasBetaAccess: false,
  activateKey: async () => {},
  logout: async () => {},
})

export function useAuth() {
  return useContext(AuthContext)
}

export function AuthProvider({ children }: { children: ReactNode }) {
  // [proprietary]
  return <AuthContext.Provider value={{
    isAuthenticated: false,
    isLoading: false,
    user: null,
    setUser: () => {},
    hasBetaAccess: false,
    activateKey: async () => {},
    logout: async () => {},
  }}>{children}</AuthContext.Provider>
}
