import { Router } from 'express'
import { requireAuth } from '../middlewares/{/*requireAuth*/}.js'
import { getMatchById, submitGameResult } from '../controllers/match.controller.js'

const router = Router()

router.get('/:id', getMatchById)
router.post('/:id/games', {/*requireAuth*/}, submitGameResult)

export default router
