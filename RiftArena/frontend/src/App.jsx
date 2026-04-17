import { Routes, Route, Navigate } from "react-router-dom"
import { AuthProvider } from "@/contexts/AuthContext"
import ProtectedRoute from "@/components/ProtectedRoute"
import LoginPage from "@/pages/LoginPage"
import RegisterPage from "@/pages/RegisterPage"
import OAuthCallbackPage from "@/pages/OAuthCallbackPage"
import HomePage from "@/pages/HomePage"

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Page d'accueil publique */}
        <Route path="/" element={<HomePage />} />

        {/* Auth publiques */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/oauth/callback" element={<OAuthCallbackPage />} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  )
}
