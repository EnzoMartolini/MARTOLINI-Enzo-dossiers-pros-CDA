import { Router } from 'express'
import { createUser, deleteUser, findUser, listUser, updateUser } from '../controllers/user.controller.js'

const usersRoutes = Router()

usersRoutes.post('/', createUser)
usersRoutes.get('/', findUser)
usersRoutes.get('/list', listUser)
usersRoutes.patch('/:id', updateUser)
usersRoutes.delete('/:id', deleteUser)

export default usersRoutes