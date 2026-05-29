import { createUserService, findUserService, updateUserService, deleteUserService, listUserService } from '../services/users.service.js';

export const createUser = async (req, res) => {
  try {
    const user = await createUserService(req.body);
    res.status(201).json(user);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const findUser = async (req, res) => {
  try {
    const user = await findUserService(req.body);
    res.status(200).json(user);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const updateUser = async (req, res) => {
  try {
    const user = await updateUserService({
      userId: parseInt(req.params.id),
      data: req.body
    });

    res.status(200).json(user);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const user = await deleteUserService ({userId : parseInt(req.params.id)});
    res.status(200).json(user);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const listUser = async (req, res) => {
  try {
    const user = await listUserService ({search: req.query});
    res.status(200).json(user);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};