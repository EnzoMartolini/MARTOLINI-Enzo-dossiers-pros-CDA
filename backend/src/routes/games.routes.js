import { Router } from 'express'
import { auth } from '../middlewares/auth.js'
import { requireAdmin } from '../middlewares/requireAuth.js'
import { getGameById, submitGameResult, deleteGame } from '../controllers/games.controller.js'

const gamesRoutes = Router()

gamesRoutes.get('/:id', getGameById)
gamesRoutes.patch('/:id', auth, submitGameResult)
gamesRoutes.delete('/:id', auth, requireAdmin, deleteGame)

export default gamesRoutes
