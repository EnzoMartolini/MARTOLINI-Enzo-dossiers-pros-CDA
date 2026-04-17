import { Routes, Route, Navigate } from "react-router-dom"
import { AuthProvider } from "@/contexts/AuthContext"
import ProtectedRoute from "@/components/ProtectedRoute"
import LoginPage from "@/pages/LoginPage"
import RegisterPage from "@/pages/RegisterPage"
import OAuthCallbackPage from "@/pages/OAuthCallbackPage"

function Placeholder({ title }) {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <h1 className="text-2xl font-bold text-gold">{title}</h1>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Auth publiques */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/oauth/callback" element={<OAuthCallbackPage />} />

        {/* Pages protégées */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Placeholder title="Dashboard — à venir" />
            </ProtectedRoute>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </AuthProvider>
  )
}
