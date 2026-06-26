import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { Dialog } from "@base-ui/react/dialog"
import { X, Users, Calendar, Trophy, Sword, GitBranch, Euro, ArrowLeft, CheckCircle, Clock, XCircle, Shield, Rocket, Loader2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import TournamentBracket from "@/components/TournamentBracket"
import MatchDetail from "@/components/MatchDetail"
import { useAuth } from "@/contexts/AuthContext"
import { tournamentsService } from "@/services/tournaments.service"
import { matchesService } from "@/services/matches.service"
import { rostersService } from "@/services/rosters.service"
import { profilPlayerService } from "@/services/profilPlayer.service"

export const STATUS_CONFIG = {
  OPEN:      { label: "Inscriptions ouvertes", variant: "hextech" },
  ONGOING:   { label: "En cours",              variant: "teal"    },
  COMPLETED: { label: "Terminé",               variant: "neutral" },
  DRAFT:     { label: "À venir",               variant: "warning" },
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit",
  })
}

function DetailRow({ icon: Icon, label, value, valueClassName }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-border last:border-0">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Icon className="size-4 text-text-dim" />
        {label}
      </div>
      <span className={["text-sm font-medium", valueClassName ?? "text-white"].join(" ")}>
        {value}
      </span>
    </div>
  )
}

// ── Convertit le bracket backend (rosterId) en format frontend ────────────────
function adaptBackendBracket(backendBracket) {
  const rosterMap = {}
  for (const { rosterId, team } of backendBracket.teams ?? []) {
    rosterMap[rosterId] = { name: team.name, tag: team.tag ?? "???", rosterId, id: team.id }
  }

  const rounds = (backendBracket.rounds ?? []).map(({ round, matches }) => ({
    round,
    matches: matches.map(({ matchId, roster1, roster2, winner }) => {
      const completed = winner != null
      const winnerKey = completed ? (winner === roster1 ? "team1" : "team2") : null
      return {
        id:        matchId,
        team1:     { ...(rosterMap[roster1] ?? { name: "À déterminer", tag: "???", rosterId: roster1 }), score: completed && winnerKey === "team1" ? 1 : completed ? 0 : null },
        team2:     { ...(rosterMap[roster2] ?? { name: "À déterminer", tag: "???", rosterId: roster2 }), score: completed && winnerKey === "team2" ? 1 : completed ? 0 : null },
        started:   completed,
        completed,
        winner:    winnerKey,
      }
    }),
  }))

  // Compléter avec des rounds placeholder pour les tours pas encore dans Redis
  const numTeams = (backendBracket.teams ?? []).length
  if (numTeams >= 2) {
    const totalRounds = Math.ceil(Math.log2(numTeams))
    while (rounds.length < totalRounds) {
      const prev      = rounds[rounds.length - 1]
      const nextCount = Math.floor(prev.matches.length / 2)
      const nextRound = prev.round + 1
      rounds.push({
        round: nextRound,
        matches: Array.from({ length: nextCount }, (_, i) => ({
          id:        `tbd_${nextRound}_${i}`,
          team1:     { name: "À déterminer", tag: "???" },
          team2:     { name: "À déterminer", tag: "???" },
          started:   false,
          completed: false,
          winner:    null,
          pending:   true,
        })),
      })
    }
  }

  return { ...backendBracket, rounds }
}

