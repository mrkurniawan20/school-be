import express from 'express';
import cors from 'cors';
import { router } from './routers/router';
import { prisma } from './prisma/client';

const app = express();
const PORT = 3451;

app.use(express.json());
app.use(cors({
  origin: ['http://localhost:5174', 'http://localhost:5173', 'https://school-fe-hazel.vercel.app/' ],
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

app.use('/api', router);

process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit(0);
});

app.listen(PORT, () => {
  console.log(`Unindra Gym server running on port ${PORT}`);
});

export default app;
