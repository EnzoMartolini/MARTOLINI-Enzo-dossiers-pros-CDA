import { useState, useEffect, useRef } from "react"
import { useNavigate } from "react-router-dom"
import {
  User, Users, Trophy, LogOut,
  Mail, Calendar, Shield, ChevronRight,
  Check, X, Crown,
  Gamepad2, RefreshCw, Search, Loader2, AlertCircle,
  LayoutDashboard, ChevronLeft, Trash2, ShieldCheck, ShieldOff, Ban,
} from "lucide-react"
import Navbar from "@/components/Navbar"
import { Badge } from "@/components/ui/badge"
import RoleIcon from "@/components/ui/RoleIcon"
import TournamentDetailDialog from "@/components/TournamentDetailDialog"
import { useAuth } from "@/contexts/AuthContext"
import { cn } from "@/lib/utils"
import { winRate } from "@/utils/player"
import { riotService } from "@/services/riot.service"
import { profilPlayerService } from "@/services/profilPlayer.service"
import { playersService } from "@/services/players.service"
import { teamsService } from "@/services/teams.service"
import { tournamentsService } from "@/services/tournaments.service"
import { adaptTournament, STATUS_CONFIG as TOURNAMENT_STATUS_CONFIG } from "@/pages/TournamentsPage"
import { API_URL } from "@/services/api.js"
import { adminService } from "@/services/admin.service.js"

const DDR = "https://ddragon.leagueoflegends.com/cdn/15.1.1"
const ROLE_API_MAP_REVERSE = { Top: "TOP", Jungle: "JUNGLE", Mid: "MID", ADC: "ADC", Support: "SUPPORT" }

const STATUS_CONFIG = {
  OPEN:      { label: "Inscriptions ouvertes", variant: "hextech" },
  ONGOING:   { label: "En cours",              variant: "teal"    },
  COMPLETED: { label: "Terminé",               variant: "neutral" },
  DRAFT:     { label: "À venir",               variant: "warning" },
}

const TABS = [
  { key: "infos",    label: "Informations", icon: User     },
  { key: "lol",      label: "Joueur LoL",   icon: Gamepad2 },
  { key: "equipe",   label: "Mon équipe",   icon: Users    },
  { key: "tournois", label: "Mes tournois", icon: Trophy   },
]

