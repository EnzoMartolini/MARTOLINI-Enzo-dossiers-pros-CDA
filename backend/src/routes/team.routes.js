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
  updateTeam,
  deleteTeam
} from '../controllers/team.controller.js'

const teamRoutes = Router()

// Routes publiques
teamRoutes.get('/', getTeams)
teamRoutes.get('/:id', getTeamById)

// Routes protégées
teamRoutes.post('/',  createTeam)
teamRoutes.patch('/:id', updateTeam)
teamRoutes.delete('/:id', deleteTeam)
teamRoutes.post('/:id/requests',  joinRequest)
teamRoutes.post('/:id/invites',  invitePlayer)
teamRoutes.patch('/:id/requests/:requestId',  handleRequest)
teamRoutes.delete('/requests/:requestId',  cancelRequest)
teamRoutes.delete('/:id/members/:username',  kickMember)
teamRoutes.patch('/:id/captain',  transferOwner)

export default teamRoutes
