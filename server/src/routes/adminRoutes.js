import express from 'express';
import { prisma } from '../config/prisma.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { logAudit } from '../services/bankingService.js';

const router = express.Router();
router.use(requireAuth, requireAdmin);

router.get('/stats', async (req, res) => {
  try {
    const [totalCustomers, totalAccounts, totalTransactions, balanceAgg] = await Promise.all([
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.account.count(),
      prisma.transaction.count(),
      prisma.account.aggregate({ _sum: { balance: true } }),
    ]);

    res.json({
      totalCustomers,
      totalAccounts,
      totalTransactions,
      totalBankLiquidity: balanceAgg._sum.balance || 0,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/customers', async (req, res) => {
  try {
    const customers = await prisma.user.findMany({
      where: { role: 'CUSTOMER' },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        createdAt: true,
        accounts: {
          take: 1,
          select: {
            id: true,
            accountNumber: true,
            accountType: true,
            balance: true,
            status: true,
          },
        },
      },
    });

    res.json({
      customers: customers.map((c) => ({
        id: c.id,
        fullName: c.fullName,
        email: c.email,
        phone: c.phone,
        createdAt: c.createdAt,
        account: c.accounts[0] || null,
      })),
    });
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
    const account = await prisma.account.update({
      where: { id: req.params.id },
      data: { status },
    });

    await logAudit({
      userId: req.user.id,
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
    const txns = await prisma.transaction.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        senderAccount: { select: { accountNumber: true } },
        receiverAccount: { select: { accountNumber: true } },
      },
    });

    res.json({
      transactions: txns.map((t) => ({
        id: t.id,
        referenceId: t.referenceId,
        type: t.type,
        amount: t.amount,
        status: t.status,
        senderAccount: t.senderAccount?.accountNumber || null,
        receiverAccount: t.receiverAccount?.accountNumber || null,
        description: t.description,
        createdAt: t.createdAt,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
