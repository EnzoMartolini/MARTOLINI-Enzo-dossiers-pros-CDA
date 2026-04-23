import { Link, NavLink } from "react-router-dom"
import { UserCircle } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/AuthContext"
import logo from "@/assets/RA_logo-removebg-preview.png"

export default function Navbar() {
  const { user: _user } = useAuth()

  return (
    <nav className="grid grid-cols-3 items-center px-8 py-4 border-b border-border">
      {/* Logo — gauche */}
      <Link to="/" className="flex items-center gap-2 justify-self-start">
        <img src={logo} alt="RiftArena logo" className="h-9 w-9 object-contain scale-150 origin-left" />
      </Link>

      {/* Liens — centre */}
      <div className="flex items-center justify-center gap-20">
        {[
          { to: "/tournois", label: "Tournois" },
          { to: "/equipes",  label: "Équipes"  },
          { to: "/joueurs",  label: "Joueurs"  },
        ].map(({ to, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn("text-sm font-semibold transition-colors", isActive ? "" : "text-foreground hover:text-white")
            }
            style={({ isActive }) => isActive ? { color: "var(--gold)" } : {}}
          >
            {label}
          </NavLink>
        ))}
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
