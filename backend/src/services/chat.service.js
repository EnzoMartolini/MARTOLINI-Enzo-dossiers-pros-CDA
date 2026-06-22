import { prisma } from '../../prisma/prisma.js'
import { redis } from '../lib/redis.js'

const UNREAD_KEY = (userId, senderId) => `chat:unread:${userId}:${senderId}`

// ── Enregistrer un message ────────────────────────────────────────────────────

export const saveMessageService = async ({ senderId, receiverId, content }) => {
  if (!content?.trim()) throw Object.assign(new Error('Message vide'), { status: 400 })

  const receiver = await prisma.user.findUnique({ where: { id: receiverId } })
  if (!receiver) throw Object.assign(new Error('Destinataire introuvable'), { status: 404 })

  const message = await prisma.message.create({
    data: { sender_id: senderId, receiver_id: receiverId, content: content.trim() },
    include: {
      sender:   { select: { id: true, username: true } },
      receiver: { select: { id: true, username: true } },
    },
  })

  await redis.incr(UNREAD_KEY(receiverId, senderId))

  return message
}

// ── Historique d'une conversation ─────────────────────────────────────────────

export const getConversationService = async ({ userId, otherUserId, limit = 50 }) => {
  return prisma.message.findMany({
    where: {
      OR: [
        { sender_id: userId,      receiver_id: otherUserId },
        { sender_id: otherUserId, receiver_id: userId      },
      ],
    },
    include: { sender: { select: { id: true, username: true } } },
    orderBy: { created_at: 'asc' },
    take: limit,
  })
}

// ── Liste des conversations (derniers messages) ───────────────────────────────

export const getConversationsListService = async ({ userId }) => {
  const [sent, received] = await Promise.all([
    prisma.message.findMany({
      where:    { sender_id: userId },
      distinct: ['receiver_id'],
      orderBy:  { created_at: 'desc' },
      include:  { receiver: { select: { id: true, username: true } } },
    }),
    prisma.message.findMany({
      where:    { receiver_id: userId },
      distinct: ['sender_id'],
      orderBy:  { created_at: 'desc' },
      include:  { sender: { select: { id: true, username: true } } },
    }),
  ])

  const partners = new Map()

  for (const m of sent) {
    partners.set(m.receiver_id, { user: m.receiver, lastMessage: m })
  }
  for (const m of received) {
    const existing = partners.get(m.sender_id)
    if (!existing || m.created_at > existing.lastMessage.created_at) {
      partners.set(m.sender_id, { user: m.sender, lastMessage: m })
    }
  }

  const result = []
  for (const [partnerId, data] of partners) {
    const raw = await redis.get(UNREAD_KEY(userId, partnerId))
    result.push({ ...data, unread: parseInt(raw ?? '0') })
  }

  return result.sort((a, b) =>
    new Date(b.lastMessage.created_at) - new Date(a.lastMessage.created_at)
  )
}

// ── Marquer une conversation comme lue ───────────────────────────────────────

export const markConversationReadService = async ({ userId, senderId }) => {
  await prisma.message.updateMany({
    where: { sender_id: senderId, receiver_id: userId, read: false },
    data:  { read: true },
  })
  await redis.del(UNREAD_KEY(userId, senderId))
}

// ── Total des messages non lus ────────────────────────────────────────────────

export const getTotalUnreadService = async ({ userId }) => {
  const keys = await redis.keys(`chat:unread:${userId}:*`)
  if (!keys.length) return 0
  const values = await redis.mget(...keys)
  return values.reduce((sum, v) => sum + parseInt(v ?? '0'), 0)
}
