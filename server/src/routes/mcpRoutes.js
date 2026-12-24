import express from 'express';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { requireAuth } from '../middleware/auth.js';
import { createBankSphereMcpServer } from '../mcp/mcpServer.js';

const router = express.Router();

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
