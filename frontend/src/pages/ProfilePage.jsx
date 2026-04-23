import { useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  User, Users, Trophy, LogOut,
  Mail, Calendar, Shield, ChevronRight,
  Check, X, Clock, Eye, EyeOff,
  CheckCircle, XCircle, UserMinus, Crown, ArrowDown, Plus,
  Gamepad2, RefreshCw,
} from "lucide-react"
import Navbar from "@/components/Navbar"
import { Badge } from "@/components/ui/badge"
import RoleIcon from "@/components/ui/RoleIcon"
import TournamentDetailDialog from "@/components/TournamentDetailDialog"
import { MOCK_USER, MOCK_TEAM, MOCK_MY_REQUESTS, MOCK_REGISTRATIONS, MOCK_TEAM_STATS } from "@/data/mockProfile"
import { useAuth } from "@/contexts/AuthContext"
import { cn } from "@/lib/utils"
import { winRate } from "@/utils/player"

// ── Mock tournaments (reprend les mêmes données) ──────────────────────────────
const MY_TOURNAMENTS = [
  { id: 1,  nom: "Rift Cup #1",    status: "COMPLETED", max_teams: 8,  teams: 8,  format_serie: "BO1", start_time: "2025-01-10T18:00", end_time: "2025-01-10T22:00", cashprize: 200,  inscription_price: 0 },
  { id: 2,  nom: "Winter Clash",   status: "ONGOING",   max_teams: 16, teams: 12, format_serie: "BO1", start_time: "2025-03-15T14:00", end_time: "2025-03-15T20:00", cashprize: null, inscription_price: 0 },
  { id: 5,  nom: "Rift Cup #2",    status: "OPEN",      max_teams: 8,  teams: 5,  format_serie: "BO1", start_time: "2025-05-01T18:00", end_time: "2025-05-01T22:00", cashprize: null, inscription_price: 0 },
  { id: 4,  nom: "Gold Series S1", status: "COMPLETED", max_teams: 16, teams: 16, format_serie: "BO1", start_time: "2025-02-01T15:00", end_time: "2025-02-01T23:00", cashprize: 1000, inscription_price: 0 },
  { id: 9,  nom: "Platinum Open",  status: "OPEN",      max_teams: 16, teams: 3,  format_serie: "BO1", start_time: "2025-06-01T14:00", end_time: "2025-06-01T21:00", cashprize: 500, inscription_price: 5 },
]

const STATUS_CONFIG = {
  OPEN:      { label: "Inscriptions ouvertes", variant: "hextech" },
  ONGOING:   { label: "En cours",              variant: "teal"    },
  COMPLETED: { label: "Terminé",               variant: "neutral" },
  DRAFT:     { label: "À venir",               variant: "warning" },
}

const REGISTRATION_CONFIG = {
  PENDING:   { label: "En attente",  icon: Clock,        color: "text-warning" },
  CONFIRMED: { label: "Confirmée",   icon: CheckCircle,  color: "text-success" },
  REJECTED:  { label: "Rejetée",     icon: XCircle,      color: "text-danger"  },
}

