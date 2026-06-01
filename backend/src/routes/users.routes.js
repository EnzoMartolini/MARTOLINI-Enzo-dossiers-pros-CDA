import { Router } from 'express'
import { createUser, deleteUser, getUserById, getUsers, updateUser } from '../controllers/user.controller.js'

const usersRoutes = Router()

usersRoutes.post('/', createUser)
usersRoutes.get('/:id', getUserById)
usersRoutes.get('/', getUsers)
usersRoutes.patch('/:id', updateUser)
usersRoutes.delete('/:id', deleteUser)

export default usersRoutes