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

app.use('/api/auth', authRoutes)
app.use('/api/users', usersRoutes)
app.use('/api/profilPlayerLeagueOfLegend', profilPlayerLeagueOfLegendRoutes)
app.use('/api/teams', teamRoutes)
app.use('/api/tournaments', tournamentRoutes)
app.use('/api/tournaments/:id/registration', registrationRoutes)
app.use('/api/teams/:id/rosters', rosterRoutes)
app.use('/api/matches', matchRoutes)
app.use('/api/request', requestRoutes)

export default app
