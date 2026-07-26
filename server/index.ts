import express from 'express';
import cors from 'cors';
import letterRouter from './routes/letter.js';
import { ApiStatusResponse } from './types.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Don't log request bodies — they contain unlock codes.
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

app.use('/api/letter', letterRouter);

app.get('/api/health', (_req, res) => {
  const status: ApiStatusResponse = {
    status: 'online',
    serverTime: new Date().toISOString(),
    version: '1.0.0-mvp',
    memoryUsageMb: Math.round((process.memoryUsage().heapUsed / 1024 / 1024) * 100) / 100,
  };
  res.json({ success: true, data: status });
});

app.listen(PORT, () => {
  console.log(`⚡ [server]: TS Backend is running at http://localhost:${PORT}`);
});
