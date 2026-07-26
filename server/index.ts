import express from 'express';
import cors from 'cors';
import tasksRouter from './routes/tasks.js';
import { ApiStatusResponse } from './types.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Logging middleware
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// API Routes
app.use('/api/tasks', tasksRouter);

// Health check endpoint
app.get('/api/health', (_req, res) => {
  const status: ApiStatusResponse = {
    status: 'online',
    serverTime: new Date().toISOString(),
    version: '1.0.0-mvp',
    memoryUsageMb: Math.round(process.memoryUsage().heapUsed / 1024 / 1024 * 100) / 100,
    activeTasksCount: 4
  };
  res.json({ success: true, data: status });
});

app.listen(PORT, () => {
  console.log(`⚡ [server]: TS Backend is running at http://localhost:${PORT}`);
});
