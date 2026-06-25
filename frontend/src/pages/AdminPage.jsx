import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import {
  LayoutDashboard, Users, Users2, Trophy, LogOut,
  ChevronRight, Shield, Ban, CheckCircle, XCircle,
  Trash2, Search, Crown, Clock, Activity,
  TrendingUp, Swords, UserCheck, AlertTriangle,
  Check, X, Plus,
} from "lucide-react"
import Navbar from "@/components/Navbar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import CreateTournamentDialog from "@/components/CreateTournamentDialog"
import TournamentDetailDialog from "@/components/TournamentDetailDialog"
import {
  ADMIN_STATS, MOCK_PENDING_REGISTRATIONS, ACTIVITY_LOG,
} from "@/data/mockAdmin"
import { STATUS_CONFIG, adaptTournament } from "@/pages/TournamentsPage"
import { tournamentsService } from "@/services/tournaments.service"
import { teamsService } from "@/services/teams.service"
import { apiFetch } from "@/services/api"
import { useAuth } from "@/contexts/AuthContext"
import { formatDate, formatDateTime } from "@/utils/format"

const TABS = [
  { key: "dashboard",  label: "Dashboard",      icon: LayoutDashboard },
  { key: "users",      label: "Utilisateurs",   icon: Users           },
  { key: "teams",      label: "Équipes",         icon: Users2          },
  { key: "tournaments",label: "Tournois",        icon: Trophy          },
]

const ACTIVITY_ICONS = {
  user_join:    { icon: UserCheck,  color: "text-success"  },
  team_created: { icon: Users2,     color: "text-hextech"  },
  tournament:   { icon: Trophy,     color: "text-gold"     },
  user_ban:     { icon: Ban,        color: "text-danger"   },
  match:        { icon: Swords,     color: "text-teal"     },
}

// ── Sidebar ───────────────────────────────────────────────────────────────────
function AdminSidebar({ activeTab, onTabChange }) {
  const { logout } = useAuth()
  const navigate   = useNavigate()

  async function handleLogout() {
    await logout()
    navigate("/")
  }

  return (
    <aside className="w-64 shrink-0 border-r border-border flex flex-col min-h-full">
      <div className="p-5 border-b border-border flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-danger/20 flex items-center justify-center shrink-0">
          <Shield className="size-5 text-danger" />
        </div>
        <div>
          <p className="text-white font-semibold text-sm">Administration</p>
          <p className="text-text-dim text-xs">Panel de gestion</p>
        </div>
      </div>

      <nav className="flex flex-col gap-1 p-3 flex-1">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => onTabChange(key)}
            className={[
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left w-full",
              activeTab === key
                ? "bg-danger/10 text-danger"
                : "text-muted-foreground hover:bg-surface-2 hover:text-white",
            ].join(" ")}
          >
            <Icon className="size-4 shrink-0" />
            {label}
            {key === "tournaments" && MOCK_PENDING_REGISTRATIONS.length > 0 && (
              <span className="ml-auto inline-flex items-center justify-center w-4 h-4 rounded-full bg-warning text-background text-[10px] font-bold">
                {MOCK_PENDING_REGISTRATIONS.length}
              </span>
            )}
            {activeTab === key && <ChevronRight className="size-3 ml-auto" />}
          </button>
        ))}
      </nav>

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

