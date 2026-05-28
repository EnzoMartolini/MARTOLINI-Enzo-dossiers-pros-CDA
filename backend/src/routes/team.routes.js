import { Router } from 'express'
import { requireAuth } from '../middlewares/{/*requireAuth*/}.js'
import {
  createTeam,
  getTeams,
  getTeamById,
  joinRequest,
  invitePlayer,
  handleRequest,
  cancelRequest,
  kickMember,
  transferOwner,
} from '../controllers/team.controller.js'

const router = Router()

// Routes publiques
router.get('/', getTeams)
router.get('/:id', getTeamById)

// Routes protégées
router.post('/', {/*requireAuth*/}, createTeam)
router.post('/:id/requests', {/*requireAuth*/}, joinRequest)
router.post('/:id/invites', {/*requireAuth*/}, invitePlayer)
router.patch('/:id/requests/:requestId', {/*requireAuth*/}, handleRequest)
router.delete('/requests/:requestId', {/*requireAuth*/}, cancelRequest)
router.delete('/:id/members/:username', {/*requireAuth*/}, kickMember)
router.patch('/:id/captain', {/*requireAuth*/}, transferOwner)

export default router
