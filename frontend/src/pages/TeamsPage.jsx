import { useState, useMemo } from "react"
import { Search, Plus, Crown, Users } from "lucide-react"
import Navbar from "@/components/Navbar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import RoleIcon from "@/components/ui/RoleIcon"
import CreateTeamDialog from "@/components/CreateTeamDialog"
import ApplyToTeamDialog from "@/components/ApplyToTeamDialog"
import { MOCK_TEAMS, ROLES } from "@/data/mockTeams"
import { MOCK_MY_REQUESTS } from "@/data/mockProfile"
import { useAuth } from "@/contexts/AuthContext"

const ROLE_COLORS = {
  Top:     "text-warning  bg-warning/10  border-warning/30",
  Jungle:  "text-success  bg-success/10  border-success/30",
  Mid:     "text-hextech  bg-hextech/10  border-hextech/30",
  ADC:     "text-danger   bg-danger/10   border-danger/30",
  Support: "text-gold     bg-gold/10     border-gold/30",
}

// ── TeamCard ─────────────────────────────────────────────────────────────────
function TeamCard({ team, onApply }) {
  const allRoles = ROLES

  function handleKeyDown(e) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onApply(team) }
  }

  return (
    <article
      onClick={() => onApply(team)}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="button"
      aria-label={`Voir l'équipe ${team.name} [${team.tag}]`}
      className="bg-card border border-border rounded-xl p-5 flex flex-col gap-4 hover:border-gold/40 transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-white font-bold text-base">
            {team.name} <span className="text-text-dim font-normal text-sm">[{team.tag}]</span>
          </h3>
          <div className="flex items-center gap-1.5 mt-1">
            <Crown className="size-3 text-gold" />
            <span className="text-xs text-text-dim">@{team.captain}</span>
          </div>
        </div>
        <span className="text-xs text-text-dim shrink-0">{team.memberCount}/5</span>
      </div>

      {/* Roster — rôles remplis vs manquants */}
      <div className="flex gap-1.5 flex-wrap">
        {allRoles.map((role) => {
          const filled = team.members.find((m) => m.role === role)
          return (
            <span
              key={role}
              className={[
                "flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium border",
                filled
                  ? ROLE_COLORS[role]
                  : "text-text-dim bg-surface-2 border-border opacity-40",
              ].join(" ")}
            >
              <RoleIcon role={role} className="w-3 h-3" style={{ opacity: filled ? 1 : 0.5 }} />
              {role}
            </span>
          )
        })}
      </div>

      {/* Recherche */}
      <div className="flex flex-col gap-1.5">
        <p className="text-xs text-text-dim uppercase tracking-wide">Recherche</p>
        <div className="flex gap-1.5 flex-wrap">
          {team.lookingFor.map((role) => (
            <span
              key={role}
              className={["flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold border", ROLE_COLORS[role]].join(" ")}
            >
              <RoleIcon role={role} className="w-3 h-3" />
              {role}
            </span>
          ))}
        </div>
      </div>

      {/* Action */}
      <div className="pt-2 border-t border-border mt-auto">
        <span className="text-xs text-gold" aria-hidden="true">Postuler →</span>
      </div>
    </article>
  )
}

// ── TeamsPage ─────────────────────────────────────────────────────────────────
export default function TeamsPage() {
  const { user: _user } = useAuth()
  const [teams, setTeams]             = useState(MOCK_TEAMS)
  const [createOpen, setCreateOpen]   = useState(false)
  const [applyTarget, setApplyTarget] = useState(null)
  const [search, setSearch]           = useState("")
  const [roleFilter, setRoleFilter]   = useState("ALL")

  // RG-012 : une demande PENDING à la fois (mock)
  const hasPendingRequest = MOCK_MY_REQUESTS.some((r) => r.status === "PENDING")

  function handleTeamCreated(team) {
    setTeams((prev) => [team, ...prev])
  }

  // Seules les équipes qui cherchent activement des joueurs apparaissent
  const filtered = useMemo(() => {
    return teams.filter((team) => {
      if (!team.isLookingForPlayers) return false
      const matchSearch = team.name.toLowerCase().includes(search.toLowerCase()) ||
                          team.tag.toLowerCase().includes(search.toLowerCase())
      const matchRole   = roleFilter === "ALL" || team.lookingFor.includes(roleFilter)
      return matchSearch && matchRole
    })
  }, [teams, search, roleFilter])

  function handleCreateClick() {
    // TODO: conditionner sur `user` quand le back est prêt
    setCreateOpen(true)
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10">
        {/* Header */}
        <div className="flex items-start justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white mb-1">Équipes</h1>
            <p className="text-muted-foreground text-sm">
              Trouve une équipe ou crée la tienne pour participer aux tournois.
            </p>
          </div>
          <Button size="lg" onClick={handleCreateClick} className="shrink-0 flex items-center gap-2">
            <Plus className="size-4" />
            Créer une équipe
          </Button>
        </div>

        {/* Barre de recherche + filtres rôle */}
        <div className="flex flex-col sm:flex-row gap-3 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-text-dim pointer-events-none" />
            <Input
              placeholder="Rechercher une équipe par nom ou tag…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap" role="group" aria-label="Filtrer par rôle">
            {["ALL", ...ROLES].map((role) => (
              <button
                key={role}
                onClick={() => setRoleFilter(role)}
                aria-pressed={roleFilter === role}
                className={[
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors border focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none",
                  roleFilter === role
                    ? role === "ALL"
                      ? "bg-gold text-background border-gold"
                      : `border ${ROLE_COLORS[role]}`
                    : "bg-transparent text-muted-foreground border-border hover:border-text-dim hover:text-white",
                ].join(" ")}
              >
                {role !== "ALL" && (
                  <RoleIcon role={role} className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {role === "ALL" ? "Tous les rôles" : role}
              </button>
            ))}
          </div>
        </div>

        {/* Résultats */}
        <p className="text-sm text-muted-foreground mb-4">
          {filtered.length} équipe{filtered.length > 1 ? "s" : ""} recherche{filtered.length > 1 ? "nt" : ""} des joueurs
        </p>

        {filtered.length > 0 ? (
          <ul role="list" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 list-none p-0 m-0">
            {filtered.map((team) => (
              <li key={team.id}>
                <TeamCard team={team} onApply={setApplyTarget} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <Users className="size-12 text-text-dim mb-4" />
            <p className="text-muted-foreground">Aucune équipe ne correspond à ta recherche.</p>
          </div>
        )}
      </main>

      <CreateTeamDialog open={createOpen} onOpenChange={setCreateOpen} onCreated={handleTeamCreated} />

      <ApplyToTeamDialog
        team={applyTarget}
        open={!!applyTarget}
        onOpenChange={(o) => { if (!o) setApplyTarget(null) }}
        hasPendingRequest={hasPendingRequest}
        onApply={(data) => {
          // TODO: POST /api/teams/:id/requests
          console.log("Demande envoyée :", data)
        }}
      />
    </div>
  )
}
