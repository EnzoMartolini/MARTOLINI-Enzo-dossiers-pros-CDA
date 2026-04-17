import { useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  User, Users, Trophy, LogOut,
  Mail, Calendar, Shield, Star, ChevronRight,
} from "lucide-react"
import Navbar from "@/components/Navbar"
import { Badge } from "@/components/ui/badge"
import TournamentDetailDialog from "@/components/TournamentDetailDialog"
import { MOCK_USER, MOCK_TEAM } from "@/data/mockProfile"
import { useAuth } from "@/contexts/AuthContext"

// ── Mock tournaments (reprend les mêmes données) ──────────────────────────────
const MY_TOURNAMENTS = [
  { id: 1,  nom: "Rift Cup #1",    status: "COMPLETED", max_teams: 8,  teams: 8,  format_serie: "BO1", start_time: "2025-01-10T18:00", end_time: "2025-01-10T22:00", cashprize: 200  },
  { id: 2,  nom: "Winter Clash",   status: "ONGOING",   max_teams: 16, teams: 12, format_serie: "BO1", start_time: "2025-03-15T14:00", end_time: "2025-03-15T20:00", cashprize: null },
  { id: 5,  nom: "Rift Cup #2",    status: "DRAFT",     max_teams: 8,  teams: 2,  format_serie: "BO1", start_time: "2025-05-01T18:00", end_time: "2025-05-01T22:00", cashprize: null },
  { id: 4,  nom: "Gold Series S1", status: "COMPLETED", max_teams: 16, teams: 16, format_serie: "BO1", start_time: "2025-02-01T15:00", end_time: "2025-02-01T23:00", cashprize: 1000 },
  { id: 9,  nom: "Platinum Open",  status: "DRAFT",     max_teams: 16, teams: 0,  format_serie: "BO1", start_time: "2025-06-01T14:00", end_time: "2025-06-01T21:00", cashprize: 500  },
]

const STATUS_CONFIG = {
  ONGOING:   { label: "En cours", variant: "teal"    },
  COMPLETED: { label: "Terminé",  variant: "neutral" },
  DRAFT:     { label: "À venir",  variant: "warning" },
}

const TABS = [
  { key: "infos",    label: "Informations", icon: User   },
  { key: "equipe",   label: "Mon équipe",   icon: Users  },
  { key: "tournois", label: "Mes tournois", icon: Trophy },
]

const TOURNAMENT_FILTERS = [
  { key: "ALL",       label: "Tous"      },
  { key: "ONGOING",   label: "En cours"  },
  { key: "DRAFT",     label: "À venir"   },
  { key: "COMPLETED", label: "Terminés"  },
]

const ROLE_COLORS = {
  Top:         "text-warning",
  Jungle:      "text-success",
  Mid:         "text-hextech",
  ADC:         "text-danger",
  Support:     "text-gold",
  Remplaçant:  "text-text-dim",
}

// ── Sidebar ───────────────────────────────────────────────────────────────────
function Sidebar({ activeTab, onTabChange }) {
  const { logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate("/")
  }

  return (
    <aside className="w-64 shrink-0 border-r border-border flex flex-col min-h-full">
      {/* Profil résumé */}
      <div className="p-5 border-b border-border flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-gold/20 flex items-center justify-center shrink-0">
          <User className="size-5 text-gold" />
        </div>
        <div className="overflow-hidden">
          <p className="text-white font-semibold text-sm truncate">{MOCK_USER.firstName} {MOCK_USER.lastName}</p>
          <p className="text-text-dim text-xs truncate">@{MOCK_USER.username}</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex flex-col gap-1 p-3 flex-1">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => onTabChange(key)}
            className={[
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left w-full",
              activeTab === key
                ? "bg-gold/10 text-gold"
                : "text-muted-foreground hover:bg-surface-2 hover:text-white",
            ].join(" ")}
          >
            <Icon className="size-4 shrink-0" />
            {label}
            {activeTab === key && <ChevronRight className="size-3 ml-auto" />}
          </button>
        ))}
      </nav>

      {/* Déconnexion */}
      <div className="p-3 border-t border-border">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-danger hover:bg-danger/10 transition-colors w-full"
        >
          <LogOut className="size-4 shrink-0" />
          Déconnexion
        </button>
      </div>
    </aside>
  )
}

