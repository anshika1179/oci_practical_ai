import { useState } from 'react';
import { Bot, Send, CheckCircle2, XCircle, Wrench } from 'lucide-react';
import { apiRequest, formatINR } from '../lib/api';

const SAMPLE_PROMPTS = [
  'What is my current account balance?',
  'Show my last 5 transactions',
  'Deposit ₹1,000 into my demo account',
  'Withdraw ₹500',
  'Transfer ₹2,000 to BSAI10000002',
];

export default function AssistantPage() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hello! I am BankSphere AI, connected to your account via MCP tools. Ask me about your balance, transactions, beneficiaries, or request a deposit, withdrawal, or transfer.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  async function sendMessage(text) {
    const prompt = (text || input).trim();
    if (!prompt || loading) return;

    const userMsg = { role: 'user', content: prompt };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await apiRequest('/api/assistant/chat', {
        method: 'POST',
        body: JSON.stringify({ message: prompt }),
      });

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.reply,
          toolUsed: res.toolUsed,
          data: res.data,
          pendingAction: res.requiresConfirmation ? res.pendingAction : null,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: `Error: ${err.message}` },
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirm(idx, pendingAction) {
    setLoading(true);
    try {
      const res = await apiRequest('/api/assistant/confirm', {
        method: 'POST',
        body: JSON.stringify({
          toolName: pendingAction.toolName,
          args: pendingAction.args,
        }),
      });

      setMessages((prev) =>
        prev.map((m, i) => (i === idx ? { ...m, pendingAction: null, confirmed: true } : m))
      );

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `Executed **${res.toolName}** successfully! New Balance: **${formatINR(
            res.result.newBalance
          )}** (Ref: \`${res.result.transaction?.referenceId}\`).`,
          toolUsed: res.toolName,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: `Action failed: ${err.message}` },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleCancel(idx) {
    setMessages((prev) =>
      prev.map((m, i) => (i === idx ? { ...m, pendingAction: null, cancelled: true } : m))
    );
  }

  return (
    <div className="max-w-3xl flex flex-col h-[calc(100vh-8rem)]">
      <div className="mb-4">
        <h1 className="text-2xl font-semibold text-slate-900 flex items-center gap-2">
          <Bot className="w-6 h-6 text-neutral-900" />
          AI Banking Assistant
        </h1>
        <p className="text-sm text-slate-500">
          Powered by MCP tools with mandatory confirmation for balance-changing operations
        </p>
      </div>

      <div className="flex flex-wrap gap-2 mb-3">
        {SAMPLE_PROMPTS.map((p) => (
          <button
            key={p}
            onClick={() => sendMessage(p)}
            className="text-xs px-3 py-1.5 bg-white border border-slate-200 hover:border-neutral-900 rounded-full text-slate-700 cursor-pointer"
          >
            {p}
          </button>
        ))}
      </div>

      <div className="flex-1 bg-white border border-slate-200 rounded-xl p-4 overflow-y-auto space-y-4">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-xl px-4 py-3 text-sm ${
                m.role === 'user'
                  ? 'bg-neutral-900 text-white'
                  : 'bg-slate-100 text-slate-800'
              }`}
            >
              {m.toolUsed && (
                <div className="flex items-center gap-1.5 text-xs text-neutral-900 font-medium mb-1">
                  <Wrench className="w-3.5 h-3.5" />
                  MCP Tool: {m.toolUsed}
                </div>
              )}

              <p className="whitespace-pre-wrap">{m.content}</p>

              {m.data?.transactions && (
                <div className="mt-2 space-y-1.5">
                  {m.data.transactions.map((t) => (
                    <div
                      key={t.id}
                      className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs flex justify-between"
                    >
                      <span>
                        <strong className="text-slate-900">{t.type}</strong> — {t.description}
                      </span>
                      <span className="font-semibold text-slate-900">{formatINR(t.amount)}</span>
                    </div>
                  ))}
                </div>
              )}

              {m.pendingAction && (
                <div className="mt-3 p-3 bg-white border border-amber-300 rounded-lg space-y-2">
                  <p className="text-xs font-semibold text-amber-900">Confirmation Required</p>
                  <p className="text-xs text-slate-700">{m.pendingAction.summary}</p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleConfirm(idx, m.pendingAction)}
                      disabled={loading}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-neutral-900 text-white rounded-md text-xs font-medium hover:bg-neutral-800 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Confirm & Execute
                    </button>
                    <button
                      onClick={() => handleCancel(idx)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-200 text-slate-700 rounded-md text-xs font-medium hover:bg-slate-300 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {m.cancelled && (
                <p className="mt-1 text-xs text-slate-500 italic">Operation cancelled by user.</p>
              )}
            </div>
          </div>
        ))}
        {loading && <div className="text-xs text-slate-500">Thinking & invoking MCP tools...</div>}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="mt-3 flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask BankSphere AI..."
          className="flex-1 px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2.5 bg-neutral-900 hover:bg-neutral-800 text-white rounded-xl text-sm font-medium flex items-center gap-1.5 cursor-pointer"
        >
          <Send className="w-4 h-4" />
          Send
        </button>
      </form>
    </div>
  );
}
