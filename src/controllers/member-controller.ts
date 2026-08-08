import { Request, Response } from 'express';
import { prisma } from '../prisma/client';
import bcrypt from 'bcrypt';
import { signToken } from '../utils/jwt';
import { addMonths } from '../utils/date';
import { PRICING } from '../config/pricing';
import { syncStatus, syncAllStatus } from '../utils/syncStatus';

const SALT_ROUNDS = 10;

export async function loginMember(req: Request, res: Response) {
  try {
    const { id, password } = req.body;
    const userId = Number(id);
    const user = await prisma.member.findUnique({
      where: { memberId: userId },
      select: { password: true, role: true },
    });
    if (!user) {
      res.status(400).json({ message: 'Member tidak ditemukan' });
      return;
    }
    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      res.status(400).json({ message: 'Password salah!' });
      return;
    }
    const token = signToken({ id: userId, role: user.role });
    res.status(200).json({ message: 'Login successfully', loggedInMember: { token, user } });
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
}

export async function addMember(req: Request, res: Response) {
  try {
    const members = await prisma.member.findMany({
      select: { memberId: true },
      orderBy: { memberId: 'asc' },
    });
    const ids = members.map((m) => m.memberId);
    let newId = 1;
    for (let i = 0; i < ids.length; i++) {
      if (ids[i]! > newId) break;
      if (ids[i] === newId) newId++;
    }
    const { name, password, phone, method } = req.body;
    if (!method) {
      res.status(400).json({ message: 'Harap pilih metode pembayaran' });
      return;
    }
    const amount = PRICING.REGULAR;
    const hashed = await bcrypt.hash(password, SALT_ROUNDS);
    const joinDate = new Date();
    const expireDate = addMonths(joinDate, 1);
    const [newMember] = await prisma.$transaction([
      prisma.member.create({
        data: { memberId: newId, name, password: hashed, phone, expireDate, category: 'REGULAR' },
      }),
      prisma.payment.create({
        data: { amount, method, name: 'Member Baru', memberId: newId },
      }),
    ]);
    res.status(201).json({ memberId: newMember.memberId, name: newMember.name });
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
}

export async function getAllMember(req: Request, res: Response) {
  try {
    await syncAllStatus();
    const { status, name } = req.query;
    const filters: any = {};
    if (status === 'active') filters.status = 'ACTIVE';
    if (status === 'inactive') filters.status = 'INACTIVE';
    if (status === 'warning') filters.status = 'WARNING';
    if (name) filters.name = { contains: name as string, mode: 'insensitive' };
    const members = await prisma.member.findMany({
      where: filters,
      select: {
        memberId: true,
        name: true,
        phone: true,
        category: true,
        expireDate: true,
        status: true,
      },
      orderBy: { expireDate: 'desc' },
    });
    res.status(200).json(members);
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
}

export async function getMember(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    await syncStatus(id);
    const member = await prisma.member.findUnique({
      where: { memberId: id },
      select: {
        memberId: true,
        name: true,
        phone: true,
        category: true,
        expireDate: true,
        status: true,
        role: true,
        visit: { select: { visitedAt: true }, orderBy: { visitedAt: 'desc' }, take: 10 },
      },
    });
    res.status(200).json(member);
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
}

export async function editMember(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const { password, phone, name } = req.body;
    const dataToUpdate: Record<string, any> = {};
    if (name) dataToUpdate.name = name;
    if (phone) dataToUpdate.phone = phone;
    if (password) {
      dataToUpdate.password = await bcrypt.hash(password, SALT_ROUNDS);
    }
    const updated = await prisma.member.update({
      where: { memberId: id },
      data: dataToUpdate,
    });
    res.status(200).json({ message: 'Member updated successfully', updated });
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
}

export async function deleteMember(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    await prisma.member.delete({ where: { memberId: id } });
    res.status(200).json({ message: 'Member deleted successfully' });
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
}

export async function extendMember(req: Request, res: Response) {
  try {
    const { id, method } = req.body;
    if (!method) {
      res.status(400).json({ message: 'Harap pilih metode pembayaran' });
      return;
    }
    const user = await prisma.member.findUnique({ where: { memberId: Number(id) } });
    if (!user) {
      res.status(400).json({ message: 'User does not exist' });
      return;
    }
    const now = new Date();
    const baseDate = user.expireDate > now ? user.expireDate : now;
    const monthExtend = addMonths(baseDate, 1);
    const amount = PRICING.REGULAR;
    await prisma.$transaction([
      prisma.member.update({
        where: { memberId: user.memberId },
        data: { expireDate: monthExtend, status: 'ACTIVE' },
      }),
      prisma.payment.create({
        data: { amount, method, name: 'Perpanjang Member', memberId: user.memberId },
      }),
    ]);
    res.status(200).json({ message: 'Member extended successfully' });
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
}

export async function getActiveCount(req: Request, res: Response) {
  try {
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0);
    const todayEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);
    const [activeMember, todayVisitMember] = await Promise.all([
      prisma.member.count({ where: { status: { not: 'INACTIVE' } } }),
      prisma.visit.count({ where: { visitedAt: { gte: todayStart, lte: todayEnd } } }),
    ]);
    res.status(200).json({ activeMember, todayVisitMember });
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
}
