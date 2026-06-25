import { Router } from 'express'
import { auth } from '../middlewares/auth.js'
import { deleteGameService, getGameByIdService, submitGameResultService } from '../services/games.service.js'

const gamesRoutes = Router()

gamesRoutes.get('/:id', getGameByIdService)
gamesRoutes.patch('/:id', auth, submitGameResultService)
gamesRoutes.patch('/:id', auth, deleteGameService)

export default gamesRoutes
