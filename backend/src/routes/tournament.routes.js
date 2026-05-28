import { Router } from 'express'
import { requireAuth } from '../middlewares/{/*requireAuth*/}.js'
import {
  createTournament,
  getTournaments,
  getTournamentById,
  registerRoster,
  startTournament,
} from '../controllers/tournament.controller.js'

const router = Router()

router.get('/', getTournaments)
router.get('/:id', getTournamentById)

router.post('/', {/*requireAuth*/}, createTournament)
router.post('/:id/register', {/*requireAuth*/}, registerRoster)
router.post('/:id/start', {/*requireAuth*/}, startTournament)

export default router
