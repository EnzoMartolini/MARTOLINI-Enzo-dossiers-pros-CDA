import { useEffect, useRef } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"

/**
 * Le backend redirige ici après le flow Google OAuth :
 * /oauth/callback?token=<accessToken>
 *
 * On récupère le token, on hydrate le contexte via refresh
 * (le refresh token httpOnly est déjà posé par le backend),
 * puis on redirige vers l'app.
 */
export default function OAuthCallbackPage() {
  const [params] = useSearchParams()
  const { refresh } = useAuth()
  const navigate = useNavigate()
  const called = useRef(false)

  useEffect(() => {
    if (called.current) return
    called.current = true

    const error = params.get("error")
    if (error) {
      navigate(`/login?error=${encodeURIComponent(error)}`, { replace: true })
      return
    }

    // Le backend a posé le cookie httpOnly → on rafraîchit le contexte
    refresh()
      .then(() => navigate("/", { replace: true }))
      .catch(() => navigate("/login?error=oauth_failed", { replace: true }))
  }, [])

  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <p className="text-text-dim text-sm animate-pulse">Connexion en cours…</p>
    </div>
  )
}
