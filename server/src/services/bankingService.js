import crypto from 'node:crypto';
import { prisma } from '../config/prisma.js';

function generateRefId() {
  return `TXN-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

export async function generateAccountNumber() {
  const rand = Math.floor(10000000 + Math.random() * 90000000);
  const candidate = `BSAI${rand}`;
  const exists = await prisma.account.findUnique({ where: { accountNumber: candidate } });
  return exists ? generateAccountNumber() : candidate;
}

export async function logAudit({ userId, action, resource = '', details = {}, source = 'WEB' }) {
  try {
    await prisma.auditLog.create({
      data: { userId, action, resource, details, source },
    });
  } catch (err) {
    console.error('AuditLog error:', err.message);
  }
}

export async function getPrimaryAccountForUser(userId) {
  const account = await prisma.account.findFirst({
    where: { userId },
    orderBy: { createdAt: 'asc' },
  });
  if (!account) {
    throw new Error('No bank account found for this user');
  }
  return account;
}

export async function getCustomerDetails(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { accounts: true },
  });
  if (!user) throw new Error('Customer not found');

  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    createdAt: user.createdAt,
    accounts: user.accounts.map((a) => ({
      id: a.id,
      accountNumber: a.accountNumber,
      accountType: a.accountType,
      balance: a.balance,
      currency: a.currency,
      status: a.status,
    })),
  };
}

export async function getAccountDetails(userId, accountId = null) {
  const account = accountId
    ? await prisma.account.findFirst({ where: { id: accountId, userId } })
    : await prisma.account.findFirst({ where: { userId }, orderBy: { createdAt: 'asc' } });

  if (!account) {
    throw new Error('Account not found or access denied');
  }

  return {
    id: account.id,
    accountNumber: account.accountNumber,
    accountType: account.accountType,
    balance: account.balance,
    currency: account.currency,
    status: account.status,
    createdAt: account.createdAt,
  };
}

export async function checkBalance(userId) {
  const account = await getPrimaryAccountForUser(userId);
  return {
    accountNumber: account.accountNumber,
    balance: account.balance,
    currency: account.currency,
    status: account.status,
  };
}

export async function getTransactions(userId, { limit = 20, type = null, status = null, search = '' } = {}) {
  const accounts = await prisma.account.findMany({
    where: { userId },
    select: { id: true },
  });
  const accountIds = accounts.map((a) => a.id);

  const where = {
    OR: [{ senderAccountId: { in: accountIds } }, { receiverAccountId: { in: accountIds } }],
  };

  if (type && ['DEPOSIT', 'WITHDRAWAL', 'TRANSFER'].includes(type)) {
    where.type = type;
  }
  if (status && ['COMPLETED', 'FAILED', 'PENDING'].includes(status)) {
    where.status = status;
  }
  if (search && search.trim()) {
    const q = search.trim();
    where.AND = [
      {
        OR: [
          { referenceId: { contains: q, mode: 'insensitive' } },
          { description: { contains: q, mode: 'insensitive' } },
        ],
      },
    ];
  }

  const txns = await prisma.transaction.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: Math.min(Number(limit) || 20, 100),
    include: {
      senderAccount: { select: { accountNumber: true } },
      receiverAccount: { select: { accountNumber: true } },
    },
  });

  return txns.map((t) => ({
    id: t.id,
    referenceId: t.referenceId,
    type: t.type,
    amount: t.amount,
    status: t.status,
    senderAccount: t.senderAccount?.accountNumber || null,
    receiverAccount: t.receiverAccount?.accountNumber || null,
    description: t.description,
    balanceAfter: t.balanceAfter,
    createdAt: t.createdAt,
  }));
}

export async function getDashboardStats(userId) {
  const account = await getPrimaryAccountForUser(userId);
  const txns = await prisma.transaction.findMany({
    where: {
      status: 'COMPLETED',
      OR: [{ senderAccountId: account.id }, { receiverAccountId: account.id }],
    },
  });

  let totalDeposits = 0;
  let totalWithdrawals = 0;
  let totalTransfersOut = 0;
  let totalTransfersIn = 0;

  for (const t of txns) {
    if (t.type === 'DEPOSIT') totalDeposits += t.amount;
    else if (t.type === 'WITHDRAWAL') totalWithdrawals += t.amount;
    else if (t.type === 'TRANSFER') {
      if (t.senderAccountId === account.id) totalTransfersOut += t.amount;
      else totalTransfersIn += t.amount;
    }
  }

  return {
    totalDeposits,
    totalWithdrawals,
    totalTransfersOut,
    totalTransfersIn,
    transactionCount: txns.length,
  };
}

export async function depositMoney(userId, { amount, description = 'Deposit', idempotencyKey = null, source = 'WEB' }) {
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    throw new Error('Deposit amount must be greater than 0');
  }
  if (numericAmount > 1000000) {
    throw new Error('Single deposit cannot exceed 1,000,000');
  }

  if (idempotencyKey) {
    const existing = await prisma.transaction.findUnique({ where: { idempotencyKey } });
    if (existing) return { transaction: existing, duplicate: true };
  }

  const result = await prisma.$transaction(async (tx) => {
    const account = await tx.account.findFirst({ where: { userId, status: 'ACTIVE' } });
    if (!account) throw new Error('Active account not found for deposit');

    const updated = await tx.account.update({
      where: { id: account.id },
      data: { balance: { increment: numericAmount } },
    });

    const txn = await tx.transaction.create({
      data: {
        referenceId: generateRefId(),
        idempotencyKey: idempotencyKey || undefined,
        type: 'DEPOSIT',
        amount: numericAmount,
        status: 'COMPLETED',
        receiverAccountId: updated.id,
        description: description || 'Deposit',
        balanceAfter: updated.balance,
      },
    });

    return { txn, newBalance: updated.balance, accountNumber: updated.accountNumber };
  });

  await logAudit({
    userId,
    action: 'DEPOSIT',
    resource: result.accountNumber,
    details: { amount: numericAmount, referenceId: result.txn.referenceId },
    source,
  });

  return {
    transaction: result.txn,
    newBalance: result.newBalance,
  };
}

export async function withdrawMoney(userId, { amount, description = 'Withdrawal', idempotencyKey = null, source = 'WEB' }) {
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    throw new Error('Withdrawal amount must be greater than 0');
  }

  if (idempotencyKey) {
    const existing = await prisma.transaction.findUnique({ where: { idempotencyKey } });
    if (existing) return { transaction: existing, duplicate: true };
  }

  const result = await prisma.$transaction(async (tx) => {
    const account = await tx.account.findFirst({ where: { userId } });
    if (!account) throw new Error('Account not found');
    if (account.status !== 'ACTIVE') throw new Error(`Account is ${account.status}`);

    const updated = await tx.account.updateMany({
      where: { id: account.id, status: 'ACTIVE', balance: { gte: numericAmount } },
      data: { balance: { decrement: numericAmount } },
    });

    if (updated.count === 0) {
      throw new Error('Insufficient balance for withdrawal');
    }

    const fresh = await tx.account.findUnique({ where: { id: account.id } });
    const txn = await tx.transaction.create({
      data: {
        referenceId: generateRefId(),
        idempotencyKey: idempotencyKey || undefined,
        type: 'WITHDRAWAL',
        amount: numericAmount,
        status: 'COMPLETED',
        senderAccountId: fresh.id,
        description: description || 'Withdrawal',
        balanceAfter: fresh.balance,
      },
    });

    return { txn, newBalance: fresh.balance, accountNumber: fresh.accountNumber };
  });

  await logAudit({
    userId,
    action: 'WITHDRAWAL',
    resource: result.accountNumber,
    details: { amount: numericAmount, referenceId: result.txn.referenceId },
    source,
  });

  return {
    transaction: result.txn,
    newBalance: result.newBalance,
  };
}

export async function transferMoney(
  userId,
  { toAccountNumber, amount, description = 'Fund Transfer', idempotencyKey = null, source = 'WEB' }
) {
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    throw new Error('Transfer amount must be greater than 0');
  }
  if (!toAccountNumber || !toAccountNumber.trim()) {
    throw new Error('Recipient account number is required');
  }

  if (idempotencyKey) {
    const existing = await prisma.transaction.findUnique({ where: { idempotencyKey } });
    if (existing) return { transaction: existing, duplicate: true };
  }

  const targetAccountNumber = toAccountNumber.trim().toUpperCase();

  const result = await prisma.$transaction(async (tx) => {
    const sender = await tx.account.findFirst({ where: { userId } });
    if (!sender) throw new Error('Sender account not found');
    if (sender.status !== 'ACTIVE') throw new Error(`Your account is ${sender.status}`);
    if (sender.accountNumber === targetAccountNumber) {
      throw new Error('Cannot transfer money to your own account');
    }

    const receiver = await tx.account.findUnique({ where: { accountNumber: targetAccountNumber } });
    if (!receiver) throw new Error(`Recipient account ${targetAccountNumber} not found`);
    if (receiver.status !== 'ACTIVE') throw new Error(`Recipient account is ${receiver.status}`);

    const debited = await tx.account.updateMany({
      where: { id: sender.id, status: 'ACTIVE', balance: { gte: numericAmount } },
      data: { balance: { decrement: numericAmount } },
    });

    if (debited.count === 0) {
      throw new Error('Insufficient balance for transfer');
    }

    await tx.account.update({
      where: { id: receiver.id },
      data: { balance: { increment: numericAmount } },
    });

    const freshSender = await tx.account.findUnique({ where: { id: sender.id } });

    const txn = await tx.transaction.create({
      data: {
        referenceId: generateRefId(),
        idempotencyKey: idempotencyKey || undefined,
        type: 'TRANSFER',
        amount: numericAmount,
        status: 'COMPLETED',
        senderAccountId: sender.id,
        receiverAccountId: receiver.id,
        description: description || `Transfer to ${targetAccountNumber}`,
        balanceAfter: freshSender.balance,
      },
    });

    return {
      txn,
      newBalance: freshSender.balance,
      senderAccountNumber: sender.accountNumber,
      receiverAccountNumber: receiver.accountNumber,
    };
  });

  await logAudit({
    userId,
    action: 'TRANSFER',
    resource: `${result.senderAccountNumber} -> ${result.receiverAccountNumber}`,
    details: { amount: numericAmount, referenceId: result.txn.referenceId },
    source,
  });

  return {
    transaction: result.txn,
    newBalance: result.newBalance,
  };
}

export async function createBeneficiary(userId, { name, accountNumber, bankName = 'BankSphere Demo Bank', nickname = '', source = 'WEB' }) {
  if (!name || !accountNumber) {
    throw new Error('Beneficiary name and account number are required');
  }
  const cleanAcc = accountNumber.trim().toUpperCase();
  const targetAccount = await prisma.account.findUnique({ where: { accountNumber: cleanAcc } });
  if (!targetAccount) {
    throw new Error(`Demo account ${cleanAcc} does not exist`);
  }
  if (targetAccount.userId === userId) {
    throw new Error('Cannot add your own account as a beneficiary');
  }

  const beneficiary = await prisma.beneficiary.create({
    data: {
      userId,
      name: name.trim(),
      accountNumber: cleanAcc,
      bankName: bankName.trim(),
      nickname: nickname.trim(),
    },
  });

  await logAudit({
    userId,
    action: 'CREATE_BENEFICIARY',
    resource: cleanAcc,
    details: { name: beneficiary.name },
    source,
  });

  return beneficiary;
}

export async function getBeneficiaries(userId) {
  return prisma.beneficiary.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });
}
