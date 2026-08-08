import { Request, Response } from 'express';
import { prisma } from '../prisma/client';

export async function getAllPayment(req: Request, res: Response) {
  try {
    const { date } = req.query;
    const selectedDate = date ? new Date(date as string) : new Date();
    const start = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate(), 0, 0, 0);
    const end = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate(), 23, 59, 59);
    const monthStart = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1, 0, 0, 0);
    const monthEnd = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 0, 23, 59, 59);
    const [payments, dailySum, monthlySum] = await Promise.all([
      prisma.payment.findMany({
        where: { paymentAt: { gte: start, lte: end } },
        orderBy: { paymentAt: 'desc' },
        include: { member: { select: { name: true } } },
      }),
      prisma.payment.aggregate({
        where: { paymentAt: { gte: start, lte: end } },
        _sum: { amount: true },
      }),
      prisma.payment.aggregate({
        where: { paymentAt: { gte: monthStart, lte: monthEnd } },
        _sum: { amount: true },
      }),
    ]);
    res.status(200).json({ payments, dailySum: dailySum._sum.amount ?? 0, monthlySum: monthlySum._sum.amount ?? 0 });
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
}
