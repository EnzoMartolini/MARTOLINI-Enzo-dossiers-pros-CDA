import { useState } from "react"
import { Dialog } from "@base-ui/react/dialog"
import { X, Users, Calendar, Trophy, Sword, GitBranch, Euro, ArrowLeft, CheckCircle, Clock, XCircle, Shield } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import TournamentBracket from "@/components/TournamentBracket"
import MatchDetail from "@/components/MatchDetail"
import { generateMockBracket } from "@/data/mockBracket"
import { MOCK_TEAM, MOCK_REGISTRATIONS } from "@/data/mockProfile"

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

// ── Section inscription ───────────────────────────────────────────────────────
function RegistrationSection({ tournament, registration, onRegister, onCancel }) {
  const [confirming, setConfirming] = useState(false)

  const starterCount   = MOCK_TEAM.players.filter((p) => !p.isSubstitute).length
  const isCaptain      = MOCK_TEAM.isCaptain                         // RG-021
  const hasEnough      = starterCount === 5                           // RG-022
  const isFull         = tournament.teams >= tournament.max_teams     // RG-024
  const remaining      = tournament.max_teams - tournament.teams
  const fillPct        = Math.min((tournament.teams / tournament.max_teams) * 100, 100)
  const barColor       = isFull ? "bg-danger" : fillPct >= 75 ? "bg-warning" : "bg-success"

  // Statut de la demande existante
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

  // RG-024 : inscriptions fermées (complet ou tournoi démarré)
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
      {/* Jauge places */}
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

      {/* Blocages RG */}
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

      {/* Confirmation */}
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
            <Button size="sm" onClick={() => { onRegister(); setConfirming(false) }}>
              Confirmer
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
              Annuler
            </Button>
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

export default function TournamentDetailDialog({ tournament, open, onOpenChange }) {
  const [tab, setTab]                   = useState("info")
  const [selectedMatch, setSelectedMatch] = useState(null)

  // Inscription mock : cherche si l'équipe est déjà inscrite à ce tournoi
  const [registration, setRegistration] = useState(
    () => MOCK_REGISTRATIONS.find((r) => r.tournamentId === tournament?.id) ?? null
  )
  // Simule le nombre d'équipes localement après inscription
  const [localTeams, setLocalTeams] = useState(tournament?.teams ?? 0)

  if (!tournament) return null

  const { label, variant } = STATUS_CONFIG[tournament.status] ?? STATUS_CONFIG.DRAFT
  const bracket = tournament.status === "COMPLETED"
    ? generateMockBracket(tournament.max_teams)
    : null
  const isOpen = tournament.status === "OPEN"

  function handleClose(o) {
    if (!o) {
      setTab("info")
      setSelectedMatch(null)
    }
    onOpenChange(o)
  }

  function handleTabChange(key) {
    setTab(key)
    setSelectedMatch(null)
  }

  function handleRegister() {
    // TODO: POST /api/tournaments/:id/registrations
    setRegistration({ tournamentId: tournament.id, status: "PENDING" })
    setLocalTeams((n) => n + 1)
    console.log("Inscription envoyée pour le tournoi", tournament.id)
  }

  function handleCancelRegistration() {
    // TODO: DELETE /api/tournaments/:id/registrations/:id
    setRegistration(null)
    setLocalTeams((n) => n - 1)
  }

  // Tournoi avec le compte local pour les RG
  const tournamentWithLocal = { ...tournament, teams: localTeams }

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
                <Badge variant={variant}>{label}</Badge>
              </div>
              <Dialog.Close className="text-muted-foreground hover:text-white transition-colors rounded-md p-1 hover:bg-surface-2 shrink-0">
                <X className="size-5" />
              </Dialog.Close>
            </div>

            {/* Tabs — masqués quand on est dans un match */}
            {!selectedMatch && (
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

            {/* Fil d'Ariane quand un match est sélectionné */}
            {selectedMatch && (
              <button
                onClick={() => setSelectedMatch(null)}
                className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-white transition-colors mb-5"
              >
                <ArrowLeft className="size-4" />
                Retour au bracket
              </button>
            )}

            {/* Contenu */}
            {tab === "info" && !selectedMatch && (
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

                {/* Section inscription — uniquement pour les tournois OPEN */}
                {isOpen && (
                  <RegistrationSection
                    tournament={tournamentWithLocal}
                    registration={registration}
                    onRegister={handleRegister}
                    onCancel={handleCancelRegistration}
                  />
                )}
              </div>
            )}

            {tab === "bracket" && !selectedMatch && (
              bracket
                ? <TournamentBracket bracket={bracket} onMatchSelect={setSelectedMatch} />
                : <p className="text-muted-foreground text-sm text-center py-10">
                    Le bracket sera disponible une fois le tournoi démarré.
                  </p>
            )}

            {selectedMatch && <MatchDetail match={selectedMatch} />}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