// ── Fait avancer le vainqueur dans le tour suivant ────────────────────────────
function advanceWinner(bracket, matchId, winnerTeam, score1, score2) {
  let foundRoundIdx = -1
  let foundMatchIdx = -1
  bracket.rounds.forEach((round, rIdx) => {
    round.matches.forEach((match, mIdx) => {
      if (match.id === matchId) { foundRoundIdx = rIdx; foundMatchIdx = mIdx }
    })
  })
  if (foundRoundIdx === -1) return bracket

  const newRounds = bracket.rounds.map((round, rIdx) => {
    if (rIdx === foundRoundIdx) {
      return {
        ...round,
        matches: round.matches.map((m) => {
          if (m.id !== matchId) return m
          const winnerKey = winnerTeam.name === m.team1.name ? "team1" : "team2"
          return { ...m, completed: true, started: true, winner: winnerKey,
            team1: { ...m.team1, score: score1 },
            team2: { ...m.team2, score: score2 },
          }
        }),
      }
    }
    if (rIdx === foundRoundIdx + 1) {
      const nextMatchIdx = Math.floor(foundMatchIdx / 2)
      const isFirstSlot  = foundMatchIdx % 2 === 0
      return {
        ...round,
        matches: round.matches.map((m, mIdx) => {
          if (mIdx !== nextMatchIdx) return m
          const updated = {
            ...m,
            [isFirstSlot ? "team1" : "team2"]: {
              name:     winnerTeam.name,
              tag:      winnerTeam.tag ?? "???",
              rosterId: winnerTeam.rosterId,
              id:       winnerTeam.id,
              score:    0,
            },
          }
          const t1Real = updated.team1.name !== "À déterminer"
          const t2Real = updated.team2.name !== "À déterminer"
          return { ...updated, pending: !(t1Real && t2Real) }
        }),
      }
    }
    return round
  })

  return { ...bracket, rounds: newRounds }
}

// ── Formulaire de saisie de score ─────────────────────────────────────────────
function ScoreEntryForm({ match, onSubmit, onCancel }) {
  const [score1, setScore1] = useState("")
  const [score2, setScore2] = useState("")

  const s1 = parseInt(score1)
  const s2 = parseInt(score2)
  const bothFilled = score1 !== "" && score2 !== ""
  const isDraw     = bothFilled && s1 === s2
  const canSubmit  = bothFilled && !isDraw && !isNaN(s1) && !isNaN(s2)

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="text-sm font-semibold text-white mb-0.5">Saisir le score final</p>
        <p className="text-xs text-text-dim">Le vainqueur sera automatiquement qualifié pour le tour suivant.</p>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex flex-col items-center gap-2 flex-1">
          <span className="text-sm font-semibold text-blue-400 truncate w-full text-center">{match.team1.name}</span>
          <input
            type="number" min="0" value={score1}
            onChange={(e) => setScore1(e.target.value)}
            className="w-20 text-center text-3xl font-black bg-surface-2 border border-border rounded-xl py-3 text-white focus:border-gold outline-none transition-colors"
            placeholder="0"
          />
        </div>

        <span className="text-2xl font-bold text-text-dim mt-6">–</span>

        <div className="flex flex-col items-center gap-2 flex-1">
          <span className="text-sm font-semibold text-red-400 truncate w-full text-center">{match.team2.name}</span>
          <input
            type="number" min="0" value={score2}
            onChange={(e) => setScore2(e.target.value)}
            className="w-20 text-center text-3xl font-black bg-surface-2 border border-border rounded-xl py-3 text-white focus:border-gold outline-none transition-colors"
            placeholder="0"
          />
        </div>
      </div>

      {isDraw && (
        <p className="text-xs text-danger text-center -mt-2">
          Le score doit désigner un vainqueur (pas d'égalité possible)
        </p>
      )}

      <div className="flex items-center justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={onCancel}>Annuler</Button>
        <Button size="sm" disabled={!canSubmit} onClick={() => onSubmit(match.id, s1, s2)}>
          Valider le score
        </Button>
      </div>
    </div>
  )
}

