import test from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createBankSphereMcpServer } from '../src/mcp/mcpServer.js';

test('MCP Server registers all 9 required BankSphere tools', async () => {
  const server = createBankSphereMcpServer('000000000000000000000001');
  const client = new Client({ name: 'test-client', version: '1.0.0' });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

  await server.connect(serverTransport);
  await client.connect(clientTransport);

  const { tools } = await client.listTools();
  const names = tools.map((t) => t.name);

  const expected = [
    'get_account_details',
    'check_balance',
    'get_customer_details',
    'get_transactions',
    'deposit_money',
    'withdraw_money',
    'transfer_money',
    'create_beneficiary',
    'get_beneficiaries',
  ];

  for (const name of expected) {
    assert.ok(names.includes(name), `Missing MCP tool: ${name}`);
  }

  await client.close();
  await server.close();
});
