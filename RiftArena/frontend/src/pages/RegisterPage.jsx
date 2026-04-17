import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import GoogleIcon from "@/components/ui/GoogleIcon"
import { useAuth } from "@/contexts/AuthContext"
import RiftArenaLogo from "@/components/RiftArenaLogo"

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000"

const schema = z
  .object({
    username: z
      .string()
      .min(3, "Minimum 3 caractères")
      .max(30, "Maximum 30 caractères")
      .regex(/^[a-zA-Z0-9_]+$/, "Alphanumérique et _ uniquement"),
    firstName: z
      .string()
      .min(2, "Minimum 2 caractères")
      .max(50, "Maximum 50 caractères")
      .regex(/^[a-zA-ZÀ-ÿ\s'-]+$/, "Caractères invalides"),
    lastName: z
      .string()
      .min(2, "Minimum 2 caractères")
      .max(50, "Maximum 50 caractères")
      .regex(/^[a-zA-ZÀ-ÿ\s'-]+$/, "Caractères invalides"),
    email: z
      .string()
      .min(1, "L'email est requis")
      .email("Format d'email invalide")
      .max(254, "Email trop long"),
    password: z
      .string()
      .min(8, "Minimum 8 caractères")
      .max(128, "Maximum 128 caractères")
      .regex(/[A-Z]/, "Au moins une majuscule")
      .regex(/[0-9]/, "Au moins un chiffre"),
    confirmPassword: z.string().min(1, "Confirme ton mot de passe"),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Les mots de passe ne correspondent pas",
    path: ["confirmPassword"],
  })

function PasswordStrength({ password = "" }) {
  const checks = [
    { label: "8 caractères", ok: password.length >= 8 },
    { label: "Majuscule", ok: /[A-Z]/.test(password) },
    { label: "Chiffre", ok: /[0-9]/.test(password) },
  ]
  const score = checks.filter((c) => c.ok).length

  if (!password) return null

  const colors = ["bg-danger", "bg-warning", "bg-success"]
  const labels = ["Faible", "Moyen", "Fort"]

  return (
    <div className="mt-1.5 flex flex-col gap-1.5">
      <div className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
              i < score ? colors[score - 1] : "bg-border"
            }`}
          />
        ))}
      </div>
      <div className="flex gap-3">
        {checks.map((c) => (
          <span
            key={c.label}
            className={`text-xs transition-colors ${c.ok ? "text-success" : "text-text-dim"}`}
          >
            {c.ok ? "✓" : "·"} {c.label}
          </span>
        ))}
        <span className={`ml-auto text-xs font-medium ${colors[score - 1]?.replace("bg-", "text-") ?? "text-text-dim"}`}>
          {password ? labels[score - 1] ?? "" : ""}
        </span>
      </div>
    </div>
  )
}

export default function RegisterPage() {
  const { register: registerUser } = useAuth()
  const navigate = useNavigate()
  const [serverError, setServerError] = useState(null)

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) })

  const passwordValue = watch("password", "")

  async function onSubmit(data) {
    setServerError(null)
    try {
      await registerUser(data)
      navigate("/", { replace: true })
    } catch (err) {
      setServerError(err.message)
    }
  }

  function handleGoogle() {
    window.location.href = `${API_URL}/api/auth/google`
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md">

      <RiftArenaLogo />

      {/* Card */}
      <div className="bg-surface rounded-xl p-8 border border-border">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-white">Créer un compte</h2>
          <p className="text-sm text-text-dim mt-1">Rejoins la plateforme et participe aux tournois.</p>
        </div>

        {/* Erreur serveur */}
        {serverError && (
          <div className="mb-4 rounded-md border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>

          {/* Username */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm text-foreground" htmlFor="username">
              Nom d'utilisateur
            </label>
            <Input
              id="username"
              placeholder="invocateur_42"
              aria-invalid={!!errors.username}
              {...register("username")}
            />
            {errors.username && (
              <p className="text-xs text-danger">{errors.username.message}</p>
            )}
            <p className="text-xs text-text-dim">3–30 caractères, lettres, chiffres et _ uniquement</p>
          </div>

          {/* Prénom + Nom */}
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm text-foreground" htmlFor="firstName">Prénom</label>
              <Input
                id="firstName"
                placeholder="Jean"
                aria-invalid={!!errors.firstName}
                {...register("firstName")}
              />
              {errors.firstName && (
                <p className="text-xs text-danger">{errors.firstName.message}</p>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm text-foreground" htmlFor="lastName">Nom</label>
              <Input
                id="lastName"
                placeholder="Dupont"
                aria-invalid={!!errors.lastName}
                {...register("lastName")}
              />
              {errors.lastName && (
                <p className="text-xs text-danger">{errors.lastName.message}</p>
              )}
            </div>
          </div>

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
            <label className="text-sm text-foreground" htmlFor="password">Mot de passe</label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              aria-invalid={!!errors.password}
              {...register("password")}
            />
            <PasswordStrength password={passwordValue} />
            {errors.password && (
              <p className="text-xs text-danger">{errors.password.message}</p>
            )}
          </div>

          {/* Confirmation */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm text-foreground" htmlFor="confirmPassword">
              Confirmation du mot de passe
            </label>
            <Input
              id="confirmPassword"
              type="password"
              placeholder="••••••••"
              aria-invalid={!!errors.confirmPassword}
              {...register("confirmPassword")}
            />
            {errors.confirmPassword && (
              <p className="text-xs text-danger">{errors.confirmPassword.message}</p>
            )}
          </div>

          {/* Submit */}
          <Button type="submit" variant="primary" className="w-full mt-2" disabled={isSubmitting}>
            {isSubmitting ? "Création…" : "Créer un compte"}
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
            S'inscrire avec Google
          </Button>

        </form>

        <p className="text-center text-sm text-text-dim mt-6">
          Déjà un compte ?{" "}
          <Link to="/login" className="text-gold hover:text-gold-light underline underline-offset-4">
            Se connecter
          </Link>
        </p>
      </div>
      </div>
    </div>
  )
}