// ── Section inscription (joueurs) ─────────────────────────────────────────────
function RegistrationSection({ tournament, registration, isOwner, team, rosters, loading, error, onRegister, onCancel }) {
  const [selectedRosterId, setSelectedRosterId] = useState(null)
  const [confirming, setConfirming]             = useState(false)
  const [cancelling, setCancelling]             = useState(false)

  const isFull    = tournament.teams >= tournament.max_teams
  const remaining = tournament.max_teams - tournament.teams
  const fillPct   = Math.min((tournament.teams / tournament.max_teams) * 100, 100)
  const barColor  = isFull ? "bg-danger" : fillPct >= 75 ? "bg-warning" : "bg-success"

  const eligibleRosters = (rosters ?? []).filter(
    (r) => (r.leagueoflegendroster?.compositionleagueoflegendroster?.length ?? 0) === 5
  )

  if (loading) {
    return (
      <div className="mt-5 pt-5 border-t border-border flex items-center gap-2 text-text-dim text-sm">
        <Loader2 className="size-4 animate-spin" /> Chargement…
      </div>
    )
  }

  if (registration) {
    return (
      <div className="mt-5 pt-5 border-t border-border flex flex-col gap-3">
        <p className="text-sm font-semibold text-white">Ton équipe est inscrite</p>
        <div className="flex items-center gap-2 px-4 py-3 rounded-lg border border-success/30 bg-success/10">
          <CheckCircle className="size-4 text-success shrink-0" />
          <span className="text-sm text-success">Inscription confirmée — votre équipe participe !</span>
        </div>
        {error && <p className="text-danger text-sm">{error}</p>}
        {!cancelling ? (
          <Button variant="ghost" size="sm" className="self-start text-danger hover:text-danger"
                  onClick={() => setCancelling(true)}>
            Annuler l'inscription
          </Button>
        ) : (
          <div className="flex items-center gap-2 p-3 rounded-lg border border-danger/30 bg-danger/5">
            <p className="text-sm text-white flex-1">Confirmer l'annulation ?</p>
            <Button size="sm" className="text-danger" variant="ghost"
                    onClick={() => { onCancel(); setCancelling(false) }}>
              Confirmer
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setCancelling(false)}>Non</Button>
          </div>
        )}
      </div>
    )
  }

  if (isFull) {
    return (
      <div className="mt-5 pt-5 border-t border-border">
        <div className="flex items-center gap-2 px-4 py-3 rounded-lg border border-border bg-surface-2 text-sm text-text-dim">
          <XCircle className="size-4 shrink-0" />
          Inscriptions fermées — le tournoi est complet (RG-024)
        </div>
      </div>
    )
  }

  return (
    <div className="mt-5 pt-5 border-t border-border flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-text-dim">{tournament.teams} / {tournament.max_teams} équipes inscrites</span>
          <span className={fillPct >= 75 ? "text-warning font-medium" : "text-success font-medium"}>
            {remaining} place{remaining > 1 ? "s" : ""} restante{remaining > 1 ? "s" : ""}
          </span>
        </div>
        <div className="h-1.5 bg-surface-2 rounded-full overflow-hidden">
          <div className={["h-full rounded-full transition-all", barColor].join(" ")} style={{ width: `${fillPct}%` }} />
        </div>
      </div>

      {error && <p className="text-danger text-sm">{error}</p>}

      {!isOwner && (
        <div className="flex items-start gap-2 px-4 py-3 rounded-lg border border-border bg-surface-2 text-sm text-text-dim">
          <Shield className="size-4 shrink-0 mt-0.5" />
          {team
            ? "Seul le capitaine de l'équipe peut inscrire l'équipe (RG-021)"
            : "Tu dois rejoindre ou créer une équipe pour t'inscrire"}
        </div>
      )}

      {isOwner && eligibleRosters.length === 0 && (
        <div className="flex items-start gap-2 px-4 py-3 rounded-lg border border-warning/30 bg-warning/10 text-sm text-warning">
          <Users className="size-4 shrink-0 mt-0.5" />
          Aucun roster avec exactement 5 joueurs — configure un roster depuis la page de ton équipe (RG-022)
        </div>
      )}

      {isOwner && eligibleRosters.length > 0 && !confirming && (
        <div className="flex flex-col gap-3">
          {eligibleRosters.length > 1 && (
            <div>
              <p className="text-xs text-text-dim mb-1.5">Choisir un roster</p>
              <select
                value={selectedRosterId ?? ""}
                onChange={(e) => setSelectedRosterId(Number(e.target.value))}
                className="w-full bg-surface-2 border border-border rounded-lg px-3 py-2 text-sm text-white focus:border-gold outline-none"
              >
                <option value="" disabled>Sélectionner un roster…</option>
                {eligibleRosters.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.leagueoflegendroster?.name ?? `Roster #${r.id}`}
                  </option>
                ))}
              </select>
            </div>
          )}
          <Button
            onClick={() => setConfirming(true)}
            disabled={eligibleRosters.length > 1 && !selectedRosterId}
            className="self-start"
          >
            Inscrire {team?.name} [{team?.tag}]
          </Button>
        </div>
      )}

      {isOwner && confirming && (
        <div className="flex flex-col gap-3 p-4 rounded-lg border border-gold/30 bg-gold/5">
          <p className="text-sm text-white font-medium">
            Confirmer l'inscription de <span className="text-gold">{team?.name} [{team?.tag}]</span> ?
          </p>
          <p className="text-xs text-text-dim">
            L'inscription sera immédiatement active.
          </p>
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={() => {
              const rosterId = eligibleRosters.length === 1
                ? eligibleRosters[0].id
                : selectedRosterId
              onRegister(rosterId)
              setConfirming(false)
            }}>
              Confirmer
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>Annuler</Button>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Section organisateur (lancer le tournoi) ──────────────────────────────────
function OrganizerSection({ tournament, onLaunch, error }) {
  const [confirming, setConfirming] = useState(false)
  const canLaunch = tournament.teams >= 4

  if (!canLaunch) {
    const needed = 4 - tournament.teams
    return (
      <div className="mt-5 pt-5 border-t border-border">
        <div className="flex items-start gap-2 px-4 py-3 rounded-lg border border-border bg-surface-2 text-sm text-text-dim">
          <Clock className="size-4 shrink-0 mt-0.5" />
          En attente d'au moins {needed} équipe{needed > 1 ? "s" : ""} supplémentaire{needed > 1 ? "s" : ""} (minimum 4 pour lancer)
        </div>
      </div>
    )
  }

  return (
    <div className="mt-5 pt-5 border-t border-border flex flex-col gap-3">
      <div className="flex items-center gap-2 px-4 py-3 rounded-lg border border-success/30 bg-success/10">
        <CheckCircle className="size-4 text-success shrink-0" />
        <span className="text-sm text-success font-medium">
          {tournament.teams} équipe{tournament.teams > 1 ? "s" : ""} inscrite{tournament.teams > 1 ? "s" : ""} — tu peux générer le bracket et lancer la compétition.
        </span>
      </div>

      {error && <p className="text-danger text-sm">{error}</p>}

      {!confirming ? (
        <Button onClick={() => setConfirming(true)} className="self-start flex items-center gap-2">
          <Rocket className="size-4" />
          Lancer le tournoi
        </Button>
      ) : (
        <div className="flex flex-col gap-3 p-4 rounded-lg border border-gold/30 bg-gold/5">
          <p className="text-sm text-white font-medium">
            Générer un bracket et lancer <span className="text-gold">{tournament.nom}</span> ?
          </p>
          <p className="text-xs text-text-dim">
            L'ordre des matchs sera tiré au sort. Cette action est irréversible.
          </p>
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={() => { onLaunch(); setConfirming(false) }}>
              Confirmer et générer le bracket
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>Annuler</Button>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Dialog principal ──────────────────────────────────────────────────────────
const TABS = [
  { key: "info",    label: "Informations" },
  { key: "bracket", label: "Bracket"      },
]

// Merge les flags "started" depuis le set des matchs lancés dans la session
function applyStartedFlags(bracket, startedIds) {
  if (!startedIds?.size) return bracket
  return {
    ...bracket,
    rounds: bracket.rounds.map((r) => ({
      ...r,
      matches: r.matches.map((m) => ({
        ...m,
        started: m.started || startedIds.has(m.id),
      })),
    })),
  }
}

export default function TournamentDetailDialog({ tournament, open, onOpenChange, initialTab = "info", onStatusChange }) {
  const navigate = useNavigate()
  const { user, authFetch } = useAuth()

  const [tab, setTab]                           = useState(initialTab)
  const [selectedMatch, setSelectedMatch]       = useState(null)
  const [scoreMatch, setScoreMatch]             = useState(null)
  const [tournamentWinner, setTournamentWinner] = useState(null)
  const [matchResultMsg, setMatchResultMsg]     = useState(null)

  // Auth data
  const [userProfil, setUserProfil]           = useState(null)
  const [userRegistration, setUserRegistration] = useState(null)
  const [userRosters, setUserRosters]         = useState([])
  const [loadingAuth, setLoadingAuth]         = useState(false)
  const [regError, setRegError]               = useState(null)
  const [launchError, setLaunchError]         = useState(null)

  // Status and bracket persisted in localStorage for bracket navigation
  const [localStatus, setLocalStatus] = useState(() => {
    if (tournament?.id) {
      const saved = localStorage.getItem(`t_status_${tournament.id}`)
      if (saved) return saved
    }
    return tournament?.status
  })

  const [localBracket, setLocalBracket] = useState(() => {
    if (tournament?.id) {
      try {
        const saved = localStorage.getItem(`t_bracket_${tournament.id}`)
        if (saved) return JSON.parse(saved)
      } catch {}
    }
    return null
  })

  // IDs des matchs dont la draft a été lancée (persiste en localStorage)
  const [launchedMatchIds, setLaunchedMatchIds] = useState(() => {
    if (!tournament?.id) return new Set()
    try {
      const raw = localStorage.getItem(`started_matches_${tournament?.id}`)
      return new Set(JSON.parse(raw) ?? [])
    } catch { return new Set() }
  })

  const [localTeams, setLocalTeams] = useState(tournament?.teams ?? 0)

  // Load registration + profil + rosters when dialog opens
  useEffect(() => {
    if (!open || !tournament || !user) {
      setUserProfil(null)
      setUserRegistration(null)
      setUserRosters([])
      return
    }
    setLoadingAuth(true)
    setRegError(null)
    setLaunchError(null)

    Promise.all([
      tournamentsService.getRegistration(authFetch, tournament.id).catch(() => null),
      profilPlayerService.getMe(authFetch),
    ])
      .then(([reg, profil]) => {
        setUserRegistration(reg)
        setUserProfil(profil)
        if (profil?.team?.owner_id === user.id) {
          return rostersService.getByTeamId(authFetch, profil.team.id)
        }
        return []
      })
      .then((rosters) => setUserRosters(rosters ?? []))
      .catch(() => {})
      .finally(() => setLoadingAuth(false))
  }, [open, user, tournament?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Recharger le bracket depuis Redis à chaque ouverture du dialog (ONGOING ou FINISHED)
  useEffect(() => {
    if (!open || !tournament?.id) return
    const needsBracket = tournament.status === "ONGOING" || tournament.status === "FINISHED"
      || localStatus === "ONGOING" || localStatus === "COMPLETED"
    if (!needsBracket) return
    tournamentsService.getById(tournament.id)
      .then((data) => {
        if (data?.bracket) {
          const fresh = applyStartedFlags(adaptBackendBracket(data.bracket), launchedMatchIds)
          setLocalBracket(fresh)
        }
        if (data?.status === 'FINISHED' && localStatus !== "COMPLETED") {
          setLocalStatus("COMPLETED")
          onStatusChange?.(tournament.id, 'FINISHED')
        }
      })
      .catch(() => {})
  }, [open, tournament?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Persist bracket and status on change
  useEffect(() => {
    if (localBracket && tournament?.id) {
      localStorage.setItem(`t_bracket_${tournament.id}`, JSON.stringify(localBracket))
    }
  }, [localBracket, tournament?.id])

  useEffect(() => {
    if (tournament?.id && localStatus) {
      localStorage.setItem(`t_status_${tournament.id}`, localStatus)
    }
  }, [localStatus, tournament?.id])

  if (!tournament) return null

  const effectiveStatus = localStatus ?? tournament.status
  const { label, variant } = STATUS_CONFIG[effectiveStatus] ?? STATUS_CONFIG.DRAFT

  const isOpen      = effectiveStatus === "OPEN"
  const isOrganizer = !!user && tournament.user?.id === user.id
  const isOwner     = !!userProfil?.team && userProfil.team.owner_id === user?.id

  const bracket = localBracket

  const tournamentWithLocal = { ...tournament, teams: localTeams, status: effectiveStatus }

  const showBack = !!(selectedMatch || scoreMatch)

  function handleClose(o) {
    if (!o) {
      setTab("info")
      setSelectedMatch(null)
      setScoreMatch(null)
    }
    onOpenChange(o)
  }

  function handleTabChange(key) {
    setTab(key)
    setSelectedMatch(null)
    setScoreMatch(null)
  }

  async function handleRegister(rosterId) {
    setRegError(null)
    try {
      await tournamentsService.register(authFetch, tournament.id, rosterId)
      setUserRegistration({ id_roster: rosterId, id_tournament: tournament.id })
      setLocalTeams((n) => n + 1)
    } catch (err) {
      setRegError(err.message)
    }
  }

  async function handleCancelRegistration() {
    setRegError(null)
    try {
      await tournamentsService.cancelRegistration(authFetch, tournament.id)
      setUserRegistration(null)
      setLocalTeams((n) => n - 1)
    } catch (err) {
      setRegError(err.message)
    }
  }

  async function handleLaunchTournament() {
    setLaunchError(null)
    try {
      const backendBracket = await tournamentsService.start(authFetch, tournament.id)
      setLocalBracket(adaptBackendBracket(backendBracket))
      setLocalStatus("ONGOING")
      setTab("bracket")
      setSelectedMatch(null)
      setScoreMatch(null)
    } catch (err) {
      setLaunchError(err.message)
    }
  }

  async function handleMatchSelect(match) {
    // Organisateur : saisir le score uniquement si la draft a été lancée mais match pas encore terminé
    if (isOrganizer && match.started && !match.completed) {
      setScoreMatch(match)
      return
    }
    if (!match.completed) return

    // Charger les picks/bans depuis le backend
    try {
      const data = await matchesService.getById(match.id)
      const lolId1 = data.first_roster_rel?.leagueoflegendroster?.id
      const lolId2 = data.second_roster_rel?.leagueoflegendroster?.id
      const game   = data.game?.[0]
      const lol    = game?.gameleagueoflegend

      const champImg = (riotId) =>
        `https://ddragon.leagueoflegends.com/cdn/15.1.1/img/champion/${riotId}.png`

      const toItems = (arr) =>
        (arr ?? []).map((x) => ({ name: x.champion.name, img: champImg(x.champion.riot_id) }))

      const picks1 = toItems((lol?.pick ?? []).filter((p) => p.roster_id === lolId1))
      const picks2 = toItems((lol?.pick ?? []).filter((p) => p.roster_id === lolId2))
      const bans1  = toItems((lol?.ban  ?? []).filter((b) => b.roster_id === lolId1))
      const bans2  = toItems((lol?.ban  ?? []).filter((b) => b.roster_id === lolId2))

      const ROLE_ORDER = ['TOP', 'JUNGLE', 'MID', 'ADC', 'SUPPORT']
      const toPlayers = (comp) =>
        ROLE_ORDER.map((role) => {
          const m = (comp ?? []).find((c) => c.profil_player.role === role)
          return m ? m.profil_player.user.username : '—'
        })

      const players1 = toPlayers(data.first_roster_rel?.leagueoflegendroster?.compositionleagueoflegendroster)
      const players2 = toPlayers(data.second_roster_rel?.leagueoflegendroster?.compositionleagueoflegendroster)

      setSelectedMatch({
        ...match,
        picks_bans: {
          team1: { picks: picks1, bans: bans1, players: players1 },
          team2: { picks: picks2, bans: bans2, players: players2 },
        },
      })
    } catch {
      setSelectedMatch(match)
    }
  }

  async function handleScoreSubmit(matchId, score1, score2) {
    let theMatch = null
    localBracket.rounds.forEach((r) => {
      r.matches.forEach((m) => { if (m.id === matchId) theMatch = m })
    })
    if (!theMatch) return

    const winnerTeam = score1 > score2 ? theMatch.team1 : theMatch.team2
    setScoreMatch(null)

    try {
      await matchesService.submitResult(authFetch, matchId, winnerTeam.rosterId)
      const data = await tournamentsService.getById(tournament.id)
      if (data?.bracket) {
        let fresh = applyStartedFlags(adaptBackendBracket(data.bracket), launchedMatchIds)
        if (data?.status !== 'FINISHED') {
          fresh = advanceWinner(fresh, matchId, winnerTeam, score1, score2)
        }
        setLocalBracket(fresh)
      }
      if (data?.status === 'FINISHED') {
        setLocalStatus("COMPLETED")
        onStatusChange?.(tournament.id, 'FINISHED')
        setTournamentWinner(winnerTeam.name)
        setMatchResultMsg(`${winnerTeam.name} remporte le tournoi !`)
      } else {
        setMatchResultMsg(`${winnerTeam.name} remporte ce match et se qualifie pour la suite !`)
      }
    } catch {
      const newBracket = advanceWinner(localBracket, matchId, winnerTeam, score1, score2)
      setLocalBracket(newBracket)
      setMatchResultMsg(`${winnerTeam.name} remporte ce match !`)
    }
  }

  async function handleLaunchMatch(match) {
    // Marquer comme lancé dans le set persisté (survit au rechargement Redis)
    setLaunchedMatchIds((prev) => {
      const next = new Set(prev)
      next.add(match.id)
      localStorage.setItem(`started_matches_${tournament.id}`, JSON.stringify([...next]))
      return next
    })
    setLocalBracket((prev) => ({
      ...prev,
      rounds: prev.rounds.map((round) => ({
        ...round,
        matches: round.matches.map((m) =>
          m.id === match.id ? { ...m, started: true } : m
        ),
      })),
    }))

    const ROLE_ORDER = ['TOP', 'JUNGLE', 'MID', 'ADC', 'SUPPORT']
    const playersFromRosters = (rosters, rosterId) => {
      const roster = rosters.find((r) => r.id === rosterId)
      const comp   = roster?.leagueoflegendroster?.compositionleagueoflegendroster ?? []
      return ROLE_ORDER.map((role) => {
        const m = comp.find((c) => c.profil_player.role === role)
        return m ? { username: m.profil_player.user.username, role } : null
      })
    }

    let bluePlayers = []
    let redPlayers  = []
    try {
      const [rostersBlue, rostersRed] = await Promise.all([
        rostersService.getByTeamId(authFetch, match.team1.id),
        rostersService.getByTeamId(authFetch, match.team2.id),
      ])
      bluePlayers = playersFromRosters(rostersBlue, match.team1.rosterId)
      redPlayers  = playersFromRosters(rostersRed,  match.team2.rosterId)
    } catch {}

    navigate("/draft", {
      state: {
        match,
        tournamentId: tournament.id,
        openTab: "bracket",
        blueTeam: { name: match.team1.name, tag: match.team1.tag ?? "BLUE", players: bluePlayers },
        redTeam:  { name: match.team2.name, tag: match.team2.tag ?? "RED",  players: redPlayers  },
      },
    })
  }

  return (
    <Dialog.Root open={open} onOpenChange={handleClose}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 transition-opacity duration-200" />
        <Dialog.Popup className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-2xl bg-surface border border-border rounded-xl shadow-2xl data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 transition-opacity duration-200 max-h-[90vh] overflow-y-auto">
          <div className="p-6">
            {/* Header */}
            <div className="flex items-start justify-between gap-3 mb-5">
              <div className="flex flex-col gap-1.5">
                <Dialog.Title className="text-xl font-bold text-white leading-tight">
                  {tournament.nom}
                </Dialog.Title>
                <div className="flex items-center gap-2">
                  <Badge variant={variant}>{label}</Badge>
                  {isOrganizer && (
                    <span className="text-xs text-gold border border-gold/30 bg-gold/10 px-2 py-0.5 rounded-full">
                      Organisateur
                    </span>
                  )}
                </div>
              </div>
              <Dialog.Close className="text-muted-foreground hover:text-white transition-colors rounded-md p-1 hover:bg-surface-2 shrink-0">
                <X className="size-5" />
              </Dialog.Close>
            </div>

            {/* Tabs */}
            {!showBack && (
              <div className="flex gap-1 mb-5 border-b border-border">
                {TABS.map((t) => (
                  <button
                    key={t.key}
                    onClick={() => handleTabChange(t.key)}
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
            )}

            {showBack && (
              <button
                onClick={() => { setSelectedMatch(null); setScoreMatch(null) }}
                className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-white transition-colors mb-5"
              >
                <ArrowLeft className="size-4" />
                Retour au bracket
              </button>
            )}

            {/* Onglet Informations */}
            {tab === "info" && !showBack && (
              <div className="flex flex-col">
                <DetailRow icon={Users}     label="Équipes inscrites"  value={`${localTeams} / ${tournament.max_teams}`} />
                <DetailRow icon={GitBranch} label="Format de bracket"  value="Single Élimination" />
                <DetailRow icon={Sword}     label="Format de série"    value={tournament.format_serie} />
                <DetailRow icon={Calendar}  label="Début"              value={formatDate(tournament.start_time)} />
                <DetailRow icon={Calendar}  label="Fin"                value={formatDate(tournament.end_time)} />
                {tournament.cashprize ? (
                  <DetailRow icon={Trophy} label="Cashprize" value={`${tournament.cashprize} €`} valueClassName="text-gold font-semibold" />
                ) : (
                  <DetailRow icon={Trophy} label="Cashprize" value="Aucun" valueClassName="text-text-dim" />
                )}
                {tournament.inscription_price > 0 ? (
                  <DetailRow icon={Euro} label="Prix d'inscription" value={`${tournament.inscription_price} €`} />
                ) : (
                  <DetailRow icon={Euro} label="Prix d'inscription" value="Gratuit" valueClassName="text-success" />
                )}

                {isOpen && isOrganizer && (
                  <OrganizerSection
                    tournament={tournamentWithLocal}
                    onLaunch={handleLaunchTournament}
                    error={launchError}
                  />
                )}
                {isOpen && !isOrganizer && user && (
                  <RegistrationSection
                    tournament={tournamentWithLocal}
                    registration={userRegistration}
                    isOwner={isOwner}
                    team={userProfil?.team ?? null}
                    rosters={userRosters}
                    loading={loadingAuth}
                    error={regError}
                    onRegister={handleRegister}
                    onCancel={handleCancelRegistration}
                  />
                )}
              </div>
            )}

            {/* Onglet Bracket */}
            {tab === "bracket" && !showBack && (
              <>
                {/* Banner vainqueur du match */}
                {matchResultMsg && !tournamentWinner && (
                  <div className="flex items-center gap-3 px-4 py-3 rounded-xl border border-gold/40 bg-gold/10 mb-4">
                    <Trophy className="size-5 text-gold shrink-0" />
                    <p className="text-white font-semibold flex-1 text-sm">{matchResultMsg}</p>
                    <button onClick={() => setMatchResultMsg(null)} className="text-text-dim hover:text-white transition-colors">
                      <X className="size-4" />
                    </button>
                  </div>
                )}

                {/* Banner vainqueur du tournoi */}
                {tournamentWinner && (
                  <div className="flex items-center gap-3 px-4 py-3 rounded-xl border border-gold/40 bg-gold/10 mb-4">
                    <Trophy className="size-5 text-gold shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs text-gold/70 uppercase tracking-wide font-semibold">Vainqueur du tournoi</p>
                      <p className="text-white font-bold">{tournamentWinner}</p>
                    </div>
                  </div>
                )}

                {bracket
                  ? <TournamentBracket
                      bracket={bracket}
                      onMatchSelect={handleMatchSelect}
                      isOrganizer={isOrganizer}
                      onMatchLaunch={handleLaunchMatch}
                      userTeamId={userProfil?.team?.id}
                    />
                  : <p className="text-muted-foreground text-sm text-center py-10">
                      Le bracket sera disponible une fois le tournoi lancé.
                    </p>
                }

                {isOrganizer && bracket && !tournamentWinner && (
                  <p className="text-xs text-text-dim mt-3 text-center">
                    Lance les matchs • Clique sur un match <span className="text-hextech">en cours</span> pour saisir le score
                  </p>
                )}
              </>
            )}

            {/* Saisie de score (organisateur) */}
            {scoreMatch && (
              <ScoreEntryForm
                match={scoreMatch}
                onSubmit={handleScoreSubmit}
                onCancel={() => setScoreMatch(null)}
              />
            )}

            {/* Détail du match (picks & bans) */}
            {selectedMatch && <MatchDetail match={selectedMatch} />}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
