import express from 'express'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import swaggerUi from 'swagger-ui-express'
import authRoutes from './routes/auth.routes.js'
import usersRoutes from './routes/users.routes.js'
import profilPlayerLeagueOfLegendRoutes from './routes/profilPlayerLeagueOfLegend.routes.js'
import teamRoutes from './routes/team.routes.js'
import tournamentRoutes from './routes/tournament.routes.js'
import registrationRoutes from './routes/registration.routes.js'
import rosterRoutes from './routes/roster.routes.js'
import matchRoutes from './routes/match.routes.js'
import requestRoutes from './routes/request.routes.js'
import riotRoutes from './routes/riot.routes.js'
import chatRoutes from './routes/chat.routes.js'
import { swaggerSpec } from './config/swagger.js'
import registrationRoutes from './routes/registration.routes.js'
import gamesRoutes from './routes/games.routes.js'
import { generateNextRound } from './controllers/match.controller.js'
import { mockAuth } from './middlewares/mockAuth.js'

const app = express()

const ALLOWED_ORIGINS = process.env.FRONTEND_URL
  ? [process.env.FRONTEND_URL]
  : ['http://localhost:5173', 'http://localhost:5174']

app.use(cors({
  origin: (origin, cb) => {
    if (!origin || ALLOWED_ORIGINS.includes(origin)) return cb(null, true)
    cb(new Error(`CORS: origin ${origin} non autorisé`))
  },
  credentials: true,
}))
app.use(express.json())
app.use(cookieParser())

app.get('/health', (req, res) => {
  res.json({ status: 'ok' })
})

app.use('/api-docs', ...swaggerUi.serve, swaggerUi.setup(swaggerSpec))
app.get('/api-docs.json', (req, res) => res.json(swaggerSpec))

app.use('/api/auth', authRoutes)
app.use('/api/users', usersRoutes)
app.use('/api/profilPlayerLeagueOfLegend', profilPlayerLeagueOfLegendRoutes)
app.use('/api/teams', teamRoutes)
app.use('/api/tournaments', tournamentRoutes)
app.use('/api/tournaments/:id/registration', registrationRoutes)
app.use('/api/tournaments/:id/registration', registrationRoutes)
app.use('/api/teams/:id/rosters', rosterRoutes)
app.use('/api/matches', matchRoutes)
app.use('/api/games', gamesRoutes)
app.use('/api/request', requestRoutes)
app.use('/api/riot', riotRoutes)
app.use('/api/chat', chatRoutes)

export default app