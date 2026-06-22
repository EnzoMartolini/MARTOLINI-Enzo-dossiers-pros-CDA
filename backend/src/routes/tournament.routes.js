import { Router } from 'express'
import {
  createTournament,
  getTournaments,
  getTournamentById,
  updateTournament,
  deleteTournament,
  startTournament,
} from '../controllers/tournament.controller.js'
import { validate } from '../middlewares/validate.js'
import { createTournamentSchema } from '../schemas/tournament.schema.js'
import { requireAuth } from '../middlewares/requireAuth.js'

const tournamentRoutes = Router()

tournamentRoutes.get('/', getTournaments)
tournamentRoutes.get('/:id', getTournamentById)
tournamentRoutes.post('/', requireAuth, validate(createTournamentSchema), createTournament)
tournamentRoutes.patch('/:id', requireAuth, updateTournament)
tournamentRoutes.delete('/:id', requireAuth, deleteTournament)
tournamentRoutes.post('/:id/start', requireAuth, startTournament)

export default tournamentRoutes