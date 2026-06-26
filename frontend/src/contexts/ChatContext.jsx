import { createContext, useContext, useState, useEffect, useCallback, useRef } from "react"
import { io } from "socket.io-client"
import { useAuth } from "./AuthContext"

const ChatContext = createContext(null)

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000"

export function ChatProvider({ children }) {
  const { user, accessToken } = useAuth()
  const socketRef               = useRef(null)
  const [connected, setConnected]               = useState(false)
  const [totalUnread, setTotalUnread]           = useState(0)
  const [isOpen, setIsOpen]                     = useState(false)
  const [activeConversation, setActiveConversation] = useState(null)
  // messages[userId] = Message[]
  const [messages, setMessages]                 = useState({})

  useEffect(() => {
    if (!user || !accessToken) {
      socketRef.current?.disconnect()
      socketRef.current = null
      setConnected(false)
      return
    }

    const s = io(API_URL, { auth: { token: accessToken }, autoConnect: true })

    s.on('connect',    () => setConnected(true))
    s.on('disconnect', () => setConnected(false))

    s.on('newMessage', (msg) => {
      const senderId = msg.sender.id
      setMessages((prev) => ({
        ...prev,
        [senderId]: [...(prev[senderId] ?? []), msg],
      }))
      setTotalUnread((n) => n + 1)
    })

    s.on('messageSent', (msg) => {
      const receiverId = msg.receiver.id
      setMessages((prev) => ({
        ...prev,
        [receiverId]: [...(prev[receiverId] ?? []), msg],
      }))
    })

    socketRef.current = s

    // Charger le total non lu initial
    fetch(`${API_URL}/api/chat/unread`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      credentials: 'include',
    })
      .then((r) => r.json())
      .then((d) => setTotalUnread(d.total ?? 0))
      .catch(() => {})

    return () => { s.disconnect(); socketRef.current = null }
  }, [user?.id, accessToken]) // eslint-disable-line react-hooks/exhaustive-deps

  const openChat = useCallback((targetUser = null) => {
    setActiveConversation(targetUser)
    setIsOpen(true)
  }, [])

  const closeChat = useCallback(() => {
    setIsOpen(false)
    setActiveConversation(null)
  }, [])

  const sendMessage = useCallback((receiverId, content) => {
    socketRef.current?.emit('sendMessage', { receiverId, content })
  }, [])

  const markRead = useCallback((senderId) => {
    socketRef.current?.emit('markRead', { senderId })
    setTotalUnread((n) => Math.max(0, n - 1))
  }, [])

  const loadMessages = useCallback((userId, msgs) => {
    setMessages((prev) => ({ ...prev, [userId]: msgs }))
  }, [])

  return (
    <ChatContext.Provider value={{
      connected, totalUnread, isOpen, activeConversation,
      messages, openChat, closeChat, sendMessage, markRead, loadMessages,
    }}>
      {children}
    </ChatContext.Provider>
  )
}

export function useChat() {
  const ctx = useContext(ChatContext)
  if (!ctx) throw new Error("useChat must be used inside <ChatProvider>")
  return ctx
}
