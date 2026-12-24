import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  getAccountDetails,
  checkBalance,
  getCustomerDetails,
  getTransactions,
  depositMoney,
  withdrawMoney,
  transferMoney,
  createBeneficiary,
  getBeneficiaries,
} from '../services/bankingService.js';

function formatResult(data) {
  return {
    content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
  };
}

function formatError(err) {
  return {
    isError: true,
    content: [{ type: 'text', text: JSON.stringify({ error: err.message }) }],
  };
}

/**
 * Creates a per-request McpServer bound to the authenticated userId.
 * Account ownership is strictly enforced on the server; the AI model
 * cannot override userId.
 */
export function createBankSphereMcpServer(userId) {
  const server = new McpServer({
    name: 'banksphere-ai-mcp',
    version: '1.0.0',
  });

  server.tool(
    'get_account_details',
    'Get details of the authenticated customer bank account',
    {
      accountId: z.string().optional().describe('Optional specific account ID owned by the user'),
    },
    async ({ accountId }) => {
      try {
        const data = await getAccountDetails(userId, accountId);
        return formatResult(data);
      } catch (err) {
        return formatError(err);
      }
    }
  );

  server.tool(
    'check_balance',
    'Check the current balance of the authenticated customer primary account',
    {},
    async () => {
      try {
        const data = await checkBalance(userId);
        return formatResult(data);
      } catch (err) {
        return formatError(err);
      }
    }
  );

  server.tool(
    'get_customer_details',
    'Get profile and account summary for the authenticated customer',
    {},
    async () => {
      try {
        const data = await getCustomerDetails(userId);
        return formatResult(data);
      } catch (err) {
        return formatError(err);
      }
    }
  );

  server.tool(
    'get_transactions',
    'Get recent transactions for the authenticated customer',
    {
      limit: z.number().int().min(1).max(50).optional().default(10).describe('Number of transactions to return'),
      type: z.enum(['DEPOSIT', 'WITHDRAWAL', 'TRANSFER']).optional().describe('Filter by transaction type'),
      status: z.enum(['COMPLETED', 'FAILED', 'PENDING']).optional().describe('Filter by status'),
      search: z.string().optional().describe('Search by reference ID or description'),
    },
    async (args) => {
      try {
        const data = await getTransactions(userId, args);
        return formatResult({ transactions: data });
      } catch (err) {
        return formatError(err);
      }
    }
  );

  server.tool(
    'deposit_money',
    'Deposit money into the authenticated customer primary demo account',
    {
      amount: z.number().positive().describe('Amount to deposit in INR'),
      description: z.string().optional().default('MCP Deposit').describe('Optional deposit description'),
    },
    async ({ amount, description }) => {
      try {
        const data = await depositMoney(userId, { amount, description, source: 'MCP' });
        return formatResult(data);
      } catch (err) {
        return formatError(err);
      }
    }
  );

  server.tool(
    'withdraw_money',
    'Withdraw money from the authenticated customer primary demo account',
    {
      amount: z.number().positive().describe('Amount to withdraw in INR'),
      description: z.string().optional().default('MCP Withdrawal').describe('Optional withdrawal description'),
    },
    async ({ amount, description }) => {
      try {
        const data = await withdrawMoney(userId, { amount, description, source: 'MCP' });
        return formatResult(data);
      } catch (err) {
        return formatError(err);
      }
    }
  );

  server.tool(
    'transfer_money',
    'Transfer money from the authenticated customer account to another demo account',
    {
      toAccountNumber: z.string().min(4).describe('Recipient demo account number (e.g. BSAI10000002)'),
      amount: z.number().positive().describe('Amount to transfer in INR'),
      description: z.string().optional().default('MCP Transfer').describe('Optional transfer note'),
    },
    async ({ toAccountNumber, amount, description }) => {
      try {
        const data = await transferMoney(userId, { toAccountNumber, amount, description, source: 'MCP' });
        return formatResult(data);
      } catch (err) {
        return formatError(err);
      }
    }
  );

  server.tool(
    'create_beneficiary',
    'Save a new beneficiary demo account for quick transfers',
    {
      name: z.string().min(2).describe('Beneficiary full name'),
      accountNumber: z.string().min(4).describe('Beneficiary demo account number'),
      bankName: z.string().optional().default('BankSphere Demo Bank').describe('Bank name'),
      nickname: z.string().optional().default('').describe('Optional nickname'),
    },
    async (args) => {
      try {
        const data = await createBeneficiary(userId, { ...args, source: 'MCP' });
        return formatResult(data);
      } catch (err) {
        return formatError(err);
      }
    }
  );

  server.tool(
    'get_beneficiaries',
    'List all saved beneficiaries for the authenticated customer',
    {},
    async () => {
      try {
        const data = await getBeneficiaries(userId);
        return formatResult({ beneficiaries: data });
      } catch (err) {
        return formatError(err);
      }
    }
  );

  return server;
}
