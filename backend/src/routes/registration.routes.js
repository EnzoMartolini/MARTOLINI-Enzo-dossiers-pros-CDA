import { Router } from 'express'
import {
  getRegistration,
  registerRoster,
  updateRegistration,
  cancelRegistration,
} from '../controllers/registration.controller.js'
import { requireAuth } from '../middlewares/requireAuth.js'

const registrationRoutes = Router({ mergeParams: true })

registrationRoutes.get('/', requireAuth, getRegistration)
registrationRoutes.post('/', requireAuth, registerRoster)
registrationRoutes.patch('/', requireAuth, updateRegistration)
registrationRoutes.delete('/', requireAuth, cancelRegistration)

export default registrationRoutes