// ── Tab : Informations ────────────────────────────────────────────────────────
function InfosTab() {
  function formatDate(iso) {
    return new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" })
  }

  return (
    <div className="max-w-xl flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold text-white mb-1">Informations</h2>
        <p className="text-sm text-muted-foreground">Tes informations personnelles.</p>
      </div>

      {/* Avatar + username */}
      <div className="flex items-center gap-5 p-5 bg-card border border-border rounded-xl">
        <div className="w-16 h-16 rounded-full bg-gold/20 flex items-center justify-center shrink-0">
          <User className="size-8 text-gold" />
        </div>
        <div>
          <p className="text-white font-bold text-lg">{MOCK_USER.firstName} {MOCK_USER.lastName}</p>
          <p className="text-text-dim text-sm">@{MOCK_USER.username}</p>
        </div>
      </div>

      {/* Détails */}
      <div className="flex flex-col divide-y divide-border bg-card border border-border rounded-xl overflow-hidden">
        {[
          { icon: User,     label: "Nom complet", value: `${MOCK_USER.firstName} ${MOCK_USER.lastName}` },
          { icon: Shield,   label: "Pseudo",      value: `@${MOCK_USER.username}` },
          { icon: Mail,     label: "Email",        value: MOCK_USER.email },
          { icon: Calendar, label: "Membre depuis", value: formatDate(MOCK_USER.createdAt) },
        ].map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex items-center justify-between px-5 py-3.5">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Icon className="size-4 text-text-dim" />
              {label}
            </div>
            <span className="text-sm text-white font-medium">{value}</span>
          </div>
        ))}
      </div>

      {/* Stats */}
      <div>
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Statistiques</h3>
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Tournois joués", value: MOCK_USER.stats.tournamentsPlayed },
            { label: "Victoires",      value: MOCK_USER.stats.wins,             color: "text-success" },
            { label: "Meilleur finish", value: `#${MOCK_USER.stats.topFinish}`,  color: "text-gold" },
          ].map(({ label, value, color }) => (
            <div key={label} className="bg-card border border-border rounded-xl p-4 text-center">
              <p className={["text-2xl font-black", color ?? "text-white"].join(" ")}>{value}</p>
              <p className="text-xs text-text-dim mt-1">{label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Tab : Équipe ──────────────────────────────────────────────────────────────
function EquipeTab() {
  const starters    = MOCK_TEAM.players.filter((p) => !p.isSubstitute)
  const substitutes = MOCK_TEAM.players.filter((p) => p.isSubstitute)

  return (
    <div className="max-w-xl flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold text-white mb-1">Mon équipe</h2>
        <p className="text-sm text-muted-foreground">Composition de <span className="text-gold font-semibold">{MOCK_TEAM.name}</span> [{MOCK_TEAM.tag}]</p>
      </div>

      {/* Titulaires */}
      <div>
        <h3 className="text-xs font-semibold text-text-dim uppercase tracking-wide mb-3">Titulaires</h3>
        <div className="flex flex-col divide-y divide-border bg-card border border-border rounded-xl overflow-hidden">
          {starters.map((player) => (
            <div key={player.username} className="flex items-center justify-between px-5 py-3.5">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-surface-2 flex items-center justify-center">
                  <User className="size-4 text-text-dim" />
                </div>
                <div>
                  <p className={["text-sm font-semibold", player.username === MOCK_USER.username ? "text-gold" : "text-white"].join(" ")}>
                    @{player.username}
                    {player.username === MOCK_USER.username && <span className="ml-2 text-xs text-text-dim font-normal">(toi)</span>}
                  </p>
                </div>
              </div>
              <span className={["text-xs font-semibold", ROLE_COLORS[player.role] ?? "text-foreground"].join(" ")}>
                {player.role}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Remplaçants */}
      {substitutes.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold text-text-dim uppercase tracking-wide mb-3">Remplaçants</h3>
          <div className="flex flex-col divide-y divide-border bg-card border border-border rounded-xl overflow-hidden">
            {substitutes.map((player) => (
              <div key={player.username} className="flex items-center justify-between px-5 py-3.5 opacity-70">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-surface-2 flex items-center justify-center">
                    <User className="size-4 text-text-dim" />
                  </div>
                  <p className="text-sm text-white">@{player.username}</p>
                </div>
                <span className="text-xs font-semibold text-text-dim">{player.role}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ── Tab : Tournois ────────────────────────────────────────────────────────────
function TournoisTab() {
  const [filter, setFilter] = useState("ALL")
  const [selected, setSelected] = useState(null)

  const filtered = filter === "ALL"
    ? MY_TOURNAMENTS
    : MY_TOURNAMENTS.filter((t) => t.status === filter)

  function formatDate(iso) {
    return new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" })
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold text-white mb-1">Mes tournois</h2>
        <p className="text-sm text-muted-foreground">{filtered.length} tournoi{filtered.length > 1 ? "s" : ""}</p>
      </div>

      {/* Filtres */}
      <div className="flex items-center gap-2 flex-wrap">
        {TOURNAMENT_FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={[
              "px-4 py-1.5 rounded-full text-sm font-medium transition-colors border",
              filter === f.key
                ? "bg-gold text-background border-gold"
                : "bg-transparent text-muted-foreground border-border hover:border-text-dim hover:text-white",
            ].join(" ")}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Cards */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((t) => {
            const { label, variant } = STATUS_CONFIG[t.status] ?? STATUS_CONFIG.DRAFT
            return (
              <div
                key={t.id}
                onClick={() => setSelected(t)}
                className="bg-card border border-border rounded-xl p-5 flex flex-col gap-4 hover:border-gold/40 transition-colors cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-white font-semibold text-sm leading-snug">{t.nom}</h3>
                  <Badge variant={variant} className="shrink-0">{label}</Badge>
                </div>
                <div className="flex flex-col gap-1.5 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Users className="size-3.5 text-text-dim" />
                    <span>{t.teams} / {t.max_teams} équipes</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="size-3.5 text-text-dim" />
                    <span>{formatDate(t.start_time)}</span>
                  </div>
                  {t.cashprize && (
                    <div className="flex items-center gap-2">
                      <Trophy className="size-3.5 text-gold" />
                      <span className="text-gold font-medium">{t.cashprize} €</span>
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-border mt-auto">
                  <span className="text-xs text-text-dim uppercase">{t.format_serie}</span>
                  <span className="text-xs text-gold">Voir →</span>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Trophy className="size-10 text-text-dim mb-3" />
          <p className="text-muted-foreground text-sm">Aucun tournoi dans cette catégorie.</p>
        </div>
      )}

      <TournamentDetailDialog
        tournament={selected}
        open={!!selected}
        onOpenChange={(o) => { if (!o) setSelected(null) }}
      />
    </div>
  )
}

// ── ProfilePage ───────────────────────────────────────────────────────────────
export default function ProfilePage() {
  const [activeTab, setActiveTab] = useState("infos")

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <div className="flex flex-1">
        <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />
        <main className="flex-1 p-8 overflow-y-auto">
          {activeTab === "infos"    && <InfosTab />}
          {activeTab === "equipe"   && <EquipeTab />}
          {activeTab === "tournois" && <TournoisTab />}
        </main>
      </div>
    </div>
  )
}
