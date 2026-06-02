import { Router } from 'express'
import {
  joinRequest,
  invitePlayer,
  handleRequest,
  cancelRequest,
} from '../controllers/request.controller.js'

const requestRoutes = Router()

requestRoutes.post('/:id/requests', joinRequest)
requestRoutes.post('/:id/invites', invitePlayer)
requestRoutes.patch('/:id/requests/:requestId', handleRequest)
requestRoutes.delete('/requests/:requestId', cancelRequest)

export default requestRoutes