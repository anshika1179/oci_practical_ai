import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { User } from './models/User.js';
import { Account } from './models/Account.js';
import { Transaction } from './models/Transaction.js';
import { Beneficiary } from './models/Beneficiary.js';
import { AuditLog } from './models/AuditLog.js';

async function seed() {
  await connectDB();
  console.log('Connected to MongoDB. Seeding BankSphere AI demo data...');

  await Promise.all([
    User.deleteMany({}),
    Account.deleteMany({}),
    Transaction.deleteMany({}),
    Beneficiary.deleteMany({}),
    AuditLog.deleteMany({}),
  ]);

  const customerPass = await bcrypt.hash('Demo@1234', 12);
  const adminPass = await bcrypt.hash('Admin@1234', 12);

  const [aarav, priya, rohan, admin] = await User.create([
    {
      fullName: 'Aarav Sharma',
      email: 'aarav@banksphere.demo',
      passwordHash: customerPass,
      phone: '+91-98000-11001',
      role: 'CUSTOMER',
    },
    {
      fullName: 'Priya Nair',
      email: 'priya@banksphere.demo',
      passwordHash: customerPass,
      phone: '+91-98000-11002',
      role: 'CUSTOMER',
    },
    {
      fullName: 'Rohan Verma',
      email: 'rohan@banksphere.demo',
      passwordHash: customerPass,
      phone: '+91-98000-11003',
      role: 'CUSTOMER',
    },
    {
      fullName: 'BankSphere Admin',
      email: 'admin@banksphere.demo',
      passwordHash: adminPass,
      phone: '+91-98000-00001',
      role: 'ADMIN',
    },
  ]);

  const [accAarav, accPriya, accRohan] = await Account.create([
    {
      userId: aarav._id,
      accountNumber: 'BSAI10000001',
      accountType: 'SAVINGS',
      balance: 45000.0,
      currency: 'INR',
      status: 'ACTIVE',
    },
    {
      userId: priya._id,
      accountNumber: 'BSAI10000002',
      accountType: 'SAVINGS',
      balance: 32500.0,
      currency: 'INR',
      status: 'ACTIVE',
    },
    {
      userId: rohan._id,
      accountNumber: 'BSAI10000003',
      accountType: 'CHECKING',
      balance: 18750.0,
      currency: 'INR',
      status: 'ACTIVE',
    },
  ]);

  await Beneficiary.create([
    {
      userId: aarav._id,
      name: 'Priya Nair',
      accountNumber: 'BSAI10000002',
      bankName: 'BankSphere Demo Bank',
      nickname: 'Priya',
    },
    {
      userId: aarav._id,
      name: 'Rohan Verma',
      accountNumber: 'BSAI10000003',
      bankName: 'BankSphere Demo Bank',
      nickname: 'Rohan',
    },
    {
      userId: priya._id,
      name: 'Aarav Sharma',
      accountNumber: 'BSAI10000001',
      bankName: 'BankSphere Demo Bank',
      nickname: 'Aarav',
    },
  ]);

  await Transaction.create([
    {
      referenceId: 'TXN-SEED-1001',
      type: 'DEPOSIT',
      amount: 50000,
      status: 'COMPLETED',
      receiverAccountId: accAarav._id,
      description: 'Initial demo salary credit',
      balanceAfter: 50000,
    },
    {
      referenceId: 'TXN-SEED-1002',
      type: 'WITHDRAWAL',
      amount: 3000,
      status: 'COMPLETED',
      senderAccountId: accAarav._id,
      description: 'ATM demo withdrawal',
      balanceAfter: 47000,
    },
    {
      referenceId: 'TXN-SEED-1003',
      type: 'TRANSFER',
      amount: 2000,
      status: 'COMPLETED',
      senderAccountId: accAarav._id,
      receiverAccountId: accPriya._id,
      description: 'Demo rent split to Priya',
      balanceAfter: 45000,
    },
    {
      referenceId: 'TXN-SEED-1004',
      type: 'DEPOSIT',
      amount: 30500,
      status: 'COMPLETED',
      receiverAccountId: accPriya._id,
      description: 'Initial demo deposit',
      balanceAfter: 30500,
    },
    {
      referenceId: 'TXN-SEED-1005',
      type: 'DEPOSIT',
      amount: 18750,
      status: 'COMPLETED',
      receiverAccountId: accRohan._id,
      description: 'Initial demo deposit',
      balanceAfter: 18750,
    },
  ]);

  await AuditLog.create({
    userId: admin._id,
    action: 'DATABASE_SEEDED',
    resource: 'SYSTEM',
    details: { accountsCreated: 3, usersCreated: 4 },
    source: 'SYSTEM',
  });

  console.log('Seed complete!');
  console.log('Demo Customer: aarav@banksphere.demo / Demo@1234');
  console.log('Demo Admin:    admin@banksphere.demo / Admin@1234');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
