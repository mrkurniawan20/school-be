import express from 'express';
import cors from 'cors';
import { router } from './routers/router';
import { prisma } from './prisma/client';
import { globalLimiter, mutationLimiter } from './middlewares/rate-limit-middleware';

const app = express();
const PORT = 3451;

// Trust reverse proxy if running behind public proxies like Vercel/Render/Nginx/Cloudflare
app.set('trust proxy', 1);

app.use(express.json());
app.use(cors({
  origin: ['http://localhost:5174', 'http://localhost:5173', 'https://school-fe-hazel.vercel.app' ],
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

// Apply global rate limiting on all API routes
app.use('/api', globalLimiter);

// Apply strict rate limit specifically for POST, PATCH, DELETE operations
app.use('/api', (req, res, next) => {
  if (['POST', 'PATCH', 'DELETE', 'PUT'].includes(req.method)) {
    return mutationLimiter(req, res, next);
  }
  next();
});

app.use('/api', router);

process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit(0);
});

app.listen(PORT, () => {
  console.log(`Unindra Gym server running on port ${PORT}`);
});

export default app;
