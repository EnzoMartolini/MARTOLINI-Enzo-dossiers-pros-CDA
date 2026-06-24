import { useState, useEffect } from "react"
import { useNavigate, useLocation } from "react-router-dom"
import { Trophy, Users, Calendar, ChevronLeft, ChevronRight, ArrowLeft, Plus } from "lucide-react"
import Navbar from "@/components/Navbar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import TournamentDetailDialog from "@/components/TournamentDetailDialog"
import CreateTournamentDialog from "@/components/CreateTournamentDialog"
import { formatDate } from "@/utils/format"
import { tournamentsService } from "@/services/tournaments.service"
import { useAuth } from "@/contexts/AuthContext"

const STATUS_MAP = {
  UPCOMING:  "OPEN",
  ONGOING:   "ONGOING",
  FINISHED:  "COMPLETED",
  CANCELLED: "CANCELLED",
}

export function adaptTournament(t, currentUserId = null) {
  return {
    ...t,
    nom: `Tournoi #${t.id}`,
    rawStatus: t.status,
    status: STATUS_MAP[t.status] ?? t.status,
    teams: t._count?.tournamentregistration ?? 0,
    format_serie: t.seriesFormat,
    start_time: t.start_date,
    inscription_price: t.participation_price ?? 0,
    isOrganizer: !!currentUserId && t.user?.id === currentUserId,
  }
}

export const MOCK_TOURNAMENTS = []

const PAGE_SIZE = 6

export const STATUS_CONFIG = {
  OPEN:      { label: "Inscriptions ouvertes", variant: "hextech" },
  ONGOING:   { label: "En cours",              variant: "teal"    },
  COMPLETED: { label: "Terminé",               variant: "neutral" },
  CANCELLED: { label: "Annulé",                variant: "danger"  },
  DRAFT:     { label: "À venir",               variant: "warning" },
}

const FILTERS = [
  { key: "ALL",       label: "Tous"                 },
  { key: "OPEN",      label: "Inscriptions ouvertes" },
  { key: "ONGOING",   label: "En cours"              },
  { key: "COMPLETED", label: "Terminé"               },
  { key: "DRAFT",     label: "À venir"               },
]

