import { Router } from 'express'
import { requireAuth } from '../middlewares/requireAuth.js'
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
router.post('/',  createTeam)
router.post('/:id/requests',  joinRequest)
router.post('/:id/invites',  invitePlayer)
router.patch('/:id/requests/:requestId',  handleRequest)
router.delete('/requests/:requestId',  cancelRequest)
router.delete('/:id/members/:username',  kickMember)
router.patch('/:id/captain',  transferOwner)

export default router
