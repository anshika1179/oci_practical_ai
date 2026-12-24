import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  getCustomerDetails,
  getDashboardStats,
  getTransactions,
  depositMoney,
  withdrawMoney,
  transferMoney,
  createBeneficiary,
  getBeneficiaries,
} from '../services/bankingService.js';
import { Beneficiary } from '../models/Beneficiary.js';

const router = express.Router();
router.use(requireAuth);

router.get('/dashboard', async (req, res) => {
  try {
    const [customer, stats, recentTransactions, beneficiaries] = await Promise.all([
      getCustomerDetails(req.user._id),
      getDashboardStats(req.user._id),
      getTransactions(req.user._id, { limit: 8 }),
      getBeneficiaries(req.user._id),
    ]);
    res.json({ customer, stats, recentTransactions, beneficiaries });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/deposit', async (req, res) => {
  try {
    const result = await depositMoney(req.user._id, { ...req.body, source: 'WEB' });
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/withdraw', async (req, res) => {
  try {
    const result = await withdrawMoney(req.user._id, { ...req.body, source: 'WEB' });
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/transfer', async (req, res) => {
  try {
    const result = await transferMoney(req.user._id, { ...req.body, source: 'WEB' });
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/transactions', async (req, res) => {
  try {
    const { limit, type, status, search } = req.query;
    const transactions = await getTransactions(req.user._id, { limit, type, status, search });
    res.json({ transactions });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/beneficiaries', async (req, res) => {
  try {
    const beneficiaries = await getBeneficiaries(req.user._id);
    res.json({ beneficiaries });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/beneficiaries', async (req, res) => {
  try {
    const beneficiary = await createBeneficiary(req.user._id, { ...req.body, source: 'WEB' });
    res.status(201).json({ beneficiary });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/beneficiaries/:id', async (req, res) => {
  try {
    const deleted = await Beneficiary.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!deleted) return res.status(404).json({ error: 'Beneficiary not found' });
    res.json({ message: 'Beneficiary removed' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
