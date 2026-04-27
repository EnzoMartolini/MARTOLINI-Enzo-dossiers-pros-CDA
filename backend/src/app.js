// backend/src/app.js
import express from 'express';
import usersRoutes from './routes/users.routes.js';

const app = express();

app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});
app.use('/api/users', usersRoutes);

export default app;