import { Link, NavLink } from "react-router-dom"
import { UserCircle, MessageCircle } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/AuthContext"
import { useChat } from "@/contexts/ChatContext"
import NotificationBell from "@/components/NotificationBell"
import logo from "@/assets/RA_logo-removebg-preview.png"

export default function Navbar() {
  const { user } = useAuth()
  const { totalUnread, openChat } = useChat()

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
        {user ? (
          <>
            <button
              onClick={() => openChat()}
              className="relative text-text-dim hover:text-white transition-colors"
              aria-label="Messages"
            >
              <MessageCircle className="size-6" />
              {totalUnread > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-gold rounded-full text-[10px] font-bold text-background flex items-center justify-center">
                  {totalUnread > 9 ? "9+" : totalUnread}
                </span>
              )}
            </button>
            <NotificationBell />
            <Link to="/profil" className="flex items-center gap-2 text-foreground hover:text-white transition-colors">
              <UserCircle className="size-7 text-gold" />
              <span className="text-sm font-medium text-gold">{user.username}</span>
            </Link>
          </>
        ) : (
          <>
            <Link
              to="/login"
              className="text-sm text-foreground hover:text-white transition-colors px-4 py-2"
            >
              Connexion
            </Link>
            <Link to="/register" className={cn(buttonVariants({ size: "default" }))}>
              S'inscrire
            </Link>
          </>
        )}
      </div>
    </nav>
  )
}
