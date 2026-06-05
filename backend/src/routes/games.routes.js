import { Router } from 'express'
import { deleteGameService, getGameByIdService, submitGameResultService } from '../services/games.service.js'

const gamesRoutes = Router()

gamesRoutes.get('/:id', getGameByIdService)
gamesRoutes.patch('/:id', submitGameResultService)
gamesRoutes.patch('/:id', deleteGameService)

export default gamesRoutes
