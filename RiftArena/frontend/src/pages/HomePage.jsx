import { useState } from "react"
import { Link } from "react-router-dom"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import CreateTournamentDialog from "@/components/CreateTournamentDialog"
import logo from "@/assets/logo_RiftArena_no_BG-removebg-preview.png"

export default function HomePage() {
  const [dialogOpen, setDialogOpen] = useState(false)

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* ── Navbar ── */}
      <nav className="grid grid-cols-3 items-center px-8 py-4 border-b border-border">
        {/* Logo — gauche */}
        <Link to="/" className="flex items-center gap-2 justify-self-start">
          <img src={logo} alt="logo" className="h-9 w-9 object-contain scale-150 origin-left" />
          <span
            className="text-[18px] font-bold tracking-widest"
            style={{ fontFamily: "'Cinzel Decorative', serif" }}
          >
            <span className="text-white">Rift </span>
            <span className="text-gold">Arena</span>
          </span>
        </Link>

        {/* Liens — centre */}
        <div className="flex items-center justify-center gap-20">
          <Link to="/tournois" className="text-sm text-foreground hover:text-white transition-colors">
            Tournois
          </Link>
          <Link to="/classement" className="text-sm text-foreground hover:text-white transition-colors">
            Classement
          </Link>
          <Link to="/joueurs" className="text-sm text-foreground hover:text-white transition-colors">
            Joueurs
          </Link>
        </div>

        {/* Auth — droite */}
        <div className="flex items-center gap-3 justify-self-end">
          <Link
            to="/login"
            className="text-sm text-foreground hover:text-white transition-colors px-4 py-2"
          >
            Connexion
          </Link>
          <Link to="/register" className={cn(buttonVariants({ size: "default" }))}>
            S'inscrire
          </Link>
        </div>
      </nav>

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
