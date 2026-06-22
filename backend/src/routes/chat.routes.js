import { Router } from 'express'
import { requireAuth } from '../middlewares/requireAuth.js'
import { getConversations, getConversation, markRead, getUnreadCount } from '../controllers/chat.controller.js'

const chatRoutes = Router()

chatRoutes.get('/',              requireAuth, getConversations)
chatRoutes.get('/unread',        requireAuth, getUnreadCount)
chatRoutes.get('/:userId',       requireAuth, getConversation)
chatRoutes.patch('/:userId/read', requireAuth, markRead)

export default chatRoutes
