import express from 'express'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import authRoutes from './routes/auth.routes.js'
import usersRoutes from './routes/users.routes.js'
import profilPlayerLeagueOfLegendRoutes from './routes/profilPlayerLeagueOfLegend.routes.js'
import teamRoutes from './routes/team.routes.js'
import tournamentRoutes from './routes/tournament.routes.js'
import rosterRoutes from './routes/roster.routes.js'
import matchRoutes from './routes/match.routes.js'
import requestRoutes from './routes/request.routes.js'
import registrationRoutes from './routes/registration.routes.js'
import gamesRoutes from './routes/games.routes.js'
import pickBanRoutes from './routes/pickBan.routes.js'
import { auth } from './middlewares/auth.js'
import devRoutes from './routes/dev.routes.js'

const app = express()

app.use(cors({
  origin: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  credentials: true,
}))
app.use(express.json())
app.use(cookieParser())

app.get('/health', (req, res) => {
  res.json({ status: 'ok' })
})

if (process.env.NODE_ENV === 'development') {
  app.use('/api/dev', devRoutes)
}

app.use('/api/auth', authRoutes)
app.use('/api/users', usersRoutes)
app.use('/api/profilPlayerLeagueOfLegend', profilPlayerLeagueOfLegendRoutes)
app.use('/api/teams', teamRoutes)
app.use('/api/tournaments', tournamentRoutes)
app.use('/api/tournaments/:id/registration', auth, registrationRoutes)
app.use('/api/teams/:id/rosters', auth, rosterRoutes)
app.use('/api/matches', matchRoutes)
app.use('/api/games', gamesRoutes)
app.use('/api/games/:gameId', pickBanRoutes)
app.use('/api/request', auth, requestRoutes)

export default app
