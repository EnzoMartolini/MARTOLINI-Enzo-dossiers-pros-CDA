import { saveMessageService, markConversationReadService } from '../services/chat.service.js'

export function registerChatHandlers(io, socket) {
  const userId = socket.user.id

  socket.on('sendMessage', async ({ receiverId, content }) => {
    if (!receiverId || !content?.trim()) return
    try {
      const message = await saveMessageService({ senderId: userId, receiverId, content })
      io.to(`user:${receiverId}`).emit('newMessage', message)
      socket.emit('messageSent', message)
    } catch (err) {
      socket.emit('chatError', { message: err.message })
    }
  })

  socket.on('markRead', async ({ senderId }) => {
    if (!senderId) return
    try {
      await markConversationReadService({ userId, senderId })
      socket.emit('markedRead', { senderId })
    } catch {}
  })
}
