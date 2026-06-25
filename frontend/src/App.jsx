import { Routes, Route, Navigate } from "react-router-dom"
import { AuthProvider } from "@/contexts/AuthContext"
import { ChatProvider } from "@/contexts/ChatContext"
import ProtectedRoute from "@/components/ProtectedRoute"
import ChatDrawer from "@/components/ChatDrawer"
import LoginPage from "@/pages/LoginPage"
import RegisterPage from "@/pages/RegisterPage"
import OAuthCallbackPage from "@/pages/OAuthCallbackPage"
import HomePage from "@/pages/HomePage"
import TournamentsPage from "@/pages/TournamentsPage"
import ProfilePage from "@/pages/ProfilePage"
import TeamsPage from "@/pages/TeamsPage"
import DraftPage from "@/pages/DraftPage"
import AdminPage from "@/pages/AdminPage"
import PlayersPage from "@/pages/PlayersPage"
import TeamDetailPage from "@/pages/TeamDetailPage"

export default function App() {
  return (
    <AuthProvider>
      <ChatProvider>
      <ChatDrawer />
      <Routes>
        {/* Page d'accueil publique */}
        <Route path="/" element={<HomePage />} />
        <Route path="/tournois" element={<TournamentsPage />} />
        {/* TODO: remettre ProtectedRoute quand le back est prêt */}
        <Route path="/profil" element={<ProfilePage />} />
        <Route path="/equipes" element={<TeamsPage />} />
        <Route path="/equipes/:id" element={<TeamDetailPage />} />

        {/* Auth publiques */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/oauth/callback" element={<OAuthCallbackPage />} />

        {/* Draft */}
        <Route path="/draft" element={<DraftPage />} />

        {/* Admin */}
        <Route path="/admin" element={<AdminPage />} />

        {/* Joueurs */}
        <Route path="/joueurs" element={<PlayersPage />} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </ChatProvider>
    </AuthProvider>
  )
}
