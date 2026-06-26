import { createUserService, getUsersService, updateUserService, deleteUserService, getUserByIdService } from '../services/users.service.js';

export const createUser = async (req, res) => {
  try {
    const user = await createUserService(req.body)
    res.status(201).json(user)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const getUserById = async (req, res) => {
  try {
    const user = await getUserByIdService({ id: parseInt(req.params.id) })
    res.status(200).json(user)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const getUsers = async (req, res) => {
  try {
    const { page, limit, ...search } = req.query
    const { users, total } = await getUsersService({ search, page: parseInt(page) || 1, limit: parseInt(limit) || 20 })
    res.status(200).json({ users, total })
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const updateUser = async (req, res) => {
  try {
    const user = await updateUserService({
      id: parseInt(req.params.id),
      data: req.body,
      userId: req.user.id,
      userRole: req.user.role,
    })
    res.status(200).json(user)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const deleteUser = async (req, res) => {
  try {
    await deleteUserService({
      id: parseInt(req.params.id),
      userId: req.user.id,
      userRole: req.user.role,
    })
    res.status(204).send()
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}