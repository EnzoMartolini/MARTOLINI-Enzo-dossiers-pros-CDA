import { useState, useEffect } from "react"
import { useParams, useNavigate, useSearchParams } from "react-router-dom"
import { ArrowLeft, Crown, Users, Trophy, CheckCircle, XCircle, Minus } from "lucide-react"
import Navbar from "@/components/Navbar"
import RoleIcon from "@/components/ui/RoleIcon"
import { teamsService } from "@/services/teams.service"

const ROLE_DISPLAY = { TOP: "Top", JUNGLE: "Jungle", MID: "Mid", ADC: "ADC", SUPPORT: "Support" }

const ROLE_COLORS = {
  Top:     "text-warning",
  Jungle:  "text-success",
  Mid:     "text-hextech",
  ADC:     "text-danger",
  Support: "text-gold",
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" })
}

export default function TeamDetailPage() {
  const { id }        = useParams()
  const navigate      = useNavigate()
  const [searchParams] = useSearchParams()

  const [team, setTeam]       = useState(null)
  const [matches, setMatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)
  const [tab, setTab]         = useState("membres")

  const teamId = parseInt(id)

  useEffect(() => {
    if (!teamId) return
    Promise.all([
      teamsService.getById(teamId),
      teamsService.getMatches(teamId),
    ])
      .then(([t, m]) => { setTeam(t); setMatches(m ?? []) })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [teamId])

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-text-dim">Chargement…</p>
        </div>
      </div>
    )
  }

  if (error || !team) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-danger">{error ?? "Équipe introuvable"}</p>
        </div>
      </div>
    )
  }

  const wins   = matches.filter((m) => m.winner_match_roster?.team?.id === teamId).length
  const losses = matches.filter((m) => m.winner_match_roster && m.winner_match_roster.team?.id !== teamId).length

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-6 py-10">
        {/* Retour */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-white transition-colors mb-6"
        >
          <ArrowLeft className="size-4" />
          Retour
        </button>

        {/* Header équipe */}
        <div className="bg-card border border-border rounded-xl p-6 mb-6 flex items-center gap-5">
          <div className="w-16 h-16 rounded-full bg-gold/20 flex items-center justify-center shrink-0">
            <Users className="size-8 text-gold" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold text-white">
              {team.name} <span className="text-text-dim font-normal text-lg">[{team.tag}]</span>
            </h1>
            <p className="text-text-dim text-sm flex items-center gap-1.5 mt-1">
              <Crown className="size-3.5 text-gold" />
              Capitaine : <span className="text-white font-medium">@{team.owner?.username}</span>
            </p>
          </div>
          {/* Stats rapides */}
          <div className="flex items-center gap-6 shrink-0">
            <div className="text-center">
              <p className="text-2xl font-bold text-white">{team.memberCount ?? 0}</p>
              <p className="text-xs text-text-dim">membres</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-success">{wins}</p>
              <p className="text-xs text-text-dim">victoires</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-danger">{losses}</p>
              <p className="text-xs text-text-dim">défaites</p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 border-b border-border">
          {[
            { key: "membres",  label: `Membres (${team.memberCount ?? 0})` },
            { key: "historique", label: `Historique (${matches.length})` },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={[
                "px-4 py-2 text-sm font-medium transition-colors -mb-px border-b-2",
                tab === t.key
                  ? "text-white border-gold"
                  : "text-muted-foreground border-transparent hover:text-white",
              ].join(" ")}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Membres */}
        {tab === "membres" && (
          <div className="flex flex-col gap-2">
            {team.members?.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center bg-card border border-border rounded-xl">
                <Users className="size-10 text-text-dim mb-3" />
                <p className="text-muted-foreground">Aucun membre pour l'instant.</p>
              </div>
            ) : (
              team.members.map((m) => {
                const isTeamOwner = m.user?.id === team.owner?.id
                const roleLabel   = ROLE_DISPLAY[m.role] ?? m.role
                return (
                  <div key={m.id} className="flex items-center gap-3 bg-card border border-border rounded-lg px-4 py-3">
                    <div className="w-9 h-9 rounded-full bg-surface-2 flex items-center justify-center shrink-0">
                      <span className="text-sm font-bold text-gold">
                        {(m.user?.username ?? "?")[0].toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-sm font-medium flex items-center gap-1.5 truncate">
                        @{m.user?.username}
                        {isTeamOwner && <Crown className="size-3 text-gold shrink-0" />}
                      </p>
                      <p className="text-text-dim text-xs">{m.rank ?? "Non classé"}</p>
                    </div>
                    {m.role && (
                      <span className={["flex items-center gap-1 text-xs px-2.5 py-1 rounded-full border border-border bg-surface-2 shrink-0 font-medium", ROLE_COLORS[roleLabel] ?? "text-text-dim"].join(" ")}>
                        <RoleIcon role={roleLabel} className="w-3.5 h-3.5" />
                        {roleLabel}
                      </span>
                    )}
                  </div>
                )
              })
            )}
          </div>
        )}

        {/* Historique */}
        {tab === "historique" && (
          <div className="flex flex-col gap-2">
            {matches.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center bg-card border border-border rounded-xl">
                <Trophy className="size-10 text-text-dim mb-3" />
                <p className="text-muted-foreground">Aucun match joué pour l'instant.</p>
              </div>
            ) : (
              matches.map((m) => {
                const isFirst  = m.first_roster_rel?.team?.id === teamId
                const opponent = isFirst ? m.second_roster_rel?.team : m.first_roster_rel?.team
                const won      = m.winner_match_roster?.team?.id === teamId
                const lost     = m.winner_match_roster && !won

                return (
                  <div key={m.id} className={[
                    "flex items-center gap-4 bg-card border rounded-lg px-4 py-3",
                    won  ? "border-success/30" : lost ? "border-danger/30" : "border-border",
                  ].join(" ")}>
                    {/* Résultat */}
                    <div className="shrink-0">
                      {won  ? <CheckCircle className="size-5 text-success" />
                            : lost ? <XCircle className="size-5 text-danger" />
                            : <Minus className="size-5 text-text-dim" />}
                    </div>

                    {/* Info match */}
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-sm font-medium truncate">
                        vs <span className="text-gold">{opponent?.name ?? "Inconnu"}</span>
                        {opponent?.tag && <span className="text-text-dim font-normal"> [{opponent.tag}]</span>}
                      </p>
                      <p className="text-text-dim text-xs">
                        {won ? "Victoire" : lost ? "Défaite" : "En cours"}
                        {m.tournament?.id && ` · Tournoi #${m.tournament.id}`}
                      </p>
                    </div>

                    {/* Badge */}
                    <span className={[
                      "text-xs font-bold px-2.5 py-1 rounded-full shrink-0",
                      won  ? "bg-success/10 text-success"
                           : lost ? "bg-danger/10 text-danger"
                           : "bg-surface-2 text-text-dim",
                    ].join(" ")}>
                      {won ? "V" : lost ? "D" : "—"}
                    </span>
                  </div>
                )
              })
            )}
          </div>
        )}
      </main>
    </div>
  )
}
