import { createContext, useContext, useState, useCallback } from 'react'
import { getCurrentUserId, setCurrentUserId, clearCurrentUser, getUser, findOrCreateUser } from '../lib/demoDb'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [userId, setUserId] = useState(() => getCurrentUserId())

  const profile = userId ? getUser(userId) : null

  const masuk = useCallback((nama, role) => {
    const user = findOrCreateUser(nama, role)
    setCurrentUserId(user.id)
    setUserId(user.id)
  }, [])

  const masukSebagai = useCallback((id) => {
    setCurrentUserId(id)
    setUserId(id)
  }, [])

  const signOut = useCallback(() => {
    clearCurrentUser()
    setUserId(null)
  }, [])

  const value = {
    session: profile ? { user: { id: profile.id } } : null,
    user: profile ? { id: profile.id } : null,
    profile,
    role: profile?.role ?? null,
    loading: false,
    masuk,
    masukSebagai,
    signOut,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth harus dipakai di dalam AuthProvider')
  return ctx
}
