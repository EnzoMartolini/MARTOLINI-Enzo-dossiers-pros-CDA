import { Router } from 'express'
import {
  getRegistration,
  registerRoster,
  updateRegistration,
  cancelRegistration,
} from '../controllers/registration.controller.js'

const registrationRoutes = Router({ mergeParams: true })

registrationRoutes.get('/', getRegistration)
registrationRoutes.post('/', registerRoster)
registrationRoutes.patch('/', updateRegistration)
registrationRoutes.delete('/', cancelRegistration)

export default registrationRoutes