const TABS = [
  { key: "infos",    label: "Informations", icon: User     },
  { key: "lol",      label: "Joueur LoL",   icon: Gamepad2 },
  { key: "equipe",   label: "Mon équipe",   icon: Users    },
  { key: "tournois", label: "Mes tournois", icon: Trophy   },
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
function LolIcon({ className }) {
  return (
    <img
      src="https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-champ-select/global/default/svg/icon-lol.svg"
      alt="League of Legends"
      className={className}
      style={{ objectFit: "contain", opacity: 0.7 }}
      onError={(e) => {
        e.target.src = "https://ddragon.leagueoflegends.com/cdn/14.24.1/img/profileicon/29.png"
      }}
    />
  )
}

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
          { icon: User,      label: "Nom complet",   value: `${MOCK_USER.firstName} ${MOCK_USER.lastName}` },
          { icon: Shield,    label: "Pseudo",        value: `@${MOCK_USER.username}` },
          { icon: LolIcon,   label: "Nom invocateur",  value: MOCK_USER.riotName },
          { icon: Mail,      label: "Email",         value: MOCK_USER.email },
          { icon: Calendar,  label: "Membre depuis", value: formatDate(MOCK_USER.createdAt) },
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
  const [isVisible, setIsVisible]   = useState(MOCK_TEAM.isLookingForPlayers)
  const [requests, setRequests]     = useState(MOCK_TEAM.pendingRequests)
  const [myRequests, setMyRequests] = useState(MOCK_MY_REQUESTS)

  // Gestion des membres (mock local)
  const [localPlayers, setLocalPlayers]     = useState(MOCK_TEAM.players)
  const [captainUsername, setCaptainUsername] = useState(MOCK_TEAM.captain)
  const [localIsCaptain, setLocalIsCaptain] = useState(MOCK_TEAM.isCaptain)
  const [kickTarget, setKickTarget]         = useState(null)
  const [transferTarget, setTransferTarget] = useState(null)

  const starters    = localPlayers.filter((p) => !p.isSubstitute)
  const substitutes = localPlayers.filter((p) => p.isSubstitute)

  function handleAccept(id) {
    setRequests((prev) => prev.filter((r) => r.id !== id))
    // TODO: PATCH /api/teams/:id/requests/:requestId { status: "ACCEPTED" }
  }

  function handleReject(id) {
    setRequests((prev) => prev.filter((r) => r.id !== id))
    // TODO: PATCH /api/teams/:id/requests/:requestId { status: "REJECTED" }
  }

  function handleCancelMyRequest(id) {
    setMyRequests((prev) => prev.filter((r) => r.id !== id))
    // TODO: DELETE /api/teams/requests/:requestId
  }

  function handleKick(username) {
    setLocalPlayers((prev) => prev.filter((p) => p.username !== username))
    setKickTarget(null)
    // TODO: DELETE /api/teams/:id/members/:username
  }

  function handleTransfer(username) {
    setCaptainUsername(username)
    setLocalIsCaptain(false)
    setTransferTarget(null)
    // TODO: PATCH /api/teams/:id/captain { newCaptain: username }
  }

  function handleBench(username) {
    setLocalPlayers((prev) =>
      prev.map((p) => p.username === username ? { ...p, isSubstitute: true } : p)
    )
    // TODO: PATCH /api/teams/:id/members/:username { isSubstitute: true }
  }

  function handlePromote(username) {
    setLocalPlayers((prev) =>
      prev.map((p) => p.username === username ? { ...p, isSubstitute: false } : p)
    )
    // TODO: PATCH /api/teams/:id/members/:username { isSubstitute: false }
  }

  function formatDate(iso) {
    return new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" })
  }

  // Rendu d'une ligne membre avec actions capitaine
  function MemberRow({ player, dimmed = false }) {
    const isMe        = player.username === MOCK_USER.username
    const isCaptainRow = player.username === captainUsername
    const canAct      = localIsCaptain && !isMe

    if (kickTarget === player.username) {
      return (
        <div className="flex items-center justify-between px-5 py-3.5 gap-3 bg-danger/5">
          <p className="text-sm text-white">
            Exclure <span className="font-semibold text-danger">@{player.username}</span> de l'équipe ?
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button onClick={() => setKickTarget(null)} className="text-xs text-text-dim hover:text-white transition-colors">
              Annuler
            </button>
            <button
              onClick={() => handleKick(player.username)}
              className="text-xs font-semibold text-white bg-danger hover:bg-danger/80 px-3 py-1.5 rounded-lg transition-colors"
            >
              Confirmer
            </button>
          </div>
        </div>
      )
    }

    if (transferTarget === player.username) {
      return (
        <div className="flex items-center justify-between px-5 py-3.5 gap-3 bg-gold/5">
          <p className="text-sm text-white">
            Transférer le capitanat à <span className="font-semibold text-gold">@{player.username}</span> ?
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button onClick={() => setTransferTarget(null)} className="text-xs text-text-dim hover:text-white transition-colors">
              Annuler
            </button>
            <button
              onClick={() => handleTransfer(player.username)}
              className="text-xs font-semibold text-white bg-gold hover:bg-gold/80 px-3 py-1.5 rounded-lg transition-colors"
            >
              Confirmer
            </button>
          </div>
        </div>
      )
    }

    return (
      <div className={["flex items-center justify-between px-5 py-3.5 gap-2", dimmed ? "opacity-70" : ""].join(" ")}>
        {/* Infos joueur */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-full bg-surface-2 flex items-center justify-center shrink-0">
            <User className="size-4 text-text-dim" />
          </div>
          <div className="min-w-0">
            <p className={["text-sm font-semibold truncate", isMe ? "text-gold" : "text-white"].join(" ")}>
              @{player.username}
              {isMe && <span className="ml-2 text-xs text-text-dim font-normal">(toi)</span>}
              {isCaptainRow && !isMe && (
                <span className="ml-2 inline-flex items-center gap-0.5 text-xs text-gold font-normal">
                  <Crown className="size-3" /> capitaine
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Droite : rôle + actions */}
        <div className="flex items-center gap-2 shrink-0">
          {player.isSubstitute ? (
            /* Remplaçant : label "Remplaçant" + icône du poste si connu */
            <span className="flex items-center gap-1 text-xs font-semibold text-text-dim">
              {player.role && player.role !== "Remplaçant" && (
                <RoleIcon role={player.role} className="w-3.5 h-3.5 opacity-50" />
              )}
              Remplaçant
            </span>
          ) : (
            /* Titulaire : affiche le rôle réel */
            <span className={["flex items-center gap-1 text-xs font-semibold", ROLE_COLORS[player.role] ?? "text-text-dim"].join(" ")}>
              <RoleIcon role={player.role} className="w-3.5 h-3.5" />
              {player.role}
            </span>
          )}

          {/* Boutons d'action — capitaine uniquement, pas sur soi-même */}
          {canAct && (
            <div className="flex items-center gap-1 ml-1">
              {!player.isSubstitute ? (
                <>
                  {/* Titulaire → mettre sur le banc */}
                  <button
                    onClick={() => handleBench(player.username)}
                    className="p-1.5 rounded-md text-text-dim hover:text-warning hover:bg-warning/10 transition-colors focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
                    aria-label={`Mettre ${player.username} sur le banc`}
                    title="Mettre sur le banc"
                  >
                    <ArrowDown className="size-3.5" aria-hidden="true" />
                  </button>
                  {/* Transférer le capitanat */}
                  <button
                    onClick={() => { setTransferTarget(player.username); setKickTarget(null) }}
                    className="p-1.5 rounded-md text-text-dim hover:text-gold hover:bg-gold/10 transition-colors focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
                    aria-label={`Transférer le capitanat à ${player.username}`}
                    title="Transférer le capitanat"
                  >
                    <Crown className="size-3.5" aria-hidden="true" />
                  </button>
                </>
              ) : (
                /* Remplaçant → promouvoir dans le roster actif */
                <button
                  onClick={() => handlePromote(player.username)}
                  className="p-1.5 rounded-md text-text-dim hover:text-success hover:bg-success/10 transition-colors focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
                  aria-label={`Promouvoir ${player.username} dans le roster actif`}
                  title="Ajouter au roster actif"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                </button>
              )}
              {/* Exclure de l'équipe — disponible pour tous */}
              <button
                onClick={() => { setKickTarget(player.username); setTransferTarget(null) }}
                className="p-1.5 rounded-md text-text-dim hover:text-danger hover:bg-danger/10 transition-colors focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
                aria-label={`Exclure ${player.username} de l'équipe`}
                title="Exclure de l'équipe"
              >
                <UserMinus className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-xl flex flex-col gap-6">
      {/* Header équipe */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white mb-1">Mon équipe</h2>
          <p className="text-sm text-muted-foreground">
            Composition de <span className="text-gold font-semibold">{MOCK_TEAM.name}</span> [{MOCK_TEAM.tag}]
          </p>
        </div>

        {/* Toggle visibilité — capitaine uniquement */}
        {localIsCaptain && (
          <button
            onClick={() => setIsVisible((v) => !v)}
            aria-pressed={isVisible}
            aria-label={isVisible ? "Masquer l'équipe de la liste publique" : "Afficher l'équipe dans la liste publique"}
            className={[
              "flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-colors shrink-0 focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none",
              isVisible
                ? "border-success/40 bg-success/10 text-success hover:bg-success/20"
                : "border-border bg-surface-2 text-text-dim hover:border-text-dim hover:text-white",
            ].join(" ")}
          >
            {isVisible ? <Eye className="size-3.5" aria-hidden="true" /> : <EyeOff className="size-3.5" aria-hidden="true" />}
            {isVisible ? "Visible" : "Masquée"}
          </button>
        )}
      </div>

      {/* Titulaires */}
      <div>
        <h3 className="text-xs font-semibold text-text-dim uppercase tracking-wide mb-3">Titulaires</h3>
        <div className="flex flex-col divide-y divide-border bg-card border border-border rounded-xl overflow-hidden">
          {starters.map((player) => (
            <MemberRow key={player.username} player={player} />
          ))}
        </div>
      </div>

      {/* Remplaçants */}
      {substitutes.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold text-text-dim uppercase tracking-wide mb-3">Remplaçants</h3>
          <div className="flex flex-col divide-y divide-border bg-card border border-border rounded-xl overflow-hidden">
            {substitutes.map((player) => (
              <MemberRow key={player.username} player={player} dimmed />
            ))}
          </div>
        </div>
      )}

      {/* Demandes reçues — capitaine uniquement (RG-014) */}
      {localIsCaptain && (
        <div>
          <h3 className="text-xs font-semibold text-text-dim uppercase tracking-wide mb-3">
            Demandes reçues
            {requests.length > 0 && (
              <span className="ml-2 inline-flex items-center justify-center w-4 h-4 rounded-full bg-gold text-background text-[10px] font-bold">
                {requests.length}
              </span>
            )}
          </h3>

          {requests.length === 0 ? (
            <div className="bg-card border border-border rounded-xl px-5 py-4 text-sm text-text-dim">
              Aucune demande en attente.
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-border bg-card border border-border rounded-xl overflow-hidden">
              {requests.map((req) => (
                <div key={req.id} className="flex items-center justify-between px-5 py-3.5 gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-surface-2 flex items-center justify-center shrink-0">
                      <User className="size-4 text-text-dim" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm text-white font-semibold truncate">@{req.username}</p>
                      <p className="flex items-center gap-1 text-xs text-text-dim flex-wrap">
                        Poste :
                        <span className={["flex items-center gap-0.5", ROLE_COLORS[req.role] ?? "text-foreground"].join(" ")}>
                          <RoleIcon role={req.role} className="w-3 h-3" />
                          {req.role}
                        </span>
                        <span className="opacity-40">·</span>
                        {formatDate(req.requestedAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleReject(req.id)}
                      className="p-1.5 rounded-md text-danger hover:bg-danger/10 transition-colors"
                      title="Rejeter"
                    >
                      <X className="size-4" />
                    </button>
                    <button
                      onClick={() => handleAccept(req.id)}
                      className="p-1.5 rounded-md text-success hover:bg-success/10 transition-colors"
                      title="Accepter"
                    >
                      <Check className="size-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Stats en tournoi */}
      {MOCK_TEAM_STATS ? (
        <div>
          <h3 className="text-xs font-semibold text-text-dim uppercase tracking-wide mb-3">
            Statistiques en tournoi
          </h3>

          {/* Chiffres clés */}
          <div className="grid grid-cols-4 gap-3 mb-4">
            {[
              { label: "Tournois",   value: MOCK_TEAM_STATS.tournamentsPlayed },
              { label: "Titres",     value: MOCK_TEAM_STATS.wins,        color: "text-gold"    },
              { label: "Matchs W",   value: MOCK_TEAM_STATS.matchWins,   color: "text-success" },
              { label: "Matchs L",   value: MOCK_TEAM_STATS.matchLosses, color: "text-danger"  },
            ].map(({ label, value, color }) => (
              <div key={label} className="bg-card border border-border rounded-xl p-3 text-center">
                <p className={["text-2xl font-black", color ?? "text-white"].join(" ")}>{value}</p>
                <p className="text-[10px] text-text-dim mt-0.5">{label}</p>
              </div>
            ))}
          </div>

          {/* Meilleur résultat */}
          <div className="flex items-center justify-between px-4 py-2.5 rounded-lg bg-gold/10 border border-gold/30 mb-3">
            <span className="text-xs text-gold/80">Meilleur résultat</span>
            <span className="text-sm font-bold text-gold">{MOCK_TEAM_STATS.bestFinish}</span>
          </div>

          {/* Historique détaillé */}
          <div className="flex flex-col divide-y divide-border bg-card border border-border rounded-xl overflow-hidden">
            {MOCK_TEAM_STATS.history.map((t) => (
              <div key={t.id} className="flex items-center justify-between px-5 py-3.5 gap-3">
                <div className="min-w-0">
                  <p className="text-sm text-white font-medium truncate">{t.nom}</p>
                  <p className="text-xs text-text-dim mt-0.5">
                    {new Date(t.date).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" })}
                    {t.cashprize && (
                      <span className="ml-2 text-gold">+{t.cashprize} €</span>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs text-text-dim">{t.matchW}W {t.matchL}L</span>
                  <span className={[
                    "text-xs font-semibold px-2 py-0.5 rounded-full border",
                    t.result === "winner"   ? "text-gold    border-gold/30    bg-gold/10"    :
                    t.result === "finalist" ? "text-hextech border-hextech/30 bg-hextech/10" :
                    t.result === "semi"     ? "text-teal    border-teal/30    bg-teal/10"    :
                                             "text-text-dim border-border     bg-surface-2"  ,
                  ].join(" ")}>
                    {t.finish}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Mes demandes envoyées — joueurs sans capitanat */}
      {!localIsCaptain && (
        <div>
          <h3 className="text-xs font-semibold text-text-dim uppercase tracking-wide mb-3">Mes demandes envoyées</h3>

          {myRequests.length === 0 ? (
            <div className="bg-card border border-border rounded-xl px-5 py-4 text-sm text-text-dim">
              Aucune demande envoyée.
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-border bg-card border border-border rounded-xl overflow-hidden">
              {myRequests.map((req) => (
                <div key={req.id} className="flex items-center justify-between px-5 py-3.5 gap-3">
                  <div className="min-w-0">
                    <p className="text-sm text-white font-semibold truncate">{req.teamName} <span className="text-text-dim font-normal">[{req.teamTag}]</span></p>
                    <p className="flex items-center gap-1 text-xs text-text-dim flex-wrap">
                      Poste :
                      <span className={["flex items-center gap-0.5", ROLE_COLORS[req.role] ?? "text-foreground"].join(" ")}>
                        <RoleIcon role={req.role} className="w-3 h-3" />
                        {req.role}
                      </span>
                      <span className="opacity-40">·</span>
                      {formatDate(req.requestedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {req.status === "PENDING" && (
                      <>
                        <span className="flex items-center gap-1 text-xs text-warning">
                          <Clock className="size-3" /> En attente
                        </span>
                        <button
                          onClick={() => handleCancelMyRequest(req.id)}
                          className="text-xs text-danger hover:text-danger/80 transition-colors"
                        >
                          Annuler
                        </button>
                      </>
                    )}
                    {req.status === "ACCEPTED" && (
                      <span className="flex items-center gap-1 text-xs text-success">
                        <Check className="size-3" /> Accepté
                      </span>
                    )}
                    {req.status === "REJECTED" && (
                      <span className="flex items-center gap-1 text-xs text-danger">
                        <X className="size-3" /> Rejeté
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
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
            const reg = MOCK_REGISTRATIONS.find((r) => r.tournamentId === t.id)
            const regCfg = reg ? REGISTRATION_CONFIG[reg.status] : null
            return (
              <div
                key={t.id}
                onClick={() => setSelected(t)}
                className="bg-card border border-border rounded-xl p-5 flex flex-col gap-4 hover:border-gold/40 transition-colors cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-white font-semibold text-sm leading-snug">{t.nom}</h3>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <Badge variant={variant}>{label}</Badge>
                    {regCfg && (
                      <span className={["flex items-center gap-1 text-xs font-medium", regCfg.color].join(" ")}>
                        <regCfg.icon className="size-3" />
                        {regCfg.label}
                      </span>
                    )}
                  </div>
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
        key={selected?.id}
        tournament={selected}
        open={!!selected}
        onOpenChange={(o) => { if (!o) setSelected(null) }}
      />
    </div>
  )
}

// ── Tab : Joueur LoL ──────────────────────────────────────────────────────────
const ROLES = ["Top", "Jungle", "Mid", "ADC", "Support"]

const RANK_EMBLEM = (tier) =>
  `https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-shared-components/global/default/images/ranked-emblem/emblem-${tier.toLowerCase()}.png`

function LolTab({ onTabChange }) {
  const [riotId, setRiotId]   = useState("")
  const [role, setRole]       = useState(null)
  const [rankData, setRankData] = useState(null)
  const [syncing, setSyncing] = useState(false)
  const [saved, setSaved]     = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setSaved(false)
    // TODO: PATCH /api/users/me { riotId, role }

    if (riotId) {
      setSyncing(true)
      // TODO: GET /api/riot/rank?riotId=riotId — remplacer par vrai appel API
      await new Promise((r) => setTimeout(r, 1000))
      setRankData({ rank: "Diamond", division: "II", lp: 75, wins: 150, losses: 120 })
      setSyncing(false)
    }
    setSaved(true)
  }

  const wr = rankData ? winRate(rankData.wins, rankData.losses) : 0

  return (
    <div className="max-w-xl flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold text-white mb-1">Joueur LoL</h2>
        <p className="text-sm text-muted-foreground">Tes informations League of Legends.</p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">

        {/* ID Riot */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold text-text-dim uppercase tracking-wide">
            ID Riot
          </label>
          <input
            value={riotId}
            onChange={(e) => { setRiotId(e.target.value); setSaved(false) }}
            placeholder="Pseudo#TAG"
            className="bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-gold placeholder:text-text-dim transition-colors"
          />
        </div>

        {/* Rôle principal */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold text-text-dim uppercase tracking-wide">
            Rôle principal
          </label>
          <div className="flex flex-wrap gap-2">
            {ROLES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => { setRole(r); setSaved(false) }}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none",
                  role === r
                    ? "border-gold bg-gold/10 text-gold"
                    : "border-border text-muted-foreground hover:border-text-dim hover:text-white"
                )}
              >
                <RoleIcon role={r} className="w-4 h-4" aria-hidden="true" />
                {r}
              </button>
            ))}
          </div>
        </div>

        {/* Rang — affiché après synchronisation */}
        {rankData && (
          <div className="flex flex-col gap-2">
            <p className="text-xs font-semibold text-text-dim uppercase tracking-wide">Rang</p>
            <div className="flex items-center gap-4 bg-surface-2 border border-border rounded-lg px-4 py-3">
              <img
                src={RANK_EMBLEM(rankData.rank)}
                alt={rankData.rank}
                className="w-12 h-12 object-contain shrink-0"
                onError={(e) => { e.target.style.display = "none" }}
              />
              <div>
                <p className="text-white font-bold">
                  {rankData.rank}{rankData.division ? ` ${rankData.division}` : ""}
                  <span className="ml-2 text-gold text-sm font-semibold">{rankData.lp} LP</span>
                </p>
                <p className="text-xs text-text-dim mt-0.5">
                  <span className="text-success">{rankData.wins}V</span>
                  {" "}<span className="text-danger">{rankData.losses}D</span>
                  <span className="ml-2 text-foreground font-medium">{wr}% WR</span>
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Équipe — lecture seule */}
        <div className="flex flex-col gap-2">
          <p className="text-xs font-semibold text-text-dim uppercase tracking-wide">Équipe</p>
          {MOCK_TEAM ? (
            <div className="flex items-center justify-between bg-surface-2 border border-border rounded-lg px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gold/20 flex items-center justify-center shrink-0">
                  <Users className="size-4 text-gold" />
                </div>
                <div>
                  <p className="text-white font-semibold text-sm">{MOCK_TEAM.name}</p>
                  <p className="text-text-dim text-xs">[{MOCK_TEAM.tag}]</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onTabChange("equipe")}
                className="text-xs text-gold hover:text-gold/80 transition-colors"
              >
                Voir →
              </button>
            </div>
          ) : (
            <p className="text-sm text-text-dim bg-surface-2 border border-border rounded-lg px-4 py-3">
              Tu n'es dans aucune équipe.
            </p>
          )}
        </div>

        {/* Bouton Sauvegarder */}
        <div className="flex items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={syncing}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gold text-background text-sm font-semibold hover:bg-gold-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {syncing && <RefreshCw className="size-3.5 animate-spin" aria-hidden="true" />}
            {syncing ? "Sauvegarde…" : "Sauvegarder"}
          </button>
          {saved && !syncing && (
            <span className="flex items-center gap-1.5 text-sm text-success">
              <Check className="size-4" aria-hidden="true" /> Enregistré
            </span>
          )}
        </div>
      </form>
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
          {activeTab === "lol"      && <LolTab onTabChange={setActiveTab} />}
          {activeTab === "equipe"   && <EquipeTab />}
          {activeTab === "tournois" && <TournoisTab />}
        </main>
      </div>
    </div>
  )
}
