import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createBankSphereMcpServer } from '../mcp/mcpServer.js';

const MUTATING_TOOLS = new Set(['deposit_money', 'withdraw_money', 'transfer_money']);

async function withMcpClient(userId, authToken, fn) {
  const client = new Client({ name: 'banksphere-ai-assistant', version: '1.0.0' });
  const remoteMcpUrl = process.env.MCP_SERVER_URL;

  if (remoteMcpUrl && authToken) {
    const transport = new StreamableHTTPClientTransport(new URL(remoteMcpUrl), {
      requestInit: {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      },
    });
    await client.connect(transport);
    try {
      return await fn(client);
    } finally {
      await client.close();
    }
  }

  const server = createBankSphereMcpServer(userId);
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  await client.connect(clientTransport);

  try {
    return await fn(client);
  } finally {
    await client.close();
    await server.close();
  }
}

export async function executeConfirmedMcpTool(userId, toolName, args, authToken = null) {
  return withMcpClient(userId, authToken, async (client) => {
    const result = await client.callTool({ name: toolName, arguments: args || {} });
    const text = result.content?.[0]?.text || '{}';
    const parsed = JSON.parse(text);
    if (result.isError) {
      throw new Error(parsed.error || 'MCP tool execution failed');
    }
    return { toolName, result: parsed };
  });
}

function formatActionSummary(toolName, args) {
  if (toolName === 'deposit_money') {
    return `Deposit ₹${Number(args.amount).toLocaleString('en-IN')} into your primary demo account`;
  }
  if (toolName === 'withdraw_money') {
    return `Withdraw ₹${Number(args.amount).toLocaleString('en-IN')} from your primary demo account`;
  }
  if (toolName === 'transfer_money') {
    return `Transfer ₹${Number(args.amount).toLocaleString('en-IN')} to account ${args.toAccountNumber}`;
  }
  return `Execute ${toolName}`;
}

async function runFallbackIntentRouter(client, message) {
  const lower = message.toLowerCase();

  if (lower.includes('balance')) {
    const res = await client.callTool({ name: 'check_balance', arguments: {} });
    const data = JSON.parse(res.content[0].text);
    return {
      reply: `Your current balance for account **${data.accountNumber}** is **₹${Number(data.balance).toLocaleString('en-IN')}** (${data.status}).`,
      toolUsed: 'check_balance',
      data,
    };
  }

  if (lower.includes('transaction') || lower.includes('history')) {
    const match = lower.match(/\b(\d+)\b/);
    const limit = match ? Math.min(Number(match[1]), 20) : 5;
    const res = await client.callTool({ name: 'get_transactions', arguments: { limit } });
    const data = JSON.parse(res.content[0].text);
    return {
      reply: `Here are your last ${data.transactions.length} transactions:`,
      toolUsed: 'get_transactions',
      data,
    };
  }

  if (lower.includes('beneficiar')) {
    const res = await client.callTool({ name: 'get_beneficiaries', arguments: {} });
    const data = JSON.parse(res.content[0].text);
    return {
      reply: `You have ${data.beneficiaries.length} saved beneficiaries.`,
      toolUsed: 'get_beneficiaries',
      data,
    };
  }

  if (lower.includes('account detail') || lower.includes('profile')) {
    const res = await client.callTool({ name: 'get_customer_details', arguments: {} });
    const data = JSON.parse(res.content[0].text);
    return {
      reply: `Account holder: **${data.fullName}** (${data.email}).`,
      toolUsed: 'get_customer_details',
      data,
    };
  }

  const amountMatch = message.replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
  const amount = amountMatch ? Number(amountMatch[1]) : null;

  if (lower.includes('deposit') && amount) {
    const args = { amount, description: 'AI Assistant Deposit' };
    return {
      reply: `Please confirm that you want to deposit ₹${amount.toLocaleString('en-IN')} into your demo account.`,
      requiresConfirmation: true,
      pendingAction: {
        toolName: 'deposit_money',
        args,
        summary: formatActionSummary('deposit_money', args),
      },
    };
  }

  if (lower.includes('withdraw') && amount) {
    const args = { amount, description: 'AI Assistant Withdrawal' };
    return {
      reply: `Please confirm that you want to withdraw ₹${amount.toLocaleString('en-IN')} from your demo account.`,
      requiresConfirmation: true,
      pendingAction: {
        toolName: 'withdraw_money',
        args,
        summary: formatActionSummary('withdraw_money', args),
      },
    };
  }

  if (lower.includes('transfer') && amount) {
    const accMatch = message.match(/\b(BSAI\d{6,10})\b/i);
    if (!accMatch) {
      return {
        reply: 'Please specify the recipient demo account number (for example: `Transfer ₹2,000 to BSAI10000002`).',
      };
    }
    const args = {
      toAccountNumber: accMatch[1].toUpperCase(),
      amount,
      description: 'AI Assistant Transfer',
    };
    return {
      reply: `Please confirm that you want to transfer ₹${amount.toLocaleString('en-IN')} to **${args.toAccountNumber}**.`,
      requiresConfirmation: true,
      pendingAction: {
        toolName: 'transfer_money',
        args,
        summary: formatActionSummary('transfer_money', args),
      },
    };
  }

  return {
    reply:
      'I can help you check your balance, view recent transactions, list beneficiaries, or prepare a deposit, withdrawal, or transfer. Try asking: *"What is my current account balance?"* or *"Show my last 5 transactions."*',
  };
}

