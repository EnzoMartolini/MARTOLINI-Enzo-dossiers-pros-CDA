import { useState } from "react"
import { Link, useNavigate, useLocation, useSearchParams } from "react-router-dom"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import GoogleIcon from "@/components/ui/GoogleIcon"
import { useAuth } from "@/contexts/AuthContext"
import RiftArenaLogo from "@/components/RiftArenaLogo"

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000"

const schema = z.object({
  email: z
    .string()
    .min(1, "L'email est requis")
    .email("Format d'email invalide"),
  password: z
    .string()
    .min(1, "Le mot de passe est requis"),
})

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const redirectTo = location.state?.from ?? "/"
  const [serverError, setServerError] = useState(
    searchParams.get("error") ? "Erreur de connexion Google. Réessaie." : null
  )

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) })

  async function onSubmit(data) {
    setServerError(null)
    try {
      await login(data)
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setServerError(err.message)
    }
  }

  function handleGoogle() {
    window.location.href = `${API_URL}/api/auth/google`
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-md">

      <RiftArenaLogo />

      {/* Card */}
      <div className="bg-surface rounded-xl p-8 border border-border">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-white">Se connecter</h2>
          <p className="text-sm text-text-dim mt-1">Content de te revoir, invocateur.</p>
        </div>

        {/* Erreur serveur */}
        {serverError && (
          <div className="mb-4 rounded-md border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>

          {/* Email */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm text-foreground" htmlFor="email">Email</label>
            <Input
              id="email"
              type="email"
              placeholder="jean@example.com"
              aria-invalid={!!errors.email}
              {...register("email")}
            />
            {errors.email && (
              <p className="text-xs text-danger">{errors.email.message}</p>
            )}
          </div>

          {/* Mot de passe */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-sm text-foreground" htmlFor="password">Mot de passe</label>
              <Link
                to="/forgot-password"
                className="text-xs text-text-dim hover:text-gold transition-colors"
              >
                Mot de passe oublié ?
              </Link>
            </div>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              aria-invalid={!!errors.password}
              {...register("password")}
            />
            {errors.password && (
              <p className="text-xs text-danger">{errors.password.message}</p>
            )}
          </div>

          {/* Submit */}
          <Button type="submit" variant="primary" className="w-full mt-2" disabled={isSubmitting}>
            {isSubmitting ? "Connexion…" : "Se connecter"}
          </Button>

          {/* Séparateur */}
          <div className="flex items-center gap-3">
            <span className="flex-1 h-px bg-border" />
            <span className="text-xs text-text-dim">ou</span>
            <span className="flex-1 h-px bg-border" />
          </div>

          {/* Google */}
          <Button
            type="button"
            variant="outline"
            className="w-full gap-2"
            onClick={handleGoogle}
          >
            <GoogleIcon />
            Continuer avec Google
          </Button>

        </form>

        <p className="text-center text-sm text-text-dim mt-6">
          Pas encore de compte ?{" "}
          <Link to="/register" className="text-gold hover:text-gold-light underline underline-offset-4">
            Créer un compte
          </Link>
        </p>
      </div>
      </div>
    </div>
  )
}
