import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { prisma } from './config/prisma.js';

async function seed() {
  console.log('Seeding BankSphere AI PostgreSQL demo data...');

  await prisma.auditLog.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.beneficiary.deleteMany();
  await prisma.account.deleteMany();
  await prisma.user.deleteMany();

  const customerPass = await bcrypt.hash('Demo@1234', 12);
  const adminPass = await bcrypt.hash('Admin@1234', 12);

  const aarav = await prisma.user.create({
    data: {
      fullName: 'anshika1179',
      email: 'anshika1179@banksphere.demo',
      passwordHash: customerPass,
      phone: '+91-98000-11001',
      role: 'CUSTOMER',
    },
  });

  const priya = await prisma.user.create({
    data: {
      fullName: 'Priya Nair',
      email: 'priya@banksphere.demo',
      passwordHash: customerPass,
      phone: '+91-98000-11002',
      role: 'CUSTOMER',
    },
  });

  const rohan = await prisma.user.create({
    data: {
      fullName: 'Rohan Verma',
      email: 'rohan@banksphere.demo',
      passwordHash: customerPass,
      phone: '+91-98000-11003',
      role: 'CUSTOMER',
    },
  });

  const admin = await prisma.user.create({
    data: {
      fullName: 'BankSphere Admin',
      email: 'admin@banksphere.demo',
      passwordHash: adminPass,
      phone: '+91-98000-00001',
      role: 'ADMIN',
    },
  });

  const accAarav = await prisma.account.create({
    data: {
      userId: aarav.id,
      accountNumber: 'BSAI10000001',
      accountType: 'SAVINGS',
      balance: 45000.0,
      currency: 'INR',
      status: 'ACTIVE',
    },
  });

  const accPriya = await prisma.account.create({
    data: {
      userId: priya.id,
      accountNumber: 'BSAI10000002',
      accountType: 'SAVINGS',
      balance: 32500.0,
      currency: 'INR',
      status: 'ACTIVE',
    },
  });

  const accRohan = await prisma.account.create({
    data: {
      userId: rohan.id,
      accountNumber: 'BSAI10000003',
      accountType: 'CHECKING',
      balance: 18750.0,
      currency: 'INR',
      status: 'ACTIVE',
    },
  });

  await prisma.beneficiary.createMany({
    data: [
      {
        userId: aarav.id,
        name: 'Priya Nair',
        accountNumber: 'BSAI10000002',
        bankName: 'BankSphere Demo Bank',
        nickname: 'Priya',
      },
      {
        userId: aarav.id,
        name: 'Rohan Verma',
        accountNumber: 'BSAI10000003',
        bankName: 'BankSphere Demo Bank',
        nickname: 'Rohan',
      },
      {
        userId: priya.id,
        name: 'anshika1179',
        accountNumber: 'BSAI10000001',
        bankName: 'BankSphere Demo Bank',
        nickname: 'anshika1179',
      },
    ],
  });

  await prisma.transaction.createMany({
    data: [
      {
        referenceId: 'TXN-SEED-1001',
        type: 'DEPOSIT',
        amount: 50000,
        status: 'COMPLETED',
        receiverAccountId: accAarav.id,
        description: 'Initial demo salary credit',
        balanceAfter: 50000,
      },
      {
        referenceId: 'TXN-SEED-1002',
        type: 'WITHDRAWAL',
        amount: 3000,
        status: 'COMPLETED',
        senderAccountId: accAarav.id,
        description: 'ATM demo withdrawal',
        balanceAfter: 47000,
      },
      {
        referenceId: 'TXN-SEED-1003',
        type: 'TRANSFER',
        amount: 2000,
        status: 'COMPLETED',
        senderAccountId: accAarav.id,
        receiverAccountId: accPriya.id,
        description: 'Demo rent split to Priya',
        balanceAfter: 45000,
      },
      {
        referenceId: 'TXN-SEED-1004',
        type: 'DEPOSIT',
        amount: 30500,
        status: 'COMPLETED',
        receiverAccountId: accPriya.id,
        description: 'Initial demo deposit',
        balanceAfter: 30500,
      },
      {
        referenceId: 'TXN-SEED-1005',
        type: 'DEPOSIT',
        amount: 18750,
        status: 'COMPLETED',
        receiverAccountId: accRohan.id,
        description: 'Initial demo deposit',
        balanceAfter: 18750,
      },
    ],
  });

  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: 'DATABASE_SEEDED',
      resource: 'SYSTEM',
      details: { accountsCreated: 3, usersCreated: 4 },
      source: 'SYSTEM',
    },
  });

  console.log('Seed complete!');
  console.log('Demo Customer: anshika1179@banksphere.demo / Demo@1234');
  console.log('Demo Admin:    admin@banksphere.demo / Admin@1234');
  await prisma.$disconnect();
}

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
