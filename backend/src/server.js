// backend/server.js
import 'dotenv/config'
import { createServer } from 'http'
import { Server } from 'socket.io'
import jwt from 'jsonwebtoken'
import app from './app.js'
import { registerChatHandlers } from './sockets/chat.socket.js'
import { registerDraftHandlers } from './sockets/draft.socket.js'

const PORT = process.env.PORT || 3000

const ALLOWED_ORIGINS = process.env.FRONTEND_URL
  ? [process.env.FRONTEND_URL]
  : ['http://localhost:5173', 'http://localhost:5174']

const httpServer = createServer(app)

const io = new Server(httpServer, {
  cors: { origin: ALLOWED_ORIGINS, credentials: true },
})

// Middleware JWT pour Socket.io
io.use((socket, next) => {
  const token = socket.handshake.auth?.token
  if (!token) return next(new Error('Non authentifié'))
  try {
    socket.user = jwt.verify(token, process.env.JWT_SECRET)
    next()
  } catch {
    next(new Error('Token invalide'))
  }
})

io.on('connection', (socket) => {
  socket.join(`user:${socket.user.id}`)
  registerChatHandlers(io, socket)
  registerDraftHandlers(io, socket)
  socket.on('disconnect', () => {
    socket.leave(`user:${socket.user.id}`)
  })
})

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on port ${PORT}`)
})
