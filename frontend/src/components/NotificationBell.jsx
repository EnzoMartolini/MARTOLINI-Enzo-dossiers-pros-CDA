import { useState, useEffect, useRef } from "react"
import { Bell, Users, UserPlus, Check, X } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { notificationsService } from "@/services/notifications.service"

export default function NotificationBell() {
  const { authFetch } = useAuth()
  const [open, setOpen]               = useState(false)
  const [notifications, setNotifications] = useState({ invitations: [], joinRequests: [] })
  const [loading, setLoading]         = useState(false)
  const [acting, setActing]           = useState(null) // requestId en cours de traitement
  const ref = useRef(null)

  const total = notifications.invitations.length + notifications.joinRequests.length

  function fetchNotifications() {
    setLoading(true)
    notificationsService.getAll(authFetch)
      .then(setNotifications)
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchNotifications()
    const interval = setInterval(fetchNotifications, 30_000)
    return () => clearInterval(interval)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Ferme la dropdown si clic en dehors
  useEffect(() => {
    if (!open) return
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [open])

  async function handleAction(type, teamId, requestId) {
    setActing(requestId)
    try {
      if (type === "ACCEPTED") {
        await notificationsService.accept(authFetch, teamId, requestId)
      } else {
        await notificationsService.refuse(authFetch, teamId, requestId)
      }
      await fetchNotifications()
    } catch {} finally {
      setActing(null)
    }
  }

  const allItems = [
    ...notifications.invitations.map((n) => ({ ...n, type: "TEAM_INVITE" })),
    ...notifications.joinRequests.map((n) => ({ ...n, type: "JOIN_REQUEST" })),
  ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))

  return (
    <div ref={ref} className="relative flex items-center">
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative text-text-dim hover:text-white transition-colors"
        aria-label="Notifications"
      >
        <Bell className="size-6" />
        {total > 0 && (
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-gold rounded-full text-[10px] font-bold text-background flex items-center justify-center">
            {total > 9 ? "9+" : total}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-10 w-80 bg-surface border border-border rounded-xl shadow-2xl z-50 overflow-hidden">
          {/* Header */}
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <span className="text-sm font-semibold text-white">Notifications</span>
            {total > 0 && (
              <span className="text-xs text-text-dim">{total} en attente</span>
            )}
          </div>

          {/* Liste */}
          <div className="max-h-80 overflow-y-auto">
            {loading && allItems.length === 0 ? (
              <p className="text-sm text-text-dim text-center py-6">Chargement…</p>
            ) : allItems.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-8 text-text-dim">
                <Bell className="size-8 opacity-30" />
                <p className="text-sm">Aucune notification</p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {allItems.map((notif) => (
                  <li key={notif.id} className="px-4 py-3 flex flex-col gap-2">
                    {/* Icône + texte */}
                    <div className="flex items-start gap-3">
                      <div className={[
                        "mt-0.5 rounded-full p-1.5 shrink-0",
                        notif.type === "TEAM_INVITE"
                          ? "bg-gold/15 text-gold"
                          : "bg-hextech/15 text-hextech",
                      ].join(" ")}>
                        {notif.type === "TEAM_INVITE"
                          ? <Users className="size-3.5" />
                          : <UserPlus className="size-3.5" />
                        }
                      </div>
                      <div className="flex-1 min-w-0">
                        {notif.type === "TEAM_INVITE" ? (
                          <p className="text-sm text-white leading-snug">
                            <span className="font-semibold text-gold">{notif.team.name}</span>
                            {" "}t'invite à rejoindre l'équipe
                          </p>
                        ) : (
                          <p className="text-sm text-white leading-snug">
                            <span className="font-semibold text-hextech">{notif.user.username}</span>
                            {" "}veut rejoindre{" "}
                            <span className="font-semibold">{notif.team.name}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 pl-8">
                      <button
                        onClick={() => handleAction("ACCEPTED", notif.team.id, notif.id)}
                        disabled={acting === notif.id}
                        className="flex items-center gap-1 text-xs font-semibold text-success border border-success/30 bg-success/10 hover:bg-success/20 px-3 py-1 rounded-full transition-colors disabled:opacity-50"
                      >
                        <Check className="size-3" /> Accepter
                      </button>
                      <button
                        onClick={() => handleAction("REFUSED", notif.team.id, notif.id)}
                        disabled={acting === notif.id}
                        className="flex items-center gap-1 text-xs font-semibold text-danger border border-danger/30 bg-danger/10 hover:bg-danger/20 px-3 py-1 rounded-full transition-colors disabled:opacity-50"
                      >
                        <X className="size-3" /> Refuser
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
