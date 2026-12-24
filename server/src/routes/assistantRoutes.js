import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { handleAssistantChat, executeConfirmedMcpTool } from '../services/aiAssistant.js';

const router = express.Router();
router.use(requireAuth);

router.post('/chat', async (req, res) => {
  try {
    const { message, history } = req.body;
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message is required' });
    }
    const result = await handleAssistantChat(req.user.id, message, history, req.authToken);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/confirm', async (req, res) => {
  try {
    const { toolName, args } = req.body;
    if (!['deposit_money', 'withdraw_money', 'transfer_money'].includes(toolName)) {
      return res.status(400).json({ error: 'Invalid confirmation tool' });
    }
    const result = await executeConfirmedMcpTool(req.user.id, toolName, args, req.authToken);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
