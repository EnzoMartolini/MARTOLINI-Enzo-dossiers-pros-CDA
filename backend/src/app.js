// backend/src/app.js
import express from 'express';
import usersRoutes from './routes/users.routes.js';
import profilPlayerLeagueOfLegendRoutes from './routes/profilPlayerLeagueOfLegend.routes.js';

const app = express();

app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/users', usersRoutes);
app.use('/api/profilPlayerLeagueOfLegend', profilPlayerLeagueOfLegendRoutes);

export default app;