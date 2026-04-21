import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { Dialog } from "@base-ui/react/dialog"
import { X, Users, Calendar, Trophy, Sword, GitBranch, Euro, ArrowLeft, CheckCircle, Clock, XCircle, Shield, Rocket } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import TournamentBracket from "@/components/TournamentBracket"
import MatchDetail from "@/components/MatchDetail"
import { generateMockBracket, generateBracketFromTeams } from "@/data/mockBracket"
import { MOCK_TEAM, MOCK_REGISTRATIONS } from "@/data/mockProfile"
import { MOCK_TEAMS, ROLES } from "@/data/mockTeams"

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
            [isFirstSlot ? "team1" : "team2"]: { name: winnerTeam.name, tag: winnerTeam.tag ?? "???", score: 0 },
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
        {/* Équipe 1 */}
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

        {/* Équipe 2 */}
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
function RegistrationSection({ tournament, registration, onRegister, onCancel }) {
  const [confirming, setConfirming] = useState(false)

  const starterCount = MOCK_TEAM.players.filter((p) => !p.isSubstitute).length
  const isCaptain    = MOCK_TEAM.isCaptain
  const hasEnough    = starterCount === 5
  const isFull       = tournament.teams >= tournament.max_teams
  const remaining    = tournament.max_teams - tournament.teams
  const fillPct      = Math.min((tournament.teams / tournament.max_teams) * 100, 100)
  const barColor     = isFull ? "bg-danger" : fillPct >= 75 ? "bg-warning" : "bg-success"

  if (registration) {
    return (
      <div className="mt-5 pt-5 border-t border-border flex flex-col gap-3">
        <p className="text-sm font-semibold text-white">Inscription de {MOCK_TEAM.name}</p>
        {registration.status === "PENDING" && (
          <>
            <div className="flex items-center gap-2 px-4 py-3 rounded-lg border border-warning/30 bg-warning/10">
              <Clock className="size-4 text-warning shrink-0" />
              <span className="text-sm text-warning">En attente de confirmation par l'organisateur</span>
            </div>
            <Button variant="ghost" size="sm" className="self-start text-danger hover:text-danger" onClick={onCancel}>
              Annuler l'inscription
            </Button>
          </>
        )}
        {registration.status === "CONFIRMED" && (
          <div className="flex items-center gap-2 px-4 py-3 rounded-lg border border-success/30 bg-success/10">
            <CheckCircle className="size-4 text-success shrink-0" />
            <span className="text-sm text-success">Inscription confirmée — votre équipe participe !</span>
          </div>
        )}
        {registration.status === "REJECTED" && (
          <div className="flex items-center gap-2 px-4 py-3 rounded-lg border border-danger/30 bg-danger/10">
            <XCircle className="size-4 text-danger shrink-0" />
            <span className="text-sm text-danger">Inscription rejetée par l'organisateur</span>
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

      {!isCaptain && (
        <div className="flex items-start gap-2 px-4 py-3 rounded-lg border border-border bg-surface-2 text-sm text-text-dim">
          <Shield className="size-4 shrink-0 mt-0.5" />
          Seul le capitaine de l'équipe peut inscrire l'équipe (RG-021)
        </div>
      )}
      {isCaptain && !hasEnough && (
        <div className="flex items-start gap-2 px-4 py-3 rounded-lg border border-warning/30 bg-warning/10 text-sm text-warning">
          <Users className="size-4 shrink-0 mt-0.5" />
          Il faut exactement 5 titulaires pour s'inscrire — {MOCK_TEAM.name} en a {starterCount} (RG-022)
        </div>
      )}
      {isCaptain && hasEnough && !confirming && (
        <Button onClick={() => setConfirming(true)} className="self-start">
          Inscrire {MOCK_TEAM.name} [{MOCK_TEAM.tag}]
        </Button>
      )}
      {isCaptain && hasEnough && confirming && (
        <div className="flex flex-col gap-3 p-4 rounded-lg border border-gold/30 bg-gold/5">
          <p className="text-sm text-white font-medium">
            Confirmer l'inscription de <span className="text-gold">{MOCK_TEAM.name} [{MOCK_TEAM.tag}]</span> ?
          </p>
          <p className="text-xs text-text-dim">
            L'inscription sera en attente de validation par l'organisateur (PENDING).
          </p>
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={() => { onRegister(); setConfirming(false) }}>Confirmer</Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>Annuler</Button>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Section organisateur (lancer le tournoi) ──────────────────────────────────
function OrganizerSection({ tournament, onLaunch }) {
  const [confirming, setConfirming] = useState(false)
  const isFull = tournament.teams >= tournament.max_teams

  if (!isFull) {
    const remaining = tournament.max_teams - tournament.teams
    return (
      <div className="mt-5 pt-5 border-t border-border">
        <div className="flex items-start gap-2 px-4 py-3 rounded-lg border border-border bg-surface-2 text-sm text-text-dim">
          <Clock className="size-4 shrink-0 mt-0.5" />
          En attente de {remaining} équipe{remaining > 1 ? "s" : ""} supplémentaire{remaining > 1 ? "s" : ""} avant de pouvoir lancer le tournoi
        </div>
      </div>
    )
  }

  return (
    <div className="mt-5 pt-5 border-t border-border flex flex-col gap-3">
      <div className="flex items-center gap-2 px-4 py-3 rounded-lg border border-success/30 bg-success/10">
        <CheckCircle className="size-4 text-success shrink-0" />
        <span className="text-sm text-success font-medium">
          Le tournoi est complet ({tournament.max_teams}/{tournament.max_teams}) — tu peux générer le bracket et lancer la compétition.
        </span>
      </div>

      {tournament.registeredTeams?.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs text-text-dim uppercase tracking-wide font-semibold">Équipes inscrites</p>
          <div className="grid grid-cols-2 gap-1.5">
            {tournament.registeredTeams.map((t) => (
              <div key={t.tag} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-2 border border-border text-sm">
                <span className="text-white font-medium truncate">{t.name}</span>
                <span className="text-text-dim text-xs shrink-0">[{t.tag}]</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {!confirming ? (
        <Button onClick={() => setConfirming(true)} className="self-start flex items-center gap-2">
          <Rocket className="size-4" />
          Lancer le tournoi
        </Button>
      ) : (
        <div className="flex flex-col gap-3 p-4 rounded-lg border border-gold/30 bg-gold/5">
          <p className="text-sm text-white font-medium">
            Générer un bracket aléatoire et lancer <span className="text-gold">{tournament.nom}</span> ?
          </p>
          <p className="text-xs text-text-dim">
            L'ordre des matchs sera tiré au sort. Tu pourras ensuite lancer chaque match individuellement depuis le bracket.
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

export default function TournamentDetailDialog({ tournament, open, onOpenChange, initialTab = "info" }) {
  const navigate = useNavigate()

  const [tab, setTab]               = useState(initialTab)
  const [selectedMatch, setSelectedMatch] = useState(null)
  const [scoreMatch, setScoreMatch]       = useState(null)
  const [tournamentWinner, setTournamentWinner] = useState(null)

  // Bracket et status persistés en localStorage pour survivre aux navigations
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
    return tournament?.status === "COMPLETED"
      ? generateMockBracket(tournament.max_teams)
      : null
  })

  const [registration, setRegistration] = useState(
    () => MOCK_REGISTRATIONS.find((r) => r.tournamentId === tournament?.id) ?? null
  )
  const [localTeams, setLocalTeams] = useState(tournament?.teams ?? 0)

  // Persister bracket et status à chaque modification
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

  const isOpen       = effectiveStatus === "OPEN"
  const isOrganizer  = !!tournament.isOrganizer
  const bracket      = localBracket
    ?? (tournament.status === "COMPLETED" ? generateMockBracket(tournament.max_teams) : null)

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

  function handleRegister() {
    setRegistration({ tournamentId: tournament.id, status: "PENDING" })
    setLocalTeams((n) => n + 1)
  }

  function handleCancelRegistration() {
    setRegistration(null)
    setLocalTeams((n) => n - 1)
  }

  function handleLaunchTournament() {
    const teams = tournament.registeredTeams ?? []
    const newBracket = generateBracketFromTeams(teams)
    setLocalBracket(newBracket)
    setLocalStatus("ONGOING")
    setTab("bracket")
    setSelectedMatch(null)
    setScoreMatch(null)
  }

  // Clic sur un match dans le bracket
  function handleMatchSelect(match) {
    if (isOrganizer && match.started && !match.completed) {
      // Match en cours → saisie de score
      setScoreMatch(match)
    } else if (match.completed) {
      // Match terminé → voir picks & bans
      setSelectedMatch(match)
    }
    // Match planifié → rien (utiliser le bouton "Lancer")
  }

  // Validation du score → avance le vainqueur
  function handleScoreSubmit(matchId, score1, score2) {
    let theMatch      = null
    let matchRoundIdx = -1
    localBracket.rounds.forEach((r, rIdx) => {
      r.matches.forEach((m) => {
        if (m.id === matchId) { theMatch = m; matchRoundIdx = rIdx }
      })
    })
    if (!theMatch) return

    const winnerTeam = score1 > score2 ? theMatch.team1 : theMatch.team2
    const newBracket = advanceWinner(localBracket, matchId, winnerTeam, score1, score2)
    setLocalBracket(newBracket)
    setScoreMatch(null)

    // Si c'était la finale → tournoi terminé
    if (matchRoundIdx === localBracket.rounds.length - 1) {
      setLocalStatus("COMPLETED")
      setTournamentWinner(winnerTeam.name)
    }
  }

  function handleLaunchMatch(match) {
    setLocalBracket((prev) => ({
      ...prev,
      rounds: prev.rounds.map((round) => ({
        ...round,
        matches: round.matches.map((m) =>
          m.id === match.id ? { ...m, started: true } : m
        ),
      })),
    }))

    const findPlayers = (teamName) => {
      const found = MOCK_TEAMS.find((t) => t.name === teamName)
      const starters = found?.members?.filter((p) => !p.isSubstitute) ?? []
      return [...starters].sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role))
    }

    navigate("/draft", {
      state: {
        match,
        tournamentId: tournament.id,
        openTab:      "bracket",
        blueTeam: { name: match.team1.name, tag: match.team1.tag ?? "BLUE", players: findPlayers(match.team1.name) },
        redTeam:  { name: match.team2.name, tag: match.team2.tag ?? "RED",  players: findPlayers(match.team2.name) },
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
                  <OrganizerSection tournament={tournamentWithLocal} onLaunch={handleLaunchTournament} />
                )}
                {isOpen && !isOrganizer && (
                  <RegistrationSection
                    tournament={tournamentWithLocal}
                    registration={registration}
                    onRegister={handleRegister}
                    onCancel={handleCancelRegistration}
                  />
                )}
              </div>
            )}

            {/* Onglet Bracket */}
            {tab === "bracket" && !showBack && (
              <>
                {/* Bannière vainqueur */}
                {tournamentWinner && (
                  <div className="flex items-center gap-3 px-4 py-3 rounded-xl border border-gold/40 bg-gold/10 mb-4">
                    <Trophy className="size-5 text-gold shrink-0" />
                    <div>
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
                    />
                  : <p className="text-muted-foreground text-sm text-center py-10">
                      Le bracket sera disponible une fois le tournoi lancé.
                    </p>
                }

                {/* Légende pour l'organisateur */}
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
