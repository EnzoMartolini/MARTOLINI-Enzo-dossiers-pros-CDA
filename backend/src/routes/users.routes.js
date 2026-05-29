import { Router } from 'express'
import { createUser, deleteUser, findUser, updateUser } from '../controllers/user.controller.js'

const usersRoutes = Router()

usersRoutes.post('/', createUser)
usersRoutes.get('/', findUser)
// usersRoutes.get('/list', findUser)
usersRoutes.patch('/:id', updateUser)
usersRoutes.delete('/:id', deleteUser)

export default usersRoutes