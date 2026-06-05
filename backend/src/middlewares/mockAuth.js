// src/middlewares/mockAuth.js
export const mockAuth = (req, res, next) => {
  req.user = {
    id: parseInt(req.headers['x-user-id']) ?? 49,
    role: req.headers['x-user-role'] ?? 'PLAYER',
  }
  next()
}