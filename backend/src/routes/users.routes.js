import { Router } from 'express'
import { auth } from '../middlewares/auth.js'
import { createUser, deleteUser, getUserById, getUsers, updateUser } from '../controllers/user.controller.js'

const usersRoutes = Router()

usersRoutes.get('/:id', getUserById)
usersRoutes.get('/', getUsers)
usersRoutes.post('/', auth, createUser)
usersRoutes.patch('/:id', auth, updateUser)
usersRoutes.delete('/:id', auth, deleteUser)

export default usersRoutes