export async function handleAssistantChat(userId, message, history = [], authToken = null) {
  return withMcpClient(userId, authToken, async (client) => {
    const apiKey = process.env.LLM_API_KEY;
    if (!apiKey || apiKey === 'your-llm-api-key') {
      return runFallbackIntentRouter(client, message);
    }

    const { tools } = await client.listTools();
    const openAiTools = tools.map((t) => ({
      type: 'function',
      function: {
        name: t.name,
        description: t.description,
        parameters: t.inputSchema,
      },
    }));

    const baseUrl = (process.env.LLM_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
    const model = process.env.LLM_MODEL || 'gpt-4o-mini';

    const messages = [
      {
        role: 'system',
        content:
          'You are BankSphere AI, a helpful banking assistant. Always use the provided MCP tools to answer banking queries. Never invent balances or transactions. Currency is INR (₹).',
      },
      ...history.slice(-6),
      { role: 'user', content: message },
    ];

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        tools: openAiTools,
        tool_choice: 'auto',
      }),
    });

    if (!response.ok) {
      return runFallbackIntentRouter(client, message);
    }

    const completion = await response.json();
    const choice = completion.choices?.[0]?.message;

    if (!choice?.tool_calls?.length) {
      return { reply: choice?.content || 'How can I assist you with your BankSphere account?' };
    }

    const toolCall = choice.tool_calls[0];
    const toolName = toolCall.function.name;
    const args = JSON.parse(toolCall.function.arguments || '{}');

    if (MUTATING_TOOLS.has(toolName)) {
      return {
        reply: `Please confirm this banking operation before I execute it:`,
        requiresConfirmation: true,
        pendingAction: {
          toolName,
          args,
          summary: formatActionSummary(toolName, args),
        },
      };
    }

    const toolResult = await client.callTool({ name: toolName, arguments: args });
    const parsedData = JSON.parse(toolResult.content?.[0]?.text || '{}');

    const followUp = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          ...messages,
          choice,
          {
            role: 'tool',
            tool_call_id: toolCall.id,
            content: JSON.stringify(parsedData),
          },
        ],
      }),
    });

    const followUpJson = await followUp.json();
    return {
      reply: followUpJson.choices?.[0]?.message?.content || 'Here is the information from your account.',
      toolUsed: toolName,
      data: parsedData,
    };
  });
}
