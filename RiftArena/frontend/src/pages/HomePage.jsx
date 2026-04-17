import { useState } from "react"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import Navbar from "@/components/Navbar"
import CreateTournamentDialog from "@/components/CreateTournamentDialog"

export default function HomePage() {
  const [dialogOpen, setDialogOpen] = useState(false)

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      {/* ── Hero ── */}
      <main className="flex-1 flex flex-col items-center justify-center text-center px-4 py-28">
        <h1 className="text-6xl md:text-7xl font-black leading-tight tracking-tight mb-4">
          <span className="text-white">Créer ton tournoi.</span>
          <br />
          <span className="text-gold italic">Domine la Rift.</span>
        </h1>

        <p className="text-muted-foreground text-sm max-w-md mb-12 leading-relaxed">
          Organisez et participez&nbsp; à des tournois&nbsp; LoL compétitif en quelques clics.
        </p>

        <div className="flex items-center gap-6">
          <Button size="lg" onClick={() => setDialogOpen(true)}>
            Créer un tournoi
          </Button>
          <Link
            to="/tournois"
            className="text-sm text-foreground hover:text-white transition-colors"
          >
            Voir les tournois
          </Link>
        </div>
      </main>

      <CreateTournamentDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  )
}
