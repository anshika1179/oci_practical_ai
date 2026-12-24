import express from 'express';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { User } from '../models/User.js';
import { Account } from '../models/Account.js';
import { Transaction } from '../models/Transaction.js';
import { logAudit } from '../services/bankingService.js';

const router = express.Router();
router.use(requireAuth, requireAdmin);

router.get('/stats', async (req, res) => {
  try {
    const [totalCustomers, totalAccounts, totalTransactions, balanceAgg] = await Promise.all([
      User.countDocuments({ role: 'CUSTOMER' }),
      Account.countDocuments(),
      Transaction.countDocuments(),
      Account.aggregate([{ $group: { _id: null, totalBalance: { $sum: '$balance' } } }]),
    ]);

    res.json({
      totalCustomers,
      totalAccounts,
      totalTransactions,
      totalBankLiquidity: balanceAgg[0]?.totalBalance || 0,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/customers', async (req, res) => {
  try {
    const customers = await User.find({ role: 'CUSTOMER' })
      .select('-passwordHash')
      .sort({ createdAt: -1 });
    const accounts = await Account.find({});

    const accountMap = new Map();
    for (const acc of accounts) {
      accountMap.set(acc.userId.toString(), acc);
    }

    const result = customers.map((c) => {
      const acc = accountMap.get(c._id.toString());
      return {
        id: c._id.toString(),
        fullName: c.fullName,
        email: c.email,
        phone: c.phone,
        createdAt: c.createdAt,
        account: acc
          ? {
              id: acc._id.toString(),
              accountNumber: acc.accountNumber,
              accountType: acc.accountType,
              balance: acc.balance,
              status: acc.status,
            }
          : null,
      };
    });

    res.json({ customers: result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/accounts/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    if (!['ACTIVE', 'FROZEN', 'CLOSED'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Use ACTIVE, FROZEN, or CLOSED' });
    }
    const account = await Account.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!account) return res.status(404).json({ error: 'Account not found' });

    await logAudit({
      userId: req.user._id,
      action: 'ADMIN_ACCOUNT_STATUS_CHANGE',
      resource: account.accountNumber,
      details: { newStatus: status },
      source: 'WEB',
    });

    res.json({ account });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/transactions', async (req, res) => {
  try {
    const txns = await Transaction.find({})
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('senderAccountId', 'accountNumber')
      .populate('receiverAccountId', 'accountNumber');

    res.json({
      transactions: txns.map((t) => ({
        id: t._id.toString(),
        referenceId: t.referenceId,
        type: t.type,
        amount: t.amount,
        status: t.status,
        senderAccount: t.senderAccountId?.accountNumber || null,
        receiverAccount: t.receiverAccountId?.accountNumber || null,
        description: t.description,
        createdAt: t.createdAt,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