// ── Tab : Dashboard ───────────────────────────────────────────────────────────
function DashboardTab() {
  const stats = [
    { label: "Utilisateurs",     value: ADMIN_STATS.totalUsers,         icon: Users,      color: "text-hextech", bg: "bg-hextech/10"  },
    { label: "Équipes actives",   value: ADMIN_STATS.activeTeams,        icon: Users2,     color: "text-gold",    bg: "bg-gold/10"     },
    { label: "Tournois en cours", value: ADMIN_STATS.ongoingTournaments, icon: Trophy,     color: "text-teal",    bg: "bg-teal/10"     },
    { label: "Matchs joués",      value: ADMIN_STATS.totalMatches,       icon: Swords,     color: "text-success", bg: "bg-success/10"  },
    { label: "Utilisateurs bannis",value: ADMIN_STATS.bannedUsers,       icon: Ban,        color: "text-danger",  bg: "bg-danger/10"   },
    { label: "Inscriptions en att.",value: ADMIN_STATS.pendingRequests,  icon: Clock,      color: "text-warning", bg: "bg-warning/10"  },
  ]

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h2 className="text-xl font-bold text-white mb-1">Dashboard</h2>
        <p className="text-sm text-muted-foreground">Vue d'ensemble de la plateforme.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 xl:grid-cols-3 gap-4">
        {stats.map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="bg-card border border-border rounded-xl p-5 flex items-center gap-4">
            <div className={["w-10 h-10 rounded-lg flex items-center justify-center shrink-0", bg].join(" ")}>
              <Icon className={["size-5", color].join(" ")} />
            </div>
            <div>
              <p className="text-2xl font-black text-white">{value}</p>
              <p className="text-xs text-text-dim mt-0.5">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Activité récente */}
      <div>
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-2">
          <Activity className="size-4" /> Activité récente
        </h3>
        <div className="flex flex-col divide-y divide-border bg-card border border-border rounded-xl overflow-hidden">
          {ACTIVITY_LOG.map((entry) => {
            const { icon: Icon, color } = ACTIVITY_ICONS[entry.type] ?? { icon: Activity, color: "text-text-dim" }
            return (
              <div key={entry.id} className="flex items-center gap-3 px-5 py-3.5">
                <Icon className={["size-4 shrink-0", color].join(" ")} />
                <p className="text-sm text-white flex-1">{entry.message}</p>
                <span className="text-xs text-text-dim shrink-0">{formatDateTime(entry.date)}</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function adaptUser(u) {
  return {
    ...u,
    email: u.mail ?? "",
    riotName: "",
    status: "active",
    team: null,
    createdAt: u.created_at,
    role: u.role === "ADMIN" ? "admin" : "user",
  }
}

// ── Tab : Utilisateurs ────────────────────────────────────────────────────────
function UsersTab() {
  const [users, setUsers]       = useState([])
  const [_loading, setLoading]  = useState(true)
  const [search, setSearch]     = useState("")
  const [filter, setFilter]     = useState("ALL")
  const [confirmBan, setConfirmBan] = useState(null)

  useEffect(() => {
    apiFetch("/api/users?limit=100")
      .then((data) => setUsers((data.users ?? data).map(adaptUser)))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const filtered = users.filter((u) => {
    const matchSearch = u.username.toLowerCase().includes(search.toLowerCase())
      || u.email.toLowerCase().includes(search.toLowerCase())
    const matchFilter = filter === "ALL" || u.status === filter || (filter === "admin" && u.role === "admin")
    return matchSearch && matchFilter
  })

  function toggleBan(id) {
    setUsers((prev) => prev.map((u) =>
      u.id === id ? { ...u, status: u.status === "banned" ? "active" : "banned" } : u
    ))
    setConfirmBan(null)
  }

  function toggleAdmin(id) {
    setUsers((prev) => prev.map((u) =>
      u.id === id ? { ...u, role: u.role === "admin" ? "user" : "admin" } : u
    ))
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white mb-1">Utilisateurs</h2>
          <p className="text-sm text-muted-foreground">{filtered.length} utilisateur{filtered.length > 1 ? "s" : ""}</p>
        </div>
      </div>

      {/* Filtres + recherche */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-text-dim pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par pseudo, email, Riot…"
            className="pl-8"
          />
        </div>
        {["ALL", "active", "banned", "admin"].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={[
              "px-3 py-1.5 rounded-full text-xs font-medium border transition-colors",
              filter === f ? "bg-danger text-white border-danger" : "border-border text-muted-foreground hover:text-white",
            ].join(" ")}
          >
            {f === "ALL" ? "Tous" : f === "active" ? "Actifs" : f === "banned" ? "Bannis" : "Admins"}
          </button>
        ))}
      </div>

      {/* Liste */}
      <div className="flex flex-col divide-y divide-border bg-card border border-border rounded-xl overflow-hidden">
        {filtered.map((user) => (
          <div key={user.id}>
            {confirmBan === user.id ? (
              <div className="flex items-center justify-between px-5 py-3.5 gap-3 bg-danger/5">
                <p className="text-sm text-white">
                  {user.status === "active"
                    ? <>Bannir <span className="font-semibold text-danger">@{user.username}</span> ?</>
                    : <>Débannir <span className="font-semibold text-success">@{user.username}</span> ?</>
                  }
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  <button onClick={() => setConfirmBan(null)} className="text-xs text-text-dim hover:text-white transition-colors">Annuler</button>
                  <button
                    onClick={() => toggleBan(user.id)}
                    className={["text-xs font-semibold text-white px-3 py-1.5 rounded-lg transition-colors",
                      user.status === "active" ? "bg-danger hover:bg-danger/80" : "bg-success hover:bg-success/80"
                    ].join(" ")}
                  >
                    Confirmer
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3 px-5 py-3.5">
                {/* Avatar */}
                <div className={[
                  "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
                  user.status === "banned" ? "bg-danger/20" : "bg-surface-2",
                ].join(" ")}>
                  <span className="text-xs font-bold text-text-dim">{user.username[0].toUpperCase()}</span>
                </div>

                {/* Infos */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-white">@{user.username}</span>
                    {user.role === "admin" && (
                      <span className="text-[10px] font-bold text-danger border border-danger/30 bg-danger/10 px-1.5 py-0.5 rounded">ADMIN</span>
                    )}
                    {user.status === "banned" && (
                      <span className="text-[10px] font-bold text-warning border border-warning/30 bg-warning/10 px-1.5 py-0.5 rounded">BANNI</span>
                    )}
                  </div>
                  <p className="text-xs text-text-dim truncate">{user.email}</p>
                </div>

                {/* Équipe */}
                <span className="text-xs text-text-dim shrink-0 hidden lg:block">
                  {user.team ?? "—"}
                </span>

                {/* Date */}
                <span className="text-xs text-text-dim shrink-0 hidden xl:block">{formatDate(user.createdAt)}</span>

                {/* Actions */}
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => toggleAdmin(user.id)}
                    className={[
                      "p-1.5 rounded-md transition-colors focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none",
                      user.role === "admin"
                        ? "text-danger hover:bg-danger/10"
                        : "text-text-dim hover:text-danger hover:bg-danger/10",
                    ].join(" ")}
                    aria-label={user.role === "admin" ? `Retirer les droits admin de ${user.username}` : `Promouvoir ${user.username} admin`}
                    title={user.role === "admin" ? "Retirer les droits admin" : "Promouvoir admin"}
                  >
                    <Shield className="size-3.5" aria-hidden="true" />
                  </button>
                  <button
                    onClick={() => setConfirmBan(user.id)}
                    className={[
                      "p-1.5 rounded-md transition-colors focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none",
                      user.status === "banned"
                        ? "text-success hover:bg-success/10"
                        : "text-text-dim hover:text-warning hover:bg-warning/10",
                    ].join(" ")}
                    aria-label={user.status === "banned" ? `Débannir ${user.username}` : `Bannir ${user.username}`}
                    title={user.status === "banned" ? "Débannir" : "Bannir"}
                  >
                    <Ban className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Tab : Équipes ─────────────────────────────────────────────────────────────
function TeamsTab() {
  const [teams, setTeams]             = useState([])
  const [_loading, setLoading]        = useState(true)
  const [search, setSearch]           = useState("")
  const [dissolveTarget, setDissolveTarget] = useState(null)

  useEffect(() => {
    teamsService.getAll()
      .then((data) => setTeams(data.map((t) => ({ ...t, captain: t.owner?.username ?? "—", tournamentsPlayed: 0 }))))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const filtered = teams.filter((t) =>
    t.name.toLowerCase().includes(search.toLowerCase()) ||
    t.tag.toLowerCase().includes(search.toLowerCase()) ||
    (t.captain ?? "").toLowerCase().includes(search.toLowerCase())
  )

  function handleDissolve(id) {
    setTeams((prev) => prev.filter((t) => t.id !== id))
    setDissolveTarget(null)
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold text-white mb-1">Équipes</h2>
        <p className="text-sm text-muted-foreground">{filtered.length} équipe{filtered.length > 1 ? "s" : ""}</p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-text-dim pointer-events-none" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher par nom, tag, capitaine…"
          className="pl-8"
        />
      </div>

      <div className="flex flex-col divide-y divide-border bg-card border border-border rounded-xl overflow-hidden">
        {filtered.map((team) => (
          <div key={team.id}>
            {dissolveTarget === team.id ? (
              <div className="flex items-center justify-between px-5 py-3.5 gap-3 bg-danger/5">
                <p className="text-sm text-white">
                  Dissoudre <span className="font-semibold text-danger">{team.name} [{team.tag}]</span> ? Cette action est irréversible.
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  <button onClick={() => setDissolveTarget(null)} className="text-xs text-text-dim hover:text-white transition-colors">Annuler</button>
                  <button
                    onClick={() => handleDissolve(team.id)}
                    className="text-xs font-semibold text-white bg-danger hover:bg-danger/80 px-3 py-1.5 rounded-lg transition-colors"
                  >
                    Dissoudre
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-4 px-5 py-3.5">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">{team.name}</span>
                    <span className="text-xs text-text-dim">[{team.tag}]</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-text-dim mt-0.5">
                    <span className="flex items-center gap-1"><Crown className="size-3 text-gold" /> @{team.captain}</span>
                    <span>{team.memberCount} membres</span>
                    <span>{team.tournamentsPlayed} tournoi{team.tournamentsPlayed > 1 ? "s" : ""}</span>
                  </div>
                </div>
                <button
                  onClick={() => setDissolveTarget(team.id)}
                  className="p-1.5 rounded-md text-text-dim hover:text-danger hover:bg-danger/10 transition-colors shrink-0 focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
                  aria-label={`Dissoudre l'équipe ${team.name}`}
                  title="Dissoudre l'équipe"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Tab : Tournois ────────────────────────────────────────────────────────────
function TournamentsTab() {
  const [tournaments, setTournaments]   = useState([])
  const [_loading, setLoading]          = useState(true)
  const [pendingRegs, setPendingRegs]   = useState(MOCK_PENDING_REGISTRATIONS)

  useEffect(() => {
    tournamentsService.getAll({ limit: 100 })
      .then((data) => setTournaments(data.map(adaptTournament)))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])
  const [createOpen, setCreateOpen]     = useState(false)
  const [selectedTournament, setSelectedTournament] = useState(null)
  const [search, setSearch]             = useState("")

  const filtered = tournaments.filter((t) =>
    t.nom.toLowerCase().includes(search.toLowerCase())
  )

  function handleAcceptReg(id) {
    setPendingRegs((prev) => prev.filter((r) => r.id !== id))
  }

  function handleRejectReg(id) {
    setPendingRegs((prev) => prev.filter((r) => r.id !== id))
  }

  function handleChangeStatus(id, newStatus) {
    setTournaments((prev) => prev.map((t) => t.id === id ? { ...t, status: newStatus } : t))
  }

  function handleDelete(id) {
    setTournaments((prev) => prev.filter((t) => t.id !== id))
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white mb-1">Tournois</h2>
          <p className="text-sm text-muted-foreground">{filtered.length} tournoi{filtered.length > 1 ? "s" : ""}</p>
        </div>
      </div>

      {/* Inscriptions en attente */}
      {pendingRegs.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold text-warning uppercase tracking-wide mb-3 flex items-center gap-2">
            <AlertTriangle className="size-3.5" />
            Inscriptions en attente ({pendingRegs.length})
          </h3>
          <div className="flex flex-col divide-y divide-border bg-card border border-warning/20 rounded-xl overflow-hidden">
            {pendingRegs.map((reg) => (
              <div key={reg.id} className="flex items-center gap-4 px-5 py-3.5">
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white font-medium">
                    {reg.teamName} <span className="text-text-dim font-normal">[{reg.teamTag}]</span>
                  </p>
                  <p className="text-xs text-text-dim mt-0.5">
                    {reg.tournamentName} · Capitaine @{reg.captain} · {formatDateTime(reg.requestedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleRejectReg(reg.id)}
                    className="p-1.5 rounded-md text-text-dim hover:text-danger hover:bg-danger/10 transition-colors focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
                    aria-label={`Rejeter l'inscription de ${reg.teamName} au tournoi ${reg.tournamentName}`}
                    title="Rejeter"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                  <button
                    onClick={() => handleAcceptReg(reg.id)}
                    className="p-1.5 rounded-md text-text-dim hover:text-success hover:bg-success/10 transition-colors focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
                    aria-label={`Accepter l'inscription de ${reg.teamName} au tournoi ${reg.tournamentName}`}
                    title="Accepter"
                  >
                    <Check className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recherche */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-text-dim pointer-events-none" />
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher un tournoi…" className="pl-8" />
      </div>

      {/* Liste tournois */}
      <div className="flex flex-col divide-y divide-border bg-card border border-border rounded-xl overflow-hidden">
        {filtered.map((t) => {
          const { label, variant } = STATUS_CONFIG[t.status] ?? STATUS_CONFIG.DRAFT
          return (
            <div key={t.id} className="flex items-center gap-4 px-5 py-3.5">
              <div
                className="flex-1 min-w-0 cursor-pointer"
                onClick={() => setSelectedTournament(t)}
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-white hover:text-gold transition-colors">{t.nom}</span>
                  <Badge variant={variant}>{label}</Badge>
                </div>
                <p className="text-xs text-text-dim mt-0.5">
                  {t.teams}/{t.max_teams} équipes · {t.format_serie}
                  {t.cashprize ? ` · ${t.cashprize} €` : ""}
                </p>
              </div>

              {/* Changer le statut */}
              <select
                value={t.status}
                onChange={(e) => handleChangeStatus(t.id, e.target.value)}
                className="text-xs bg-surface-2 border border-border rounded-lg px-2 py-1.5 text-white focus:border-gold focus:outline-none shrink-0"
              >
                <option value="DRAFT">À venir</option>
                <option value="OPEN">Inscriptions</option>
                <option value="ONGOING">En cours</option>
                <option value="COMPLETED">Terminé</option>
              </select>

              <button
                onClick={() => handleDelete(t.id)}
                className="p-1.5 rounded-md text-text-dim hover:text-danger hover:bg-danger/10 transition-colors shrink-0 focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
                aria-label={`Supprimer le tournoi ${t.nom}`}
                title="Supprimer le tournoi"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          )
        })}
      </div>

      <CreateTournamentDialog open={createOpen} onOpenChange={setCreateOpen} />

      <TournamentDetailDialog
        key={selectedTournament?.id}
        tournament={selectedTournament}
        open={!!selectedTournament}
        onOpenChange={(o) => { if (!o) setSelectedTournament(null) }}
      />
    </div>
  )
}

// ── AdminPage ─────────────────────────────────────────────────────────────────
export default function AdminPage() {
  const [activeTab, setActiveTab] = useState("dashboard")

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <div className="flex flex-1">
        <AdminSidebar activeTab={activeTab} onTabChange={setActiveTab} />
        <main className="flex-1 p-8 overflow-y-auto">
          {activeTab === "dashboard"   && <DashboardTab />}
          {activeTab === "users"       && <UsersTab />}
          {activeTab === "teams"       && <TeamsTab />}
          {activeTab === "tournaments" && <TournamentsTab />}
        </main>
      </div>
    </div>
  )
}
