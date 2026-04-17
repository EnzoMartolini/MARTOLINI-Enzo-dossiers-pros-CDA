import { Navigate } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <span className="text-text-dim text-sm animate-pulse">Chargement…</span>
      </div>
    )
  }

  if (!user) return <Navigate to="/login" replace />

  return children
}
