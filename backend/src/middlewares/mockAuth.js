import jwt from 'jsonwebtoken'

// Si un Bearer token est présent → on le valide (comportement réel)
// Sinon → fallback sur les headers x-user-id / x-user-role pour Postman
export const mockAuth = (req, res, next) => {
  const authHeader = req.headers.authorization
  if (authHeader?.startsWith('Bearer ')) {
    try {
      req.user = jwt.verify(authHeader.slice(7), process.env.JWT_SECRET)
      return next()
    } catch {
      return res.status(401).json({ message: 'Token invalide ou expiré' })
    }
  }

  const id = req.headers['x-user-id']
  const role = req.headers['x-user-role']
  if (!id || !role) return res.status(401).json({ message: 'Non authentifié' })

  req.user = { id: parseInt(id), role }
  next()
}