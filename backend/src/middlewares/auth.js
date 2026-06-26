import { mockAuth } from './mockAuth.js'
import { requireAuth } from './requireAuth.js'

export const auth = (process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test') ? mockAuth : requireAuth
