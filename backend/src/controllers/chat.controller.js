import {
  getConversationService,
  getConversationsListService,
  markConversationReadService,
  getTotalUnreadService,
} from '../services/chat.service.js'

export const getConversations = async (req, res) => {
  try {
    const data = await getConversationsListService({ userId: req.user.id })
    res.json(data)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const getConversation = async (req, res) => {
  try {
    const messages = await getConversationService({
      userId:      req.user.id,
      otherUserId: parseInt(req.params.userId),
    })
    res.json(messages)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const markRead = async (req, res) => {
  try {
    await markConversationReadService({ userId: req.user.id, senderId: parseInt(req.params.userId) })
    res.status(204).send()
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const getUnreadCount = async (req, res) => {
  try {
    const total = await getTotalUnreadService({ userId: req.user.id })
    res.json({ total })
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}
