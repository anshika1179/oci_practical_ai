import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/authRoutes.js';
import bankingRoutes from './routes/bankingRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import mcpRoutes from './routes/mcpRoutes.js';
import assistantRoutes from './routes/assistantRoutes.js';

const app = express();

app.use(helmet({ contentSecurityPolicy: false }));
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'BankSphere AI Backend (PostgreSQL + Remote MCP)',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/banking', bankingRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/mcp', mcpRoutes);
app.use('/api/assistant', assistantRoutes);

const PORT = process.env.PORT || 5000;
if (process.env.VERCEL !== '1') {
  app.listen(PORT, () => {
    console.log(`BankSphere AI Server running on http://localhost:${PORT}`);
    console.log(`Remote MCP Streamable HTTP endpoint: http://localhost:${PORT}/api/mcp`);
  });
}

export default app;
