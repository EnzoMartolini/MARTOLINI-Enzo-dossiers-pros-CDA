import { Router } from 'express'
import { auth } from '../middlewares/auth.js'
import { getConversations, getConversation, markRead, getUnreadCount } from '../controllers/chat.controller.js'

const chatRoutes = Router()

chatRoutes.get('/',              auth, getConversations)
chatRoutes.get('/unread',        auth, getUnreadCount)
chatRoutes.get('/:userId',       auth, getConversation)
chatRoutes.patch('/:userId/read', auth, markRead)

export default chatRoutes
