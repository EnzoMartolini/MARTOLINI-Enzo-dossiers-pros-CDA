import jwt from 'jsonwebtoken'

export const requireAuth = (req, res, next) => {
  const auth = req.headers.authorization
  if (!auth?.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Non authentifié' })
  }

  try {
    req.user = jwt.verify(auth.slice(7), process.env.JWT_SECRET)
    next()
  } catch {
    res.status(401).json({ message: 'Token invalide ou expiré' })
  }
}

export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'Accès interdit' })
  }
  next()
}


export const requireAdmin = (req, res, next) => {
    if (req.user.role !== 'ADMIN' ) {
    return res.status(403).json({ message: 'Accès interdit' })
  }
  next()
}