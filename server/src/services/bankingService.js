import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { Account } from '../models/Account.js';
import { Transaction } from '../models/Transaction.js';
import { Beneficiary } from '../models/Beneficiary.js';
import { User } from '../models/User.js';
import { AuditLog } from '../models/AuditLog.js';

function generateRefId() {
  return `TXN-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

export async function generateAccountNumber() {
  const rand = Math.floor(10000000 + Math.random() * 90000000);
  const candidate = `BSAI${rand}`;
  const exists = await Account.exists({ accountNumber: candidate });
  return exists ? generateAccountNumber() : candidate;
}

export async function logAudit({ userId, action, resource, details = {}, source = 'WEB' }) {
  try {
    await AuditLog.create({ userId, action, resource, details, source });
  } catch (err) {
    console.error('AuditLog error:', err.message);
  }
}

export async function getPrimaryAccountForUser(userId) {
  const account = await Account.findOne({ userId }).sort({ createdAt: 1 });
  if (!account) {
    throw new Error('No bank account found for this user');
  }
  return account;
}

export async function getCustomerDetails(userId) {
  const user = await User.findById(userId).select('-passwordHash');
  if (!user) throw new Error('Customer not found');
  const accounts = await Account.find({ userId });
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    createdAt: user.createdAt,
    accounts: accounts.map((a) => ({
      id: a._id.toString(),
      accountNumber: a.accountNumber,
      accountType: a.accountType,
      balance: a.balance,
      currency: a.currency,
      status: a.status,
    })),
  };
}

export async function getAccountDetails(userId, accountId = null) {
  const query = accountId ? { _id: accountId, userId } : { userId };
  const account = await Account.findOne(query);
  if (!account) {
    throw new Error('Account not found or access denied');
  }
  return {
    id: account._id.toString(),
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
  const accounts = await Account.find({ userId }).select('_id');
  const accountIds = accounts.map((a) => a._id);

  const filter = {
    $or: [{ senderAccountId: { $in: accountIds } }, { receiverAccountId: { $in: accountIds } }],
  };

  if (type && ['DEPOSIT', 'WITHDRAWAL', 'TRANSFER'].includes(type)) {
    filter.type = type;
  }
  if (status && ['COMPLETED', 'FAILED', 'PENDING'].includes(status)) {
    filter.status = status;
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$and = [{ $or: [{ referenceId: regex }, { description: regex }] }];
  }

  const txns = await Transaction.find(filter)
    .sort({ createdAt: -1 })
    .limit(Math.min(Number(limit) || 20, 100))
    .populate('senderAccountId', 'accountNumber')
    .populate('receiverAccountId', 'accountNumber');

  return txns.map((t) => ({
    id: t._id.toString(),
    referenceId: t.referenceId,
    type: t.type,
    amount: t.amount,
    status: t.status,
    senderAccount: t.senderAccountId?.accountNumber || null,
    receiverAccount: t.receiverAccountId?.accountNumber || null,
    description: t.description,
    balanceAfter: t.balanceAfter,
    createdAt: t.createdAt,
  }));
}

export async function getDashboardStats(userId) {
  const account = await getPrimaryAccountForUser(userId);
  const txns = await Transaction.find({
    $or: [{ senderAccountId: account._id }, { receiverAccountId: account._id }],
    status: 'COMPLETED',
  });

  let totalDeposits = 0;
  let totalWithdrawals = 0;
  let totalTransfersOut = 0;
  let totalTransfersIn = 0;

  for (const t of txns) {
    if (t.type === 'DEPOSIT') totalDeposits += t.amount;
    else if (t.type === 'WITHDRAWAL') totalWithdrawals += t.amount;
    else if (t.type === 'TRANSFER') {
      if (t.senderAccountId?.toString() === account._id.toString()) {
        totalTransfersOut += t.amount;
      } else {
        totalTransfersIn += t.amount;
      }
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
    const existing = await Transaction.findOne({ idempotencyKey });
    if (existing) {
      return { transaction: existing, duplicate: true };
    }
  }

  const account = await Account.findOneAndUpdate(
    { userId, status: 'ACTIVE' },
    { $inc: { balance: numericAmount } },
    { new: true }
  );

  if (!account) {
    throw new Error('Active account not found for deposit');
  }

  const txn = await Transaction.create({
    referenceId: generateRefId(),
    idempotencyKey: idempotencyKey || undefined,
    type: 'DEPOSIT',
    amount: numericAmount,
    status: 'COMPLETED',
    receiverAccountId: account._id,
    description: description || 'Deposit',
    balanceAfter: account.balance,
  });

  await logAudit({
    userId,
    action: 'DEPOSIT',
    resource: account.accountNumber,
    details: { amount: numericAmount, referenceId: txn.referenceId },
    source,
  });

  return {
    transaction: {
      id: txn._id.toString(),
      referenceId: txn.referenceId,
      type: txn.type,
      amount: txn.amount,
      status: txn.status,
      balanceAfter: account.balance,
      createdAt: txn.createdAt,
    },
    newBalance: account.balance,
  };
}

export async function withdrawMoney(userId, { amount, description = 'Withdrawal', idempotencyKey = null, source = 'WEB' }) {
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    throw new Error('Withdrawal amount must be greater than 0');
  }

  if (idempotencyKey) {
    const existing = await Transaction.findOne({ idempotencyKey });
    if (existing) {
      return { transaction: existing, duplicate: true };
    }
  }

  // Atomic check-and-decrement prevents race conditions and double spending
  const account = await Account.findOneAndUpdate(
    { userId, status: 'ACTIVE', balance: { $gte: numericAmount } },
    { $inc: { balance: -numericAmount } },
    { new: true }
  );

  if (!account) {
    const existingAcc = await Account.findOne({ userId });
    if (!existingAcc) throw new Error('Account not found');
    if (existingAcc.status !== 'ACTIVE') throw new Error(`Account is ${existingAcc.status}`);
    throw new Error('Insufficient balance for withdrawal');
  }

  const txn = await Transaction.create({
    referenceId: generateRefId(),
    idempotencyKey: idempotencyKey || undefined,
    type: 'WITHDRAWAL',
    amount: numericAmount,
    status: 'COMPLETED',
    senderAccountId: account._id,
    description: description || 'Withdrawal',
    balanceAfter: account.balance,
  });

  await logAudit({
    userId,
    action: 'WITHDRAWAL',
    resource: account.accountNumber,
    details: { amount: numericAmount, referenceId: txn.referenceId },
    source,
  });

  return {
    transaction: {
      id: txn._id.toString(),
      referenceId: txn.referenceId,
      type: txn.type,
      amount: txn.amount,
      status: txn.status,
      balanceAfter: account.balance,
      createdAt: txn.createdAt,
    },
    newBalance: account.balance,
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
    const existing = await Transaction.findOne({ idempotencyKey });
    if (existing) {
      return { transaction: existing, duplicate: true };
    }
  }

  const targetAccountNumber = toAccountNumber.trim().toUpperCase();
  const receiver = await Account.findOne({ accountNumber: targetAccountNumber });
  if (!receiver) {
    throw new Error(`Recipient account ${targetAccountNumber} not found`);
  }
  if (receiver.status !== 'ACTIVE') {
    throw new Error(`Recipient account is ${receiver.status}`);
  }

  const senderCheck = await Account.findOne({ userId });
  if (!senderCheck) throw new Error('Sender account not found');
  if (senderCheck.accountNumber === targetAccountNumber) {
    throw new Error('Cannot transfer money to your own account');
  }

  // Atomic debit on sender
  const sender = await Account.findOneAndUpdate(
    { _id: senderCheck._id, status: 'ACTIVE', balance: { $gte: numericAmount } },
    { $inc: { balance: -numericAmount } },
    { new: true }
  );

  if (!sender) {
    if (senderCheck.status !== 'ACTIVE') throw new Error(`Your account is ${senderCheck.status}`);
    throw new Error('Insufficient balance for transfer');
  }

  try {
    await Account.findByIdAndUpdate(receiver._id, { $inc: { balance: numericAmount } });
  } catch (err) {
    // Compensating rollback if credit fails
    await Account.findByIdAndUpdate(sender._id, { $inc: { balance: numericAmount } });
    throw new Error('Transfer failed during credit; funds restored');
  }

  const txn = await Transaction.create({
    referenceId: generateRefId(),
    idempotencyKey: idempotencyKey || undefined,
    type: 'TRANSFER',
    amount: numericAmount,
    status: 'COMPLETED',
    senderAccountId: sender._id,
    receiverAccountId: receiver._id,
    description: description || `Transfer to ${targetAccountNumber}`,
    balanceAfter: sender.balance,
  });

  await logAudit({
    userId,
    action: 'TRANSFER',
    resource: `${sender.accountNumber} -> ${receiver.accountNumber}`,
    details: { amount: numericAmount, referenceId: txn.referenceId },
    source,
  });

  return {
    transaction: {
      id: txn._id.toString(),
      referenceId: txn.referenceId,
      type: txn.type,
      amount: txn.amount,
      status: txn.status,
      senderAccount: sender.accountNumber,
      receiverAccount: receiver.accountNumber,
      balanceAfter: sender.balance,
      createdAt: txn.createdAt,
    },
    newBalance: sender.balance,
  };
}

export async function createBeneficiary(userId, { name, accountNumber, bankName = 'BankSphere Demo Bank', nickname = '', source = 'WEB' }) {
  if (!name || !accountNumber) {
    throw new Error('Beneficiary name and account number are required');
  }
  const cleanAcc = accountNumber.trim().toUpperCase();
  const targetAccount = await Account.findOne({ accountNumber: cleanAcc });
  if (!targetAccount) {
    throw new Error(`Demo account ${cleanAcc} does not exist`);
  }
  if (targetAccount.userId.toString() === userId.toString()) {
    throw new Error('Cannot add your own account as a beneficiary');
  }

  const beneficiary = await Beneficiary.create({
    userId,
    name: name.trim(),
    accountNumber: cleanAcc,
    bankName: bankName.trim(),
    nickname: nickname.trim(),
  });

  await logAudit({
    userId,
    action: 'CREATE_BENEFICIARY',
    resource: cleanAcc,
    details: { name: beneficiary.name },
    source,
  });

  return {
    id: beneficiary._id.toString(),
    name: beneficiary.name,
    accountNumber: beneficiary.accountNumber,
    bankName: beneficiary.bankName,
    nickname: beneficiary.nickname,
  };
}

export async function getBeneficiaries(userId) {
  const list = await Beneficiary.find({ userId }).sort({ createdAt: -1 });
  return list.map((b) => ({
    id: b._id.toString(),
    name: b.name,
    accountNumber: b.accountNumber,
    bankName: b.bankName,
    nickname: b.nickname,
  }));
}