function TournamentCard({ tournament, onSelect }) {
  const { label, variant } = STATUS_CONFIG[tournament.status] ?? STATUS_CONFIG.DRAFT

  function handleKeyDown(e) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(tournament) }
  }

  return (
    <article
      onClick={() => onSelect(tournament)}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="button"
      aria-label={`Voir le tournoi ${tournament.nom}, statut : ${label}`}
      className="bg-card border border-border rounded-xl p-5 flex flex-col gap-4 hover:border-gold/40 transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
    >
      {/* En-tête */}
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-white font-semibold text-base leading-snug">{tournament.nom}</h3>
        <Badge variant={variant} className="shrink-0">{label}</Badge>
      </div>

      {/* Places restantes */}
      {tournament.status === "OPEN" && (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-text-dim flex items-center gap-1.5">
              <Users className="size-3.5" />
              {tournament.teams} / {tournament.max_teams} équipes
            </span>
            <span className={tournament.teams >= tournament.max_teams ? "text-danger font-medium" : "text-success font-medium"}>
              {tournament.teams >= tournament.max_teams ? "Complet" : `${tournament.max_teams - tournament.teams} place${tournament.max_teams - tournament.teams > 1 ? "s" : ""} restante${tournament.max_teams - tournament.teams > 1 ? "s" : ""}`}
            </span>
          </div>
          <div className="h-1.5 bg-surface-2 rounded-full overflow-hidden">
            <div
              className={["h-full rounded-full transition-all", tournament.teams >= tournament.max_teams ? "bg-danger" : tournament.teams / tournament.max_teams >= 0.75 ? "bg-warning" : "bg-success"].join(" ")}
              style={{ width: `${Math.min((tournament.teams / tournament.max_teams) * 100, 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Infos */}
      <div className="flex flex-col gap-2 text-sm text-muted-foreground">
        {tournament.status !== "OPEN" && (
          <div className="flex items-center gap-2">
            <Users className="size-4 shrink-0 text-text-dim" />
            <span>{tournament.teams} / {tournament.max_teams} équipes</span>
          </div>
        )}
        <div className="flex items-center gap-2">
          <Calendar className="size-4 shrink-0 text-text-dim" />
          <span>{formatDate(tournament.start_time)}</span>
        </div>
        {tournament.cashprize && (
          <div className="flex items-center gap-2">
            <Trophy className="size-4 shrink-0 text-gold" />
            <span className="text-gold font-medium">{tournament.cashprize} €</span>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-2 border-t border-border mt-auto">
        <span className="text-xs text-text-dim uppercase tracking-wide">{tournament.format_serie}</span>
        <span className="text-xs text-gold" aria-hidden="true">Voir le tournoi →</span>
      </div>
    </article>
  )
}

export default function TournamentsPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const [tournaments, setTournaments]       = useState([])
  const [loading, setLoading]               = useState(true)
  const [error, setError]                   = useState(null)
  const [activeFilter, setActiveFilter]     = useState("ALL")
  const [page, setPage]                     = useState(1)
  const [selectedTournament, setSelectedTournament] = useState(null)
  const [initialTab, setInitialTab]         = useState("info")
  const [createOpen, setCreateOpen]         = useState(false)

  useEffect(() => {
    tournamentsService.getAll()
      .then((data) => {
        const adapted = data.map((t) => adaptTournament(t, user?.id))
        setTournaments(adapted)
        const id  = location.state?.openTournamentId
        const tab = location.state?.openTab ?? "info"
        if (id) {
          const t = adapted.find((t) => t.id === id)
          if (t) { setSelectedTournament(t); setInitialTab(tab) }
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function handleTournamentCreated(tournament) {
    setTournaments((prev) => [adaptTournament(tournament), ...prev])
    setPage(1)
  }

  function handleTournamentStatusChange(tournamentId, newStatus) {
    setTournaments((prev) => prev.map((t) =>
      t.id === tournamentId ? { ...t, status: STATUS_MAP[newStatus] ?? newStatus } : t
    ))
  }

  const filtered = activeFilter === "ALL"
    ? tournaments
    : tournaments.filter((t) => t.status === activeFilter)

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function handleFilter(key) {
    setActiveFilter(key)
    setPage(1)
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10">
        {/* Titre */}
        <div className="mb-8">
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-white transition-colors mb-4"
          >
            <ArrowLeft className="size-4" />
            Retour à l'accueil
          </button>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-white mb-1">Tournois</h1>
              <p className="text-muted-foreground text-sm">
                {filtered.length} tournoi{filtered.length > 1 ? "s" : ""}
                {activeFilter !== "ALL" ? ` · ${STATUS_CONFIG[activeFilter]?.label}` : ""}
              </p>
            </div>
            {user && (
              <Button size="lg" onClick={() => setCreateOpen(true)} className="shrink-0 flex items-center gap-2">
                <Plus className="size-4" />
                Créer un tournoi
              </Button>
            )}
          </div>
        </div>

        {/* Filtres */}
        <div className="flex items-center gap-2 mb-8" role="group" aria-label="Filtrer les tournois par statut">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => handleFilter(f.key)}
              aria-pressed={activeFilter === f.key}
              className={[
                "px-4 py-1.5 rounded-full text-sm font-medium transition-colors border focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none",
                activeFilter === f.key
                  ? "bg-gold text-background border-gold"
                  : "bg-transparent text-muted-foreground border-border hover:border-text-dim hover:text-white",
              ].join(" ")}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Grille */}
        {loading ? (
          <div className="flex justify-center py-24">
            <p className="text-muted-foreground">Chargement…</p>
          </div>
        ) : error ? (
          <div className="flex justify-center py-24">
            <p className="text-danger">{error}</p>
          </div>
        ) : paginated.length > 0 ? (
          <ul role="list" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 list-none p-0 m-0">
            {paginated.map((t) => (
              <li key={t.id}>
                <TournamentCard tournament={t} onSelect={setSelectedTournament} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <Trophy className="size-12 text-text-dim mb-4" />
            <p className="text-muted-foreground">Aucun tournoi dans cette catégorie.</p>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <nav aria-label="Pagination des tournois" className="flex items-center justify-center gap-3 mt-10">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setPage((p) => p - 1)}
              disabled={page === 1}
              aria-label="Page précédente"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </Button>

            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  aria-label={`Page ${p}`}
                  aria-current={p === page ? "page" : undefined}
                  className={[
                    "w-8 h-8 rounded-md text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none",
                    p === page
                      ? "bg-gold text-background"
                      : "text-muted-foreground hover:text-white hover:bg-surface-2",
                  ].join(" ")}
                >
                  {p}
                </button>
              ))}
            </div>

            <Button
              variant="outline"
              size="icon"
              onClick={() => setPage((p) => p + 1)}
              disabled={page === totalPages}
              aria-label="Page suivante"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </Button>
          </nav>
        )}
      </main>

      <TournamentDetailDialog
        key={selectedTournament?.id}
        tournament={selectedTournament}
        open={!!selectedTournament}
        onOpenChange={(open) => { if (!open) { setSelectedTournament(null); setInitialTab("info") } }}
        initialTab={initialTab}
        onStatusChange={handleTournamentStatusChange}
      />

      <CreateTournamentDialog open={createOpen} onOpenChange={setCreateOpen} onCreated={handleTournamentCreated} />
    </div>
  )
}
