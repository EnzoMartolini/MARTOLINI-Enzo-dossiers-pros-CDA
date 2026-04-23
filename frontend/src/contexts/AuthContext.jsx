import { createContext, useContext, useState, useEffect, useCallback } from "react"

const AuthContext = createContext(null)

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000"

export function AuthProvider({ children }) {
  // Token stocké en mémoire uniquement (pas localStorage — XSS safe)
  const [accessToken, setAccessToken] = useState(null)
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // Tente de renouveler le token au démarrage via le refresh token (cookie httpOnly)
  useEffect(() => {
    refresh().finally(() => setLoading(false))
  }, [])

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/auth/refresh`, {
        method: "POST",
        credentials: "include", // envoie le cookie httpOnly refresh token
      })
      if (!res.ok) throw new Error("refresh failed")
      const data = await res.json()
      setAccessToken(data.accessToken)
      setUser(data.user)
    } catch {
      setAccessToken(null)
      setUser(null)
    }
  }, [])

  const login = useCallback(async ({ email, password }) => {
    const res = await fetch(`${API_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email, password }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.message ?? "Identifiants invalides")
    }
    const data = await res.json()
    setAccessToken(data.accessToken)
    setUser(data.user)
    return data
  }, [])

  const register = useCallback(async ({ firstName, lastName, email, password }) => {
    const res = await fetch(`${API_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ firstName, lastName, email, password }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.message ?? "Erreur lors de l'inscription")
    }
    const data = await res.json()
    setAccessToken(data.accessToken)
    setUser(data.user)
    return data
  }, [])

  const logout = useCallback(async () => {
    await fetch(`${API_URL}/api/auth/logout`, {
      method: "POST",
      credentials: "include",
    }).catch(() => {})
    setAccessToken(null)
    setUser(null)
  }, [])

  // Injecte le token dans les headers pour les appels API protégés
  const authFetch = useCallback(
    async (url, options = {}) => {
      const res = await fetch(url, {
        ...options,
        credentials: "include",
        headers: {
          ...options.headers,
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
      })
      // Token expiré → on tente un refresh automatique
      if (res.status === 401) {
        await refresh()
        return fetch(url, {
          ...options,
          credentials: "include",
          headers: {
            ...options.headers,
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          },
        })
      }
      return res
    },
    [accessToken, refresh]
  )

  return (
    <AuthContext.Provider
      value={{ user, accessToken, loading, login, register, logout, refresh, authFetch }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>")
  return ctx
}
