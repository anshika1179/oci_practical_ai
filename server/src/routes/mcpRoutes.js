import express from 'express';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { requireAuth } from '../middleware/auth.js';
import { createBankSphereMcpServer } from '../mcp/mcpServer.js';

const router = express.Router();

router.get('/', (req, res, next) => {
  if (req.headers.accept && req.headers.accept.includes('text/event-stream')) {
    return next();
  }
  res.json({
    name: 'BankSphere AI MCP Server',
    transport: 'streamable-http',
    endpoint: '/api/mcp',
    protocolVersion: '2024-11-05',
    status: 'running',
    tools: ['get_account_details', 'check_balance', 'get_customer_details', 'get_transactions', 'deposit_money', 'withdraw_money', 'transfer_money', 'create_beneficiary', 'get_beneficiaries'],
    usage: 'POST JSON-RPC 2.0 to this URL with Content-Type: application/json and Accept: application/json, text/event-stream'
  });
});

// Stateless Remote Streamable HTTP MCP endpoint compatible with Vercel & Express
router.all('/', requireAuth, async (req, res) => {
  try {
    const server = createBankSphereMcpServer(req.user.id);
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });

    res.on('close', () => {
      transport.close();
      server.close();
    });

    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (err) {
    console.error('MCP HTTP error:', err);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: '2.0',
        error: { code: -32603, message: 'Internal MCP server error' },
        id: null,
      });
    }
  }
});

export default router;
