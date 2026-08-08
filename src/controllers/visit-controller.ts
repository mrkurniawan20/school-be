import { Request, Response } from 'express';
import { prisma } from '../prisma/client';

export async function recordVisit(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0);
    const todayEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);
    const alreadyVisit = await prisma.visit.findFirst({
      where: { memberId: id, visitedAt: { gte: todayStart, lte: todayEnd } },
    });
    if (alreadyVisit) {
      res.status(200).json({ alreadyVisit });
    } else {
      const visit = await prisma.visit.create({ data: { memberId: id } });
      res.status(201).json(visit);
    }
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
}

export async function getVisitLog(req: Request, res: Response) {
  try {
    const { date } = req.query;
    const selectedDate = date ? new Date(date as string) : new Date();
    const start = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate(), 0, 0, 0);
    const end = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate(), 23, 59, 59);
    const visits = await prisma.visit.findMany({
      where: { visitedAt: { gte: start, lte: end } },
      orderBy: { visitedAt: 'desc' },
      include: { member: { select: { name: true } } },
    });
    res.status(200).json(visits);
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
}
