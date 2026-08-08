import { prisma } from '../prisma/client';

export async function syncStatus(memberId: number): Promise<void> {
  const member = await prisma.member.findUnique({
    where: { memberId },
    select: { expireDate: true, status: true },
  });
  if (!member) return;

  const now = new Date();
  const warningThreshold = new Date();
  warningThreshold.setDate(warningThreshold.getDate() + 7);

  let newStatus: 'ACTIVE' | 'WARNING' | 'INACTIVE';
  if (member.expireDate < now) {
    newStatus = 'INACTIVE';
  } else if (member.expireDate < warningThreshold) {
    newStatus = 'WARNING';
  } else {
    newStatus = 'ACTIVE';
  }

  if (member.status !== newStatus) {
    await prisma.member.update({
      where: { memberId },
      data: { status: newStatus },
    });
  }
}

export async function syncAllStatus(): Promise<void> {
  const members = await prisma.member.findMany({
    select: { memberId: true },
    where: { role: 'MEMBER' },
  });
  await Promise.all(members.map((m) => syncStatus(m.memberId)));
}
