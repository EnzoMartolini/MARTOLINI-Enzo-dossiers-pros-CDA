import { Link } from "react-router-dom"
import { UserCircle } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/AuthContext"
import logo from "@/assets/logo_RiftArena_no_BG-removebg-preview.png"

export default function Navbar() {
  const { user: _user } = useAuth()

  return (
    <nav className="grid grid-cols-3 items-center px-8 py-4 border-b border-border">
      {/* Logo — gauche */}
      <Link to="/" className="flex items-center gap-2 justify-self-start">
        <img src={logo} alt="RiftArena logo" className="h-9 w-9 object-contain scale-150 origin-left" />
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
        <Link to="/equipes" className="text-sm text-foreground hover:text-white transition-colors">
          Équipes
        </Link>
        <Link to="/joueurs" className="text-sm text-foreground hover:text-white transition-colors">
          Joueurs
        </Link>
      </div>

      {/* Auth — droite */}
      <div className="flex items-center gap-3 justify-self-end">
        {/* TODO: conditionner sur `user` quand le back est prêt */}
        <Link
          to="/login"
          className="text-sm text-foreground hover:text-white transition-colors px-4 py-2"
        >
          Connexion
        </Link>
        <Link to="/register" className={cn(buttonVariants({ size: "default" }))}>
          S'inscrire
        </Link>
        <Link to="/profil" className="text-foreground hover:text-white transition-colors">
          <UserCircle className="size-7 text-gold" />
        </Link>
      </div>
    </nav>
  )
}
