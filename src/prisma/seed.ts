import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const dummyMembers = [
  { name: 'Budi Santoso', phone: '081234567801' },
  { name: 'Siti Rahayu', phone: '081234567802' },
  { name: 'Agus Wijaya', phone: '081234567803' },
  { name: 'Dewi Lestari', phone: '081234567804' },
  { name: 'Eko Prasetyo', phone: '081234567805' },
  { name: 'Fitri Handayani', phone: '081234567806' },
  { name: 'Hendra Kusuma', phone: '081234567807' },
  { name: 'Indah Permata', phone: '081234567808' },
  { name: 'Joko Susilo', phone: '081234567809' },
  { name: 'Kartika Sari', phone: '081234567810' },
];

async function main() {
  const adminHashed = await bcrypt.hash('admin123', 10);
  const adminExpire = new Date();
  adminExpire.setFullYear(adminExpire.getFullYear() + 10);

  await prisma.member.upsert({
    where: { memberId: 1 },
    update: {},
    create: {
      memberId: 1,
      name: 'admin',
      password: adminHashed,
      phone: '08000000000',
      category: 'REGULAR',
      expireDate: adminExpire,
      role: 'ADMIN',
    },
  });

  const memberPassword = await bcrypt.hash('member123', 10);

  for (let i = 0; i < dummyMembers.length; i++) {
    const memberId = i + 2;
    const { name, phone } = dummyMembers[i];

    const expireDate = new Date();
    expireDate.setMonth(expireDate.getMonth() + 1);

    await prisma.member.upsert({
      where: { memberId },
      update: {},
      create: {
        memberId,
        name,
        password: memberPassword,
        phone,
        category: 'REGULAR',
        expireDate,
        status: 'ACTIVE',
      },
    });

    await prisma.payment.create({
      data: {
        amount: 210000,
        name: 'Member Baru',
        method: 'CASH',
        memberId,
      },
    });
  }

  console.log('Seed completed: 1 admin + 10 dummy members (password: member123)');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