const ADMIN_TABS = [
  { key: "admin-dashboard", label: "Dashboard",  icon: LayoutDashboard },
  { key: "admin-users",     label: "Utilisateurs", icon: User            },
  { key: "admin-equipes",   label: "Équipes",    icon: Users           },
  { key: "admin-tournois",  label: "Tournois",   icon: Trophy          },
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
  const { logout, user } = useAuth()
  const navigate = useNavigate()
  const isAdmin = user?.role === "ADMIN"

  async function handleLogout() {
    await logout()
    navigate("/")
  }

  const NavBtn = ({ tabKey, label, Icon }) => (
    <button
      onClick={() => onTabChange(tabKey)}
      className={[
        "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left w-full",
        activeTab === tabKey
          ? "bg-gold/10 text-gold"
          : "text-muted-foreground hover:bg-surface-2 hover:text-white",
      ].join(" ")}
    >
      <Icon className="size-4 shrink-0" />
      {label}
      {activeTab === tabKey && <ChevronRight className="size-3 ml-auto" />}
    </button>
  )

  return (
    <aside className="w-64 shrink-0 border-r border-border flex flex-col min-h-full">
      {/* Profil résumé */}
      <div className="p-5 border-b border-border flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-gold/20 flex items-center justify-center shrink-0">
          <User className="size-5 text-gold" />
        </div>
        <div className="overflow-hidden">
          <p className="text-white font-semibold text-sm truncate">{user?.username ?? "—"}</p>
          {isAdmin && <span className="text-[10px] text-gold font-bold uppercase tracking-wider">Admin</span>}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex flex-col gap-1 p-3 flex-1 overflow-y-auto">
        <p className="text-[10px] text-text-dim uppercase tracking-wider px-3 mb-1">Mon compte</p>
        {TABS.map(({ key, label, icon: Icon }) => (
          <NavBtn key={key} tabKey={key} label={label} Icon={Icon} />
        ))}

        {isAdmin && (
          <>
            <div className="border-t border-border my-2" />
            <p className="text-[10px] text-gold uppercase tracking-wider px-3 mb-1 flex items-center gap-1">
              <Shield className="size-3" /> Administration
            </p>
            {ADMIN_TABS.map(({ key, label, icon: Icon }) => (
              <NavBtn key={key} tabKey={key} label={label} Icon={Icon} />
            ))}
          </>
        )}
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
  const { user } = useAuth()

  function formatDate(iso) {
    if (!iso) return "—"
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
          <p className="text-white font-bold text-lg">{user?.username ?? "—"}</p>
          <p className="text-text-dim text-sm">@{user?.username ?? "—"}</p>
        </div>
      </div>

      {/* Détails */}
      <div className="flex flex-col divide-y divide-border bg-card border border-border rounded-xl overflow-hidden">
        {[
          { icon: Shield,    label: "Pseudo",        value: `@${user?.username ?? "—"}` },
          { icon: Mail,      label: "Email",         value: user?.mail ?? "—" },
          { icon: Calendar,  label: "Membre depuis", value: formatDate(user?.created_at) },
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
    </div>
  )
}

// ── Tab : Équipe ──────────────────────────────────────────────────────────────
function EquipeTab() {
  const { authFetch, user } = useAuth()
  const [team, setTeam]                   = useState(undefined)
  const [loading, setLoading]             = useState(true)
  const [actionError, setActionError]     = useState(null)
  const [kickConfirm, setKickConfirm]     = useState(null)   // username à exclure
  const [transferTarget, setTransferTarget] = useState(null) // username pour transfer
  const [acting, setActing]               = useState(false)

  async function loadTeam() {
    try {
      const profil = await profilPlayerService.getMe(authFetch)
      if (!profil?.team) { setTeam(null); return }
      setTeam(await teamsService.getById(profil.team.id))
    } catch {
      setTeam(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadTeam() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function handleRequest(teamId, requestId, status) {
    setActionError(null)
    try {
      const res = await authFetch(`${API_URL}/api/request/${teamId}/requests/${requestId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      })
      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error(e.message ?? "Erreur")
      }
      setTeam(await teamsService.getById(teamId))
    } catch (err) {
      setActionError(err.message)
    }
  }

  async function handleKick(username) {
    setActing(true)
    setActionError(null)
    try {
      await teamsService.kickMember(authFetch, team.id, username)
      setKickConfirm(null)
      setTeam(await teamsService.getById(team.id))
    } catch (err) {
      setActionError(err.message)
    } finally {
      setActing(false)
    }
  }

  async function handleTransferOwner(username) {
    setActing(true)
    setActionError(null)
    try {
      await teamsService.transferOwner(authFetch, team.id, username)
      setTransferTarget(null)
      setTeam(await teamsService.getById(team.id))
    } catch (err) {
      setActionError(err.message)
    } finally {
      setActing(false)
    }
  }

  const isOwner = user && team && team.owner?.id === user.id

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-text-dim text-sm py-8">
        <Loader2 className="size-4 animate-spin" /> Chargement…
      </div>
    )
  }

  return (
    <div className="max-w-xl flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold text-white mb-1">Mon équipe</h2>
        <p className="text-sm text-muted-foreground">
          {team
            ? <>Composition de <span className="text-gold font-semibold">{team.name}</span> [{team.tag}]</>
            : "Rejoins ou crée une équipe pour participer aux tournois."}
        </p>
      </div>

      {!team ? (
        <div className="flex flex-col items-center justify-center py-16 text-center bg-card border border-border rounded-xl">
          <Users className="size-10 text-text-dim mb-3" />
          <p className="text-white font-semibold mb-1">Tu n'es dans aucune équipe</p>
          <p className="text-sm text-text-dim max-w-xs">
            Rejoins une équipe existante depuis la page Équipes, ou crée la tienne.
          </p>
        </div>
      ) : (
        <>
          {/* En-tête équipe */}
          <div className="bg-card border border-border rounded-xl px-5 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gold/20 flex items-center justify-center shrink-0">
                <Users className="size-5 text-gold" />
              </div>
              <div>
                <p className="text-white font-semibold">
                  {team.name} <span className="text-text-dim font-normal text-sm">[{team.tag}]</span>
                </p>
                <p className="text-text-dim text-xs flex items-center gap-1 mt-0.5">
                  <Crown className="size-3 text-gold" /> @{team.owner?.username}
                </p>
              </div>
            </div>
            <span className="text-xs text-text-dim shrink-0">{team.memberCount}/5</span>
          </div>

          {/* Membres */}
          <div className="flex flex-col gap-2">
            <p className="text-xs font-semibold text-text-dim uppercase tracking-wide">Membres</p>
            {actionError && <p className="text-danger text-xs">{actionError}</p>}
            {team.members?.length > 0 ? (
              <div className="flex flex-col gap-2">
                {team.members.map((m) => {
                  const isMemberOwner = m.user?.id === team.owner?.id
                  const isKickConfirming   = kickConfirm === m.user?.username
                  const isTransferConfirming = transferTarget === m.user?.username
                  return (
                    <div key={m.id} className="flex flex-col gap-2 bg-card border border-border rounded-lg px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-surface-2 flex items-center justify-center shrink-0">
                          <span className="text-sm font-bold text-gold">
                            {(m.user?.username ?? "?")[0].toUpperCase()}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-white text-sm font-medium flex items-center gap-1.5 truncate">
                            @{m.user?.username}
                            {isMemberOwner && <Crown className="size-3 text-gold shrink-0" />}
                          </p>
                          <p className="text-text-dim text-xs">{m.rank ?? "Non classé"}</p>
                        </div>
                        {m.role && (
                          <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded border text-text-dim border-border shrink-0">
                            <RoleIcon role={ROLE_DISPLAY[m.role] ?? m.role} className="w-3 h-3" />
                            {ROLE_DISPLAY[m.role] ?? m.role}
                          </span>
                        )}
                        {isOwner && !isMemberOwner && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => setTransferTarget(isTransferConfirming ? null : m.user?.username)}
                              className="text-xs text-gold border border-gold/30 bg-gold/10 hover:bg-gold/20 px-2 py-1 rounded transition-colors"
                              title="Transférer le rôle owner"
                            >
                              <Crown className="size-3" />
                            </button>
                            <button
                              onClick={() => setKickConfirm(isKickConfirming ? null : m.user?.username)}
                              className="text-xs text-danger border border-danger/30 bg-danger/10 hover:bg-danger/20 px-2 py-1 rounded transition-colors"
                              title="Exclure"
                            >
                              <X className="size-3" />
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Confirmation kick */}
                      {isKickConfirming && (
                        <div className="flex items-center gap-2 pl-11 pt-1">
                          <p className="text-xs text-white flex-1">Exclure <span className="text-danger font-semibold">@{m.user?.username}</span> ?</p>
                          <button
                            onClick={() => handleKick(m.user?.username)}
                            disabled={acting}
                            className="text-xs font-semibold text-danger border border-danger/30 bg-danger/10 hover:bg-danger/20 px-2.5 py-1 rounded transition-colors"
                          >
                            Confirmer
                          </button>
                          <button onClick={() => setKickConfirm(null)} className="text-xs text-text-dim hover:text-white transition-colors">Annuler</button>
                        </div>
                      )}

                      {/* Confirmation transfer owner */}
                      {isTransferConfirming && (
                        <div className="flex items-center gap-2 pl-11 pt-1">
                          <p className="text-xs text-white flex-1">Transférer le rôle owner à <span className="text-gold font-semibold">@{m.user?.username}</span> ?</p>
                          <button
                            onClick={() => handleTransferOwner(m.user?.username)}
                            disabled={acting}
                            className="text-xs font-semibold text-gold border border-gold/30 bg-gold/10 hover:bg-gold/20 px-2.5 py-1 rounded transition-colors"
                          >
                            Confirmer
                          </button>
                          <button onClick={() => setTransferTarget(null)} className="text-xs text-text-dim hover:text-white transition-colors">Annuler</button>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="text-text-dim text-sm">Aucun membre pour l'instant.</p>
            )}
          </div>

          {/* Demandes en attente — capitaine uniquement */}
          {isOwner && (
            <div className="flex flex-col gap-2">
              <p className="text-xs font-semibold text-text-dim uppercase tracking-wide flex items-center gap-2">
                Demandes en attente
                {team.pendingRequests?.length > 0 && (
                  <span className="bg-gold text-background text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                    {team.pendingRequests.length}
                  </span>
                )}
              </p>
              {team.pendingRequests?.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {team.pendingRequests.map((req) => (
                    <div key={req.id} className="flex items-center gap-3 bg-card border border-border rounded-lg px-4 py-3">
                      <div className="w-8 h-8 rounded-full bg-surface-2 flex items-center justify-center shrink-0">
                        <span className="text-sm font-bold text-text-dim">
                          {(req.user?.username ?? "?")[0].toUpperCase()}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-sm font-medium truncate">@{req.user?.username}</p>
                        <p className="text-text-dim text-xs">
                          {req.sent_by === "PLAYER" ? "Demande du joueur" : "Invitation en attente"}
                        </p>
                      </div>
                      {req.sent_by === "PLAYER" && (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => handleRequest(team.id, req.id, "ACCEPTED")}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-success/10 border border-success/30 text-success text-xs font-medium hover:bg-success/20 transition-colors"
                          >
                            <Check className="size-3" /> Accepter
                          </button>
                          <button
                            onClick={() => handleRequest(team.id, req.id, "REFUSED")}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-danger/10 border border-danger/30 text-danger text-xs font-medium hover:bg-danger/20 transition-colors"
                          >
                            <X className="size-3" /> Refuser
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-card border border-border rounded-xl p-4 text-center">
                  <p className="text-text-dim text-sm">Aucune demande en attente.</p>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}

// ── Tab : Tournois ────────────────────────────────────────────────────────────
function TournoisTab() {
  const { authFetch, user } = useAuth()
  const [tournaments, setTournaments] = useState([])
  const [loading, setLoading]         = useState(true)
  const [filter, setFilter]           = useState("ALL")
  const [selected, setSelected]       = useState(null)

  useEffect(() => {
    tournamentsService.getMine(authFetch)
      .then((data) => setTournaments(data.map((t) => adaptTournament(t, user?.id))))
      .catch(() => setTournaments([]))
      .finally(() => setLoading(false))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = filter === "ALL"
    ? tournaments
    : tournaments.filter((t) => t.status === filter)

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

      {loading ? (
        <div className="flex items-center gap-2 text-text-dim text-sm py-8">
          <Loader2 className="size-4 animate-spin" /> Chargement…
        </div>
      ) : filtered.length > 0 ? (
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
                  <Badge variant={variant}>{label}</Badge>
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
          <p className="text-muted-foreground text-sm">Tu n'es inscrit à aucun tournoi dans cette catégorie.</p>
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

// ── Profil lié (vue lecture) ──────────────────────────────────────────────────
function LinkedProfileView({ profil, riotData, onEdit, onTabChange }) {
  const soloQ = riotData.soloQ
  const wr    = soloQ ? winRate(soloQ.wins, soloQ.losses) : 0

  return (
    <div className="max-w-xl flex flex-col gap-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-bold text-white mb-1">Joueur LoL</h2>
          <p className="text-sm text-muted-foreground">Ton profil Riot lié à RiftArena.</p>
        </div>
        <button
          onClick={onEdit}
          className="text-xs border border-border text-text-dim hover:text-white hover:border-text-dim rounded-lg px-3 py-1.5 transition-colors"
        >
          Modifier
        </button>
      </div>

      {/* Identité */}
      <div className="bg-card border border-border rounded-xl p-5 flex items-center gap-4">
        <img
          src={`${DDR}/img/profileicon/${riotData.profileIconId}.png`}
          alt="icon"
          className="w-16 h-16 rounded-full border border-border object-cover shrink-0"
          onError={(e) => { e.target.style.display = "none" }}
        />
        <div className="flex-1 min-w-0">
          <p className="text-white font-bold text-lg truncate">{riotData.riotId}</p>
          <p className="text-text-dim text-sm">Niveau {riotData.summonerLevel}</p>
          <div className="mt-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold border border-gold/30 bg-gold/10 px-2.5 py-1 rounded-lg">
              <RoleIcon role={ROLE_DISPLAY[profil.role] ?? profil.role} className="w-3.5 h-3.5" />
              {ROLE_DISPLAY[profil.role] ?? profil.role}
            </span>
          </div>
        </div>
      </div>

      {/* SoloQ */}
      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="text-xs font-semibold text-text-dim uppercase tracking-wide mb-4">Classement SoloQ</h3>
        {soloQ ? (
          <div className="flex items-center gap-4">
            <img
              src={`https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-shared-components/global/default/images/ranked-emblem/emblem-${soloQ.tier.toLowerCase()}.png`}
              alt={soloQ.tier}
              className="w-16 h-16 object-contain shrink-0"
              onError={(e) => { e.target.style.display = "none" }}
            />
            <div className="flex-1">
              <p className="text-white font-bold text-xl">
                {soloQ.tier.charAt(0) + soloQ.tier.slice(1).toLowerCase()} {soloQ.rank}
                <span className="ml-2 text-gold text-base font-semibold">{soloQ.lp} LP</span>
              </p>
              <p className="text-text-dim text-sm mt-0.5">
                <span className="text-success">{soloQ.wins}V</span>{" "}
                <span className="text-danger">{soloQ.losses}D</span>
                <span className="ml-2 text-white font-medium">{wr}% WR</span>
              </p>
              <div className="mt-2 h-1.5 rounded-full bg-surface-2 overflow-hidden">
                <div className="h-full bg-success rounded-full" style={{ width: `${wr}%` }} />
              </div>
            </div>
          </div>
        ) : (
          <p className="text-text-dim text-sm">Non classé en SoloQ</p>
        )}
      </div>

      {/* Top champions */}
      {riotData.topChampions?.length > 0 && (
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-xs font-semibold text-text-dim uppercase tracking-wide mb-4">Champions maîtrisés</h3>
          <div className="flex flex-col gap-3">
            {riotData.topChampions.map((champ, i) => (
              <div key={champ.id} className="flex items-center gap-3">
                <span className="text-xs text-text-dim w-4 text-right shrink-0">{i + 1}</span>
                <img
                  src={`${DDR}/img/champion/${champ.imageKey ?? champ.name}.png`}
                  alt={champ.name}
                  className="w-9 h-9 rounded border border-border object-cover shrink-0"
                  onError={(e) => { e.target.style.display = "none" }}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-medium">{champ.name}</p>
                  <p className="text-text-dim text-xs">{champ.points.toLocaleString()} pts · Maîtrise {champ.level}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Parties récentes */}
      {riotData.recentGames?.length > 0 && (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-border">
            <h3 className="text-xs font-semibold text-text-dim uppercase tracking-wide">Dernières parties SoloQ</h3>
          </div>
          <div className="flex flex-col divide-y divide-border">
            {riotData.recentGames.map((game) => (
              <div
                key={game.matchId}
                className={cn(
                  "flex items-center gap-3 px-5 py-3 border-l-2",
                  game.win ? "border-success" : "border-danger"
                )}
              >
                <span className={cn("text-xs font-bold w-4 shrink-0", game.win ? "text-success" : "text-danger")}>
                  {game.win ? "V" : "D"}
                </span>
                <img
                  src={`${DDR}/img/champion/${game.champion}.png`}
                  alt={game.champion}
                  className="w-8 h-8 rounded border border-border object-cover shrink-0"
                  onError={(e) => { e.target.style.display = "none" }}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-medium truncate">{game.champion}</p>
                  <p className="text-text-dim text-xs">{game.kda} · {game.duration} min</p>
                </div>
                <span className="text-xs text-text-dim shrink-0">{game.date}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Équipe */}
      {profil?.team && (
        <div className="flex items-center justify-between bg-surface-2 border border-border rounded-xl px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-gold/20 flex items-center justify-center shrink-0">
              <Users className="size-4 text-gold" />
            </div>
            <div>
              <p className="text-white font-semibold text-sm">{profil.team.name}</p>
              <p className="text-text-dim text-xs">[{profil.team.tag}]</p>
            </div>
          </div>
          <button type="button" onClick={() => onTabChange("equipe")} className="text-xs text-gold hover:text-gold/80 transition-colors">
            Voir →
          </button>
        </div>
      )}
    </div>
  )
}

// ── Tab : Joueur LoL ──────────────────────────────────────────────────────────
const ROLES = ["Top", "Jungle", "Mid", "ADC", "Support"]

const ROLE_DISPLAY = { TOP: "Top", JUNGLE: "Jungle", MID: "Mid", ADC: "ADC", SUPPORT: "Support" }

function LolTab({ onTabChange }) {
  const { authFetch } = useAuth()

  const [profil, setProfil]                 = useState(null)
  const [linkedRiotData, setLinkedRiotData] = useState(null)
  const [loadingLinked, setLoadingLinked]   = useState(true)
  const [editing, setEditing]               = useState(false)

  const [riotId, setRiotId]           = useState("")
  const [role, setRole]               = useState(null)
  const [riotData, setRiotData]       = useState(null)
  const [searching, setSearching]     = useState(false)
  const [searchError, setSearchError] = useState(null)
  const [saving, setSaving]           = useState(false)
  const [saveError, setSaveError]     = useState(null)
  const [suggestions, setSuggestions] = useState([])
  const [showSuggestions, setShowSuggestions] = useState(false)

  const debounceRef        = useRef(null)
  const suggestDebounceRef = useRef(null)

  useEffect(() => {
    setLoadingLinked(true)
    profilPlayerService.getMe(authFetch).then(async (p) => {
      if (!p) { setLoadingLinked(false); return }
      setProfil(p)
      setRole(ROLE_DISPLAY[p.role] ?? null)
      try { setLinkedRiotData(await riotService.getPlayer(p.puuid)) } catch { /* puuid invalide */ }
      setLoadingLinked(false)
    }).catch(() => setLoadingLinked(false))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function handleRiotIdChange(e) {
    const val = e.target.value
    setRiotId(val)
    setRiotData(null)
    setSearchError(null)
    clearTimeout(debounceRef.current)
    clearTimeout(suggestDebounceRef.current)

    if (val.includes('#')) {
      // Mode recherche Riot API (format complet)
      setSuggestions([])
      setShowSuggestions(false)
      if (val.split('#')[0].trim().length < 2) return
      debounceRef.current = setTimeout(async () => {
        setSearching(true)
        try {
          setRiotData(await riotService.search(val))
        } catch (err) {
          setSearchError(err.message)
        } finally {
          setSearching(false)
        }
      }, 600)
    } else if (val.trim().length >= 2) {
      // Mode suggestions depuis notre DB
      suggestDebounceRef.current = setTimeout(async () => {
        try {
          const players = await playersService.getAll({ username: val.trim(), limit: 6 })
          setSuggestions(players ?? [])
          setShowSuggestions((players ?? []).length > 0)
        } catch {
          setSuggestions([])
        }
      }, 300)
    } else {
      setSuggestions([])
      setShowSuggestions(false)
    }
  }

  async function handleSelectSuggestion(player) {
    setShowSuggestions(false)
    setSuggestions([])
    setSearching(true)
    setSearchError(null)
    try {
      const data = await riotService.getPlayer(player.puuid)
      setRiotId(data.riotId)
      setRiotData(data)
      if (!role && player.role) setRole(ROLE_DISPLAY[player.role] ?? null)
    } catch (err) {
      setSearchError(`Impossible de charger les données Riot : ${err.message}`)
    } finally {
      setSearching(false)
    }
  }

  const wr = riotData?.soloQ ? winRate(riotData.soloQ.wins, riotData.soloQ.losses) : 0

  async function handleSubmit(e) {
    e.preventDefault()
    if (!riotData) return
    if (!role) { setSaveError("Choisis un rôle principal"); return }
    setSaving(true); setSaveError(null)
    try {
      const rank = riotData.soloQ
        ? `${riotData.soloQ.tier.charAt(0) + riotData.soloQ.tier.slice(1).toLowerCase()} ${riotData.soloQ.rank}`
        : "Unranked"
      const result = await profilPlayerService.saveMe(authFetch, {
        puuid: riotData.puuid,
        role:  ROLE_API_MAP_REVERSE[role] ?? role.toUpperCase(),
        rank,
      })
      setProfil(result)
      try { setLinkedRiotData(await riotService.getPlayer(riotData.puuid)) } catch { setLinkedRiotData(riotData) }
      setEditing(false)
      setRiotData(null)
      setRiotId("")
    } catch (err) {
      setSaveError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loadingLinked) {
    return (
      <div className="flex items-center gap-2 text-text-dim text-sm py-8">
        <Loader2 className="size-4 animate-spin" /> Chargement…
      </div>
    )
  }

  if (profil && linkedRiotData && !editing) {
    return (
      <LinkedProfileView
        profil={profil}
        riotData={linkedRiotData}
        onEdit={() => { setEditing(true); setRole(ROLE_DISPLAY[profil.role] ?? null) }}
        onTabChange={onTabChange}
      />
    )
  }

  return (
    <div className="max-w-xl flex flex-col gap-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-bold text-white mb-1">Joueur LoL</h2>
          <p className="text-sm text-muted-foreground">Lie ton compte Riot à ton profil RiftArena.</p>
        </div>
        {editing && (
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="text-xs border border-border text-text-dim hover:text-white rounded-lg px-3 py-1.5 transition-colors"
          >
            Annuler
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {/* ID Riot */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold text-text-dim uppercase tracking-wide">
            Riot ID
          </label>
          <div className="relative">
            <input
              value={riotId}
              onChange={handleRiotIdChange}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
              onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
              placeholder="Pseudo ou Pseudo#TAG"
              className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 pr-10 text-sm text-white focus:outline-none focus:ring-2 focus:ring-gold placeholder:text-text-dim transition-colors"
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              {searching && <Loader2 className="size-4 text-text-dim animate-spin" />}
              {!searching && riotData && <Check className="size-4 text-success" />}
              {!searching && searchError && <AlertCircle className="size-4 text-danger" />}
            </div>

            {/* Dropdown suggestions */}
            {showSuggestions && (
              <div className="absolute z-10 top-full mt-1 w-full bg-card border border-border rounded-lg shadow-xl overflow-hidden">
                {suggestions.map((player) => (
                  <button
                    key={player.id}
                    type="button"
                    onMouseDown={() => handleSelectSuggestion(player)}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-surface-2 transition-colors text-left"
                  >
                    <div className="w-8 h-8 rounded-full bg-gold/20 flex items-center justify-center shrink-0">
                      <User className="size-4 text-gold" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-white text-sm font-medium truncate">@{player.user?.username}</p>
                      <p className="text-text-dim text-xs truncate">
                        {player.rank ?? "Non classé"} · {ROLE_DISPLAY[player.role] ?? player.role}
                      </p>
                    </div>
                    <Search className="size-3.5 text-text-dim ml-auto shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>
          {searchError && <p className="text-danger text-xs">{searchError}</p>}
          <p className="text-text-dim text-xs">
            Tape ton pseudo pour voir les suggestions, ou <span className="font-mono">Pseudo#TAG</span> pour chercher directement
          </p>
        </div>

        {/* Preview compte Riot trouvé */}
        {riotData && (
          <div className="bg-surface-2 border border-success/30 rounded-xl p-4 flex items-center gap-4">
            <img
              src={`${DDR}/img/profileicon/${riotData.profileIconId}.png`}
              alt="icône"
              className="w-14 h-14 rounded-full border border-border object-cover shrink-0"
              onError={(e) => { e.target.style.display = "none" }}
            />
            <div className="flex-1 min-w-0">
              <p className="text-white font-bold truncate">{riotData.riotId}</p>
              <p className="text-text-dim text-xs">Niveau {riotData.summonerLevel}</p>
              {riotData.soloQ ? (
                <div className="flex items-center gap-2 mt-1">
                  <img
                    src={`https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-shared-components/global/default/images/ranked-emblem/emblem-${riotData.soloQ.tier.toLowerCase()}.png`}
                    alt={riotData.soloQ.tier}
                    className="w-8 h-8 object-contain"
                    onError={(e) => { e.target.style.display = "none" }}
                  />
                  <div>
                    <p className="text-white text-sm font-semibold">
                      {riotData.soloQ.tier.charAt(0) + riotData.soloQ.tier.slice(1).toLowerCase()} {riotData.soloQ.rank}
                      <span className="ml-1.5 text-gold text-xs">{riotData.soloQ.lp} LP</span>
                    </p>
                    <p className="text-text-dim text-xs">
                      <span className="text-success">{riotData.soloQ.wins}V</span>
                      {" "}<span className="text-danger">{riotData.soloQ.losses}D</span>
                      <span className="ml-1.5">{wr}% WR</span>
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-text-dim text-xs mt-1">Non classé SoloQ</p>
              )}
            </div>
          </div>
        )}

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
                onClick={() => setRole(r)}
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

        {/* Équipe — lecture seule */}
        {profil?.team && (
          <div className="flex flex-col gap-2">
            <p className="text-xs font-semibold text-text-dim uppercase tracking-wide">Équipe</p>
            <div className="flex items-center justify-between bg-surface-2 border border-border rounded-lg px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gold/20 flex items-center justify-center shrink-0">
                  <Users className="size-4 text-gold" />
                </div>
                <div>
                  <p className="text-white font-semibold text-sm">{profil.team.name}</p>
                  <p className="text-text-dim text-xs">[{profil.team.tag}]</p>
                </div>
              </div>
              <button type="button" onClick={() => onTabChange("equipe")} className="text-xs text-gold hover:text-gold/80 transition-colors">
                Voir →
              </button>
            </div>
          </div>
        )}

        {/* Actions */}
        {saveError && <p className="text-danger text-sm">{saveError}</p>}
        <div className="flex items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={saving || !riotData || !role}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gold text-background text-sm font-semibold hover:bg-gold-hover transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {saving && <RefreshCw className="size-3.5 animate-spin" aria-hidden="true" />}
            {saving ? "Sauvegarde…" : "Lier ce compte"}
          </button>
        </div>
      </form>
    </div>
  )
}

// ── Admin : Dashboard ─────────────────────────────────────────────────────────
function AdminDashboardTab() {
  const { authFetch } = useAuth()
  const [stats, setStats]   = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    adminService.getStats(authFetch)
      .then(setStats)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const formatDate = (iso) => iso ? new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }) : "—"

  if (loading) return <div className="flex items-center gap-2 text-text-dim text-sm py-8"><Loader2 className="size-4 animate-spin" /> Chargement…</div>
  if (!stats) return <p className="text-danger text-sm">Erreur de chargement</p>

  const statCards = [
    { label: "Utilisateurs",  value: stats.users.total,       color: "text-hextech" },
    { label: "Équipes",       value: stats.teams.total,       color: "text-gold"    },
    { label: "Joueurs LoL",   value: stats.players.total,     color: "text-success" },
    { label: "Tournois",      value: stats.tournaments.total, color: "text-warning" },
  ]

  const tournamentStats = [
    { label: "À venir",   value: stats.tournaments.UPCOMING,  color: "text-hextech" },
    { label: "En cours",  value: stats.tournaments.ONGOING,   color: "text-teal"    },
    { label: "Terminés",  value: stats.tournaments.FINISHED,  color: "text-text-dim"},
    { label: "Annulés",   value: stats.tournaments.CANCELLED, color: "text-danger"  },
  ]

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold text-white mb-1">Dashboard</h2>
        <p className="text-sm text-muted-foreground">Vue d'ensemble de la plateforme</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(({ label, value, color }) => (
          <div key={label} className="bg-card border border-border rounded-xl p-5 flex flex-col gap-1">
            <p className="text-text-dim text-xs uppercase tracking-wide">{label}</p>
            <p className={`text-3xl font-bold ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      {/* Tournois par statut */}
      <div className="bg-card border border-border rounded-xl p-5">
        <p className="text-xs font-semibold text-text-dim uppercase tracking-wide mb-4">Tournois par statut</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {tournamentStats.map(({ label, value, color }) => (
            <div key={label} className="flex flex-col items-center gap-1 bg-surface-2 rounded-lg p-3">
              <p className={`text-2xl font-bold ${color}`}>{value}</p>
              <p className="text-xs text-text-dim">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Derniers inscrits */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-border">
          <p className="text-xs font-semibold text-text-dim uppercase tracking-wide">Derniers inscrits</p>
        </div>
        <div className="divide-y divide-border">
          {stats.recentUsers.map((u) => (
            <div key={u.id} className="flex items-center justify-between px-5 py-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-surface-2 flex items-center justify-center shrink-0">
                  <span className="text-xs font-bold text-gold">{u.username[0].toUpperCase()}</span>
                </div>
                <div>
                  <p className="text-white text-sm font-medium">{u.username}</p>
                  <p className="text-text-dim text-xs">{u.mail}</p>
                </div>
              </div>
              <div className="text-right">
                {u.role === "ADMIN" && <span className="text-[10px] text-gold font-bold uppercase bg-gold/10 px-2 py-0.5 rounded">Admin</span>}
                <p className="text-text-dim text-xs mt-0.5">{formatDate(u.created_at)}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Derniers tournois */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-border">
          <p className="text-xs font-semibold text-text-dim uppercase tracking-wide">Derniers tournois créés</p>
        </div>
        <div className="divide-y divide-border">
          {stats.recentTournaments.map((t) => {
            const cfg = TOURNAMENT_STATUS_CONFIG[{ UPCOMING: "OPEN", ONGOING: "ONGOING", FINISHED: "COMPLETED", CANCELLED: "DRAFT" }[t.status]] ?? TOURNAMENT_STATUS_CONFIG.DRAFT
            return (
              <div key={t.id} className="flex items-center justify-between px-5 py-3">
                <div>
                  <p className="text-white text-sm font-medium">Tournoi #{t.id}</p>
                  <p className="text-text-dim text-xs">par @{t.user?.username} · {t._count.tournamentregistration}/{t.max_teams} équipes</p>
                </div>
                <span className={`text-xs font-medium px-2 py-0.5 rounded border ${
                  cfg.variant === "teal" ? "text-teal border-teal/30 bg-teal/10" :
                  cfg.variant === "hextech" ? "text-hextech border-hextech/30 bg-hextech/10" :
                  "text-text-dim border-border bg-surface-2"
                }`}>{cfg.label}</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ── Admin : Utilisateurs ──────────────────────────────────────────────────────
const PAGE_SIZE_ADMIN = 15

function AdminUsersTab() {
  const { authFetch, user: me } = useAuth()
  const [users, setUsers]       = useState([])
  const [loading, setLoading]   = useState(true)
  const [search, setSearch]     = useState("")
  const [roleFilter, setRole]   = useState("")
  const [page, setPage]         = useState(1)
  const [total, setTotal]       = useState(0)
  const [confirm, setConfirm]   = useState(null) // { type: 'delete'|'role', user }
  const [actionErr, setActionErr] = useState(null)
  const debounceRef             = useRef(null)

  function load(s, r, p) {
    setLoading(true)
    adminService.getUsers({ page: p, limit: PAGE_SIZE_ADMIN, username: s, role: r })
      .then((data) => {
        const list = data?.users ?? (Array.isArray(data) ? data : [])
        setUsers(list)
        setTotal(data?.total ?? list.length)
      })
      .catch(() => { setUsers([]); setTotal(0) })
      .finally(() => setLoading(false))
  }

  useEffect(() => { load(search, roleFilter, page) }, [page, roleFilter]) // eslint-disable-line react-hooks/exhaustive-deps

  function handleSearch(e) {
    const val = e.target.value
    setSearch(val)
    setPage(1)
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => load(val, roleFilter, 1), 300)
  }

  async function handleDelete(u) {
    setActionErr(null)
    try {
      await adminService.deleteUser(authFetch, u.id)
      setUsers((prev) => prev.filter((x) => x.id !== u.id))
      setTotal((t) => t - 1)
    } catch (err) { setActionErr(err.message) }
    finally { setConfirm(null) }
  }

  async function handleToggleRole(u) {
    setActionErr(null)
    const newRole = u.role === "ADMIN" ? "PLAYER" : "ADMIN"
    try {
      const updated = await adminService.updateUserRole(authFetch, u.id, newRole)
      setUsers((prev) => prev.map((x) => x.id === u.id ? { ...x, role: updated.role } : x))
    } catch (err) { setActionErr(err.message) }
    finally { setConfirm(null) }
  }

  const formatDate = (iso) => iso ? new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }) : "—"

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-xl font-bold text-white mb-1">Utilisateurs</h2>
        <p className="text-sm text-muted-foreground">{total} utilisateur{total > 1 ? "s" : ""} au total</p>
      </div>

      {/* Filtres */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-text-dim pointer-events-none" />
          <input
            value={search}
            onChange={handleSearch}
            placeholder="Rechercher par pseudo…"
            className="w-full pl-9 pr-4 py-2 bg-surface-2 border border-border rounded-lg text-sm text-white focus:outline-none focus:ring-2 focus:ring-gold placeholder:text-text-dim"
          />
        </div>
        {["", "PLAYER", "ADMIN"].map((r) => (
          <button key={r} onClick={() => { setRole(r); setPage(1) }}
            className={["px-3 py-2 rounded-lg text-xs font-medium border transition-colors",
              roleFilter === r ? "bg-gold text-background border-gold" : "text-text-dim border-border hover:text-white hover:border-text-dim"
            ].join(" ")}>
            {r === "" ? "Tous" : r === "PLAYER" ? "Joueurs" : "Admins"}
          </button>
        ))}
      </div>

      {actionErr && <p className="text-danger text-sm">{actionErr}</p>}

      {/* Confirmation dialog */}
      {confirm && (
        <div className="bg-card border border-danger/30 rounded-xl p-4 flex items-center justify-between gap-4">
          <p className="text-sm text-white">
            {confirm.type === "delete"
              ? <>Supprimer <span className="font-bold text-danger">@{confirm.user.username}</span> ? Cette action est irréversible.</>
              : <>Passer <span className="font-bold">@{confirm.user.username}</span> en <span className="font-bold">{confirm.user.role === "ADMIN" ? "PLAYER" : "ADMIN"}</span> ?</>
            }
          </p>
          <div className="flex gap-2 shrink-0">
            <button onClick={() => setConfirm(null)}
              className="px-3 py-1.5 text-xs rounded-lg border border-border text-text-dim hover:text-white transition-colors">
              Annuler
            </button>
            <button
              onClick={() => confirm.type === "delete" ? handleDelete(confirm.user) : handleToggleRole(confirm.user)}
              className={`px-3 py-1.5 text-xs rounded-lg font-medium transition-colors ${
                confirm.type === "delete" ? "bg-danger text-white hover:bg-danger/80" : "bg-gold text-background hover:bg-gold/80"
              }`}>
              Confirmer
            </button>
          </div>
        </div>
      )}

      {/* Liste */}
      {loading ? (
        <div className="flex items-center gap-2 text-text-dim text-sm py-8"><Loader2 className="size-4 animate-spin" /> Chargement…</div>
      ) : (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="divide-y divide-border">
            {users.map((u) => (
              <div key={u.id} className="flex items-center justify-between px-5 py-3 hover:bg-surface-2 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-gold/20 flex items-center justify-center shrink-0">
                    <span className="text-sm font-bold text-gold">{(u.username ?? "?")[0].toUpperCase()}</span>
                  </div>
                  <div>
                    <p className="text-white text-sm font-medium">{u.username}</p>
                    <p className="text-text-dim text-xs">{u.mail}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <p className="text-text-dim text-xs hidden sm:block mr-1">{formatDate(u.created_at)}</p>
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                    u.role === "ADMIN" ? "bg-gold/10 text-gold" : "bg-surface-2 text-text-dim"
                  }`}>{u.role}</span>
                  {u.id !== me?.id && (
                    <>
                      <button
                        onClick={() => setConfirm({ type: "role", user: u })}
                        title={u.role === "ADMIN" ? "Rétrograder en joueur" : "Promouvoir admin"}
                        className="p-1.5 rounded-lg text-text-dim hover:text-gold hover:bg-gold/10 transition-colors">
                        {u.role === "ADMIN" ? <ShieldOff className="size-4" /> : <ShieldCheck className="size-4" />}
                      </button>
                      <button
                        onClick={() => setConfirm({ type: "delete", user: u })}
                        title="Supprimer"
                        className="p-1.5 rounded-lg text-text-dim hover:text-danger hover:bg-danger/10 transition-colors">
                        <Trash2 className="size-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
            {users.length === 0 && (
              <p className="text-text-dim text-sm text-center py-10">Aucun utilisateur trouvé</p>
            )}
          </div>
        </div>
      )}

      {/* Pagination */}
      {!loading && total > PAGE_SIZE_ADMIN && (
        <div className="flex items-center justify-center gap-4">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
            className="flex items-center gap-1 px-4 py-2 text-sm rounded-lg border border-border text-text-dim hover:text-white disabled:opacity-40 transition-colors">
            <ChevronLeft className="size-4" /> Précédent
          </button>
          <span className="text-sm text-text-dim">
            {page} / {Math.ceil(total / PAGE_SIZE_ADMIN)}
          </span>
          <button onClick={() => setPage((p) => p + 1)} disabled={page >= Math.ceil(total / PAGE_SIZE_ADMIN)}
            className="flex items-center gap-1 px-4 py-2 text-sm rounded-lg border border-border text-text-dim hover:text-white disabled:opacity-40 transition-colors">
            Suivant <ChevronRight className="size-4" />
          </button>
        </div>
      )}
    </div>
  )
}

// ── Admin : Équipes ───────────────────────────────────────────────────────────
function AdminEquipesTab() {
  const { authFetch } = useAuth()
  const [teams, setTeams]       = useState([])
  const [loading, setLoading]   = useState(true)
  const [search, setSearch]     = useState("")
  const [page, setPage]         = useState(1)
  const [confirm, setConfirm]   = useState(null)
  const [actionErr, setActionErr] = useState(null)
  const debounceRef             = useRef(null)

  function load(name, p) {
    setLoading(true)
    adminService.getTeams({ page: p, limit: PAGE_SIZE_ADMIN, name })
      .then((data) => setTeams(Array.isArray(data) ? data : []))
      .catch(() => setTeams([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load(search, page) }, [page]) // eslint-disable-line react-hooks/exhaustive-deps

  function handleSearch(e) {
    const val = e.target.value
    setSearch(val)
    setPage(1)
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => load(val, 1), 300)
  }

  async function handleDelete(t) {
    setActionErr(null)
    try {
      await adminService.deleteTeam(authFetch, t.id)
      setTeams((prev) => prev.filter((x) => x.id !== t.id))
    } catch (err) { setActionErr(err.message) }
    finally { setConfirm(null) }
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-xl font-bold text-white mb-1">Équipes</h2>
        <p className="text-sm text-muted-foreground">{teams.length} équipe{teams.length > 1 ? "s" : ""} affichées</p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-text-dim pointer-events-none" />
        <input value={search} onChange={handleSearch} placeholder="Rechercher une équipe…"
          className="w-full max-w-sm pl-9 pr-4 py-2 bg-surface-2 border border-border rounded-lg text-sm text-white focus:outline-none focus:ring-2 focus:ring-gold placeholder:text-text-dim" />
      </div>

      {actionErr && <p className="text-danger text-sm">{actionErr}</p>}

      {confirm && (
        <div className="bg-card border border-danger/30 rounded-xl p-4 flex items-center justify-between gap-4">
          <p className="text-sm text-white">
            Supprimer l'équipe <span className="font-bold text-danger">{confirm.name}</span> et tous ses membres ? Irréversible.
          </p>
          <div className="flex gap-2 shrink-0">
            <button onClick={() => setConfirm(null)}
              className="px-3 py-1.5 text-xs rounded-lg border border-border text-text-dim hover:text-white transition-colors">
              Annuler
            </button>
            <button onClick={() => handleDelete(confirm)}
              className="px-3 py-1.5 text-xs rounded-lg bg-danger text-white font-medium hover:bg-danger/80 transition-colors">
              Supprimer
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-text-dim text-sm py-8"><Loader2 className="size-4 animate-spin" /> Chargement…</div>
      ) : (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="divide-y divide-border">
            {teams.map((t) => (
              <div key={t.id} className="flex items-center justify-between px-5 py-3 hover:bg-surface-2 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-gold/20 flex items-center justify-center shrink-0">
                    <Users className="size-4 text-gold" />
                  </div>
                  <div>
                    <p className="text-white text-sm font-medium">{t.name} <span className="text-text-dim font-normal">[{t.tag}]</span></p>
                    <p className="text-text-dim text-xs">@{t.owner?.username}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-text-dim">{t.memberCount ?? t._count?.profilPlayerLeagueOfLegend ?? 0}/5</span>
                  <span className="text-xs text-text-dim bg-surface-2 border border-border px-2 py-0.5 rounded">{t.game}</span>
                  <button onClick={() => setConfirm(t)} title="Supprimer l'équipe"
                    className="p-1.5 rounded-lg text-text-dim hover:text-danger hover:bg-danger/10 transition-colors">
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            ))}
            {teams.length === 0 && <p className="text-text-dim text-sm text-center py-10">Aucune équipe trouvée</p>}
          </div>
        </div>
      )}

      {!loading && teams.length === PAGE_SIZE_ADMIN && (
        <div className="flex items-center justify-center gap-4">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
            className="flex items-center gap-1 px-4 py-2 text-sm rounded-lg border border-border text-text-dim hover:text-white disabled:opacity-40 transition-colors">
            <ChevronLeft className="size-4" /> Précédent
          </button>
          <span className="text-sm text-text-dim">Page {page}</span>
          <button onClick={() => setPage((p) => p + 1)}
            className="flex items-center gap-1 px-4 py-2 text-sm rounded-lg border border-border text-text-dim hover:text-white transition-colors">
            Suivant <ChevronRight className="size-4" />
          </button>
        </div>
      )}
    </div>
  )
}

// ── Admin : Tournois ──────────────────────────────────────────────────────────
const ADMIN_TOURNAMENT_FILTERS = [
  { key: "",           label: "Tous"      },
  { key: "UPCOMING",   label: "À venir"   },
  { key: "ONGOING",    label: "En cours"  },
  { key: "FINISHED",   label: "Terminés"  },
  { key: "CANCELLED",  label: "Annulés"   },
]

function AdminTournoisTab() {
  const { authFetch } = useAuth()
  const [tournaments, setTournaments] = useState([])
  const [loading, setLoading]         = useState(true)
  const [statusFilter, setStatus]     = useState("")
  const [selected, setSelected]       = useState(null)
  const [confirm, setConfirm]         = useState(null) // { type: 'delete'|'cancel', tournament }
  const [actionErr, setActionErr]     = useState(null)

  function reload() {
    setLoading(true)
    adminService.getTournaments({ status: statusFilter })
      .then((data) => setTournaments(Array.isArray(data) ? data.map((t) => adaptTournament(t)) : []))
      .catch(() => setTournaments([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => { reload() }, [statusFilter]) // eslint-disable-line react-hooks/exhaustive-deps

  async function handleDelete(t) {
    setActionErr(null)
    try {
      await adminService.deleteTournament(authFetch, t.id)
      setTournaments((prev) => prev.filter((x) => x.id !== t.id))
    } catch (err) { setActionErr(err.message) }
    finally { setConfirm(null) }
  }

  async function handleCancel(t) {
    setActionErr(null)
    try {
      await adminService.cancelTournament(authFetch, t.id)
      setTournaments((prev) => prev.map((x) =>
        x.id === t.id ? { ...x, status: "CANCELLED", rawStatus: "CANCELLED" } : x
      ))
    } catch (err) { setActionErr(err.message) }
    finally { setConfirm(null) }
  }

  const formatDate = (iso) => iso ? new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }) : "—"

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-xl font-bold text-white mb-1">Tournois</h2>
        <p className="text-sm text-muted-foreground">{tournaments.length} tournoi{tournaments.length > 1 ? "s" : ""}</p>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {ADMIN_TOURNAMENT_FILTERS.map((f) => (
          <button key={f.key} onClick={() => setStatus(f.key)}
            className={["px-4 py-1.5 rounded-full text-sm font-medium border transition-colors",
              statusFilter === f.key ? "bg-gold text-background border-gold" : "text-text-dim border-border hover:text-white hover:border-text-dim"
            ].join(" ")}>
            {f.label}
          </button>
        ))}
      </div>

      {actionErr && <p className="text-danger text-sm">{actionErr}</p>}

      {confirm && (
        <div className="bg-card border border-danger/30 rounded-xl p-4 flex items-center justify-between gap-4">
          <p className="text-sm text-white">
            {confirm.type === "delete"
              ? <>Supprimer <span className="font-bold text-danger">Tournoi #{confirm.tournament.id}</span> définitivement ?</>
              : <>Annuler <span className="font-bold">Tournoi #{confirm.tournament.id}</span> ? Le tournoi restera visible.</>
            }
          </p>
          <div className="flex gap-2 shrink-0">
            <button onClick={() => setConfirm(null)}
              className="px-3 py-1.5 text-xs rounded-lg border border-border text-text-dim hover:text-white transition-colors">
              Annuler
            </button>
            <button
              onClick={() => confirm.type === "delete" ? handleDelete(confirm.tournament) : handleCancel(confirm.tournament)}
              className={`px-3 py-1.5 text-xs rounded-lg font-medium transition-colors ${
                confirm.type === "delete" ? "bg-danger text-white hover:bg-danger/80" : "bg-warning text-background hover:bg-warning/80"
              }`}>
              Confirmer
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-text-dim text-sm py-8"><Loader2 className="size-4 animate-spin" /> Chargement…</div>
      ) : (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="divide-y divide-border">
            {tournaments.map((t) => {
              const cfg = TOURNAMENT_STATUS_CONFIG[t.status] ?? TOURNAMENT_STATUS_CONFIG.DRAFT
              const canCancel = t.status !== "COMPLETED" && t.status !== "CANCELLED"
              return (
                <div key={t.id} className="flex items-center justify-between px-5 py-3 hover:bg-surface-2 transition-colors">
                  <button className="flex-1 text-left" onClick={() => setSelected(t)}>
                    <p className="text-white text-sm font-medium">{t.nom}</p>
                    <p className="text-text-dim text-xs">@{t.user?.username} · {t.teams}/{t.max_teams} équipes · {formatDate(t.start_time)}</p>
                  </button>
                  <div className="flex items-center gap-2 shrink-0 ml-3">
                    <span className="text-xs text-text-dim hidden sm:block">{t.format_serie}</span>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded border ${
                      cfg.variant === "teal"    ? "text-teal border-teal/30 bg-teal/10" :
                      cfg.variant === "hextech" ? "text-hextech border-hextech/30 bg-hextech/10" :
                      cfg.variant === "warning" ? "text-warning border-warning/30 bg-warning/10" :
                      cfg.variant === "danger"  ? "text-danger border-danger/30 bg-danger/10" :
                      "text-text-dim border-border bg-surface-2"
                    }`}>{cfg.label}</span>
                    {canCancel && (
                      <button onClick={() => setConfirm({ type: "cancel", tournament: t })} title="Annuler le tournoi"
                        className="p-1.5 rounded-lg text-text-dim hover:text-warning hover:bg-warning/10 transition-colors">
                        <Ban className="size-4" />
                      </button>
                    )}
                    <button onClick={() => setConfirm({ type: "delete", tournament: t })} title="Supprimer"
                      className="p-1.5 rounded-lg text-text-dim hover:text-danger hover:bg-danger/10 transition-colors">
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
              )
            })}
            {tournaments.length === 0 && <p className="text-text-dim text-sm text-center py-10">Aucun tournoi trouvé</p>}
          </div>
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
          {activeTab === "admin-dashboard" && <AdminDashboardTab />}
          {activeTab === "admin-users"     && <AdminUsersTab />}
          {activeTab === "admin-equipes"   && <AdminEquipesTab />}
          {activeTab === "admin-tournois"  && <AdminTournoisTab />}
        </main>
      </div>
    </div>
  )
}
