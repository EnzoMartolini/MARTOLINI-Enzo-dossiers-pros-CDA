import { useState, useEffect, useRef } from "react"
import { X, ArrowLeft, Send, MessageCircle } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { useChat } from "@/contexts/ChatContext"
import { chatService } from "@/services/chat.service"

function formatTime(iso) {
  return new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
}

function formatDay(iso) {
  const d = new Date(iso)
  const today = new Date()
  if (d.toDateString() === today.toDateString()) return "Aujourd'hui"
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short" })
}

// ── Bulle de message ──────────────────────────────────────────────────────────
function MessageBubble({ msg, isMe }) {
  return (
    <div className={["flex flex-col", isMe ? "items-end" : "items-start"].join(" ")}>
      <div
        className={[
          "max-w-[75%] px-3 py-2 rounded-2xl text-sm leading-relaxed",
          isMe
            ? "bg-gold text-background rounded-br-sm"
            : "bg-surface-2 text-white border border-border rounded-bl-sm",
        ].join(" ")}
      >
        {msg.content}
      </div>
      <span className="text-[10px] text-text-dim mt-0.5 px-1">{formatTime(msg.created_at)}</span>
    </div>
  )
}

// ── Vue conversation ──────────────────────────────────────────────────────────
function ConversationView({ partner, onBack }) {
  const { user, authFetch }                = useAuth()
  const { messages, sendMessage, markRead, loadMessages } = useChat()
  const [input, setInput]                  = useState("")
  const [loading, setLoading]              = useState(true)
  const bottomRef                          = useRef(null)

  const convMessages = messages[partner.id] ?? []

  useEffect(() => {
    setLoading(true)
    chatService.getMessages(authFetch, partner.id)
      .then((msgs) => {
        loadMessages(partner.id, msgs)
        markRead(partner.id)
      })
      .finally(() => setLoading(false))
  }, [partner.id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [convMessages.length])

  function handleSend(e) {
    e.preventDefault()
    if (!input.trim()) return
    sendMessage(partner.id, input.trim())
    setInput("")
  }

  // Regrouper les messages par jour
  let lastDay = null

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border shrink-0">
        <button onClick={onBack} className="text-text-dim hover:text-white transition-colors">
          <ArrowLeft className="size-4" />
        </button>
        <div className="w-8 h-8 rounded-full bg-gold/20 flex items-center justify-center shrink-0">
          <span className="text-xs font-bold text-gold">{partner.username[0].toUpperCase()}</span>
        </div>
        <p className="text-sm font-semibold text-white">@{partner.username}</p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2 min-h-0">
        {loading ? (
          <p className="text-text-dim text-sm text-center py-8">Chargement…</p>
        ) : convMessages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-2 text-center">
            <MessageCircle className="size-8 text-text-dim" />
            <p className="text-text-dim text-sm">Aucun message. Dis bonjour !</p>
          </div>
        ) : (
          convMessages.map((msg) => {
            const day = formatDay(msg.created_at)
            const showDay = day !== lastDay
            lastDay = day
            return (
              <div key={msg.id}>
                {showDay && (
                  <div className="flex items-center gap-2 my-2">
                    <div className="flex-1 h-px bg-border" />
                    <span className="text-[10px] text-text-dim uppercase tracking-wide">{day}</span>
                    <div className="flex-1 h-px bg-border" />
                  </div>
                )}
                <MessageBubble msg={msg} isMe={msg.sender.id === user?.id} />
              </div>
            )
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSend} className="flex items-center gap-2 px-4 py-3 border-t border-border shrink-0">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Écrire un message…"
          className="flex-1 bg-surface-2 border border-border rounded-xl px-3 py-2 text-sm text-white placeholder:text-text-dim focus:border-gold focus:outline-none transition-colors"
        />
        <button
          type="submit"
          disabled={!input.trim()}
          className="w-9 h-9 rounded-xl bg-gold flex items-center justify-center text-background hover:bg-gold/80 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
        >
          <Send className="size-4" />
        </button>
      </form>
    </div>
  )
}

// ── Liste des conversations ───────────────────────────────────────────────────
function ConversationsList({ onSelect }) {
  const { authFetch }             = useAuth()
  const { activeConversation }    = useChat()
  const [conversations, setConversations] = useState([])
  const [loading, setLoading]     = useState(true)

  useEffect(() => {
    chatService.getConversations(authFetch)
      .then(setConversations)
      .finally(() => setLoading(false))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Si une conversation est pré-selectionnée à l'ouverture, l'afficher directement
  useEffect(() => {
    if (activeConversation) onSelect(activeConversation)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-border shrink-0">
        <p className="text-sm font-semibold text-white">Messages</p>
      </div>

      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <p className="text-text-dim text-sm text-center py-8">Chargement…</p>
        ) : conversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-2 text-center p-6">
            <MessageCircle className="size-10 text-text-dim" />
            <p className="text-white font-semibold text-sm">Aucune conversation</p>
            <p className="text-text-dim text-xs">Clique sur le profil d'un joueur pour lui écrire.</p>
          </div>
        ) : (
          conversations.map(({ user, lastMessage, unread }) => (
            <button
              key={user.id}
              onClick={() => onSelect(user)}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-surface-2 transition-colors border-b border-border/50 text-left"
            >
              <div className="relative shrink-0">
                <div className="w-9 h-9 rounded-full bg-gold/20 flex items-center justify-center">
                  <span className="text-sm font-bold text-gold">{user.username[0].toUpperCase()}</span>
                </div>
                {unread > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-gold rounded-full text-[10px] font-bold text-background flex items-center justify-center">
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white truncate">@{user.username}</p>
                <p className="text-xs text-text-dim truncate">{lastMessage.content}</p>
              </div>
              <span className="text-[10px] text-text-dim shrink-0">{formatTime(lastMessage.created_at)}</span>
            </button>
          ))
        )}
      </div>
    </div>
  )
}

// ── ChatDrawer principal ──────────────────────────────────────────────────────
export default function ChatDrawer() {
  const { isOpen, closeChat } = useChat()
  const [partner, setPartner] = useState(null)

  function handleSelect(user) {
    setPartner(user)
  }

  function handleBack() {
    setPartner(null)
  }

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 z-40"
        onClick={closeChat}
        aria-hidden="true"
      />

      {/* Drawer */}
      <div className="fixed right-0 top-0 bottom-0 w-80 bg-surface border-l border-border z-50 flex flex-col shadow-2xl">
        {/* Close button */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
          <p className="text-xs font-semibold text-text-dim uppercase tracking-wide">Chat</p>
          <button onClick={closeChat} className="text-text-dim hover:text-white transition-colors">
            <X className="size-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0">
          {partner ? (
            <ConversationView partner={partner} onBack={handleBack} />
          ) : (
            <ConversationsList onSelect={handleSelect} />
          )}
        </div>
      </div>
    </>
  )
}
