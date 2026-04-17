import { useState } from "react"
import { Dialog } from "@base-ui/react/dialog"
import { X, Users, Calendar, Trophy, Sword, GitBranch, Euro, ArrowLeft } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import TournamentBracket from "@/components/TournamentBracket"
import MatchDetail from "@/components/MatchDetail"
import { generateMockBracket } from "@/data/mockBracket"

const STATUS_CONFIG = {
  ONGOING:   { label: "En cours", variant: "teal" },
  COMPLETED: { label: "Terminé",  variant: "neutral" },
  DRAFT:     { label: "À venir",  variant: "warning" },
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

const TABS = [
  { key: "info",    label: "Informations" },
  { key: "bracket", label: "Bracket" },
]

export default function TournamentDetailDialog({ tournament, open, onOpenChange }) {
  const [tab, setTab] = useState("info")
  const [selectedMatch, setSelectedMatch] = useState(null)

  if (!tournament) return null

  const { label, variant } = STATUS_CONFIG[tournament.status] ?? STATUS_CONFIG.DRAFT
  const bracket = tournament.status === "COMPLETED"
    ? generateMockBracket(tournament.max_teams)
    : null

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
                <DetailRow icon={Users}     label="Équipes inscrites" value={`${tournament.teams} / ${tournament.max_teams}`} />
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
