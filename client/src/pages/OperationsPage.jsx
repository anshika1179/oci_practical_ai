import { useEffect, useState } from 'react';
import { apiRequest, formatINR } from '../lib/api';

export default function OperationsPage() {
  const [tab, setTab] = useState('deposit');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [toAccountNumber, setToAccountNumber] = useState('');
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [balance, setBalance] = useState(null);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);

  async function loadContext() {
    try {
      const data = await apiRequest('/api/banking/dashboard');
      setBalance(data.customer?.accounts?.[0]?.balance ?? 0);
      setBeneficiaries(data.beneficiaries || []);
    } catch (err) {
      console.error(err);
    }
  }

  useEffect(() => {
    loadContext();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setStatusMsg({ type: '', text: '' });
    setLoading(true);
    try {
      const endpoint =
        tab === 'deposit'
          ? '/api/banking/deposit'
          : tab === 'withdraw'
          ? '/api/banking/withdraw'
          : '/api/banking/transfer';

      const payload =
        tab === 'transfer'
          ? { toAccountNumber, amount: Number(amount), description }
          : { amount: Number(amount), description };

      const res = await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      setBalance(res.newBalance);
      setStatusMsg({
        type: 'success',
        text: `Success! Reference: ${res.transaction.referenceId}. New Balance: ${formatINR(res.newBalance)}`,
      });
      setAmount('');
      setDescription('');
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Banking Operations</h1>
        <p className="text-sm text-slate-500">
          Available Balance:{' '}
          <span className="font-semibold text-emerald-900">
            {balance !== null ? formatINR(balance) : '...'}
          </span>
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex gap-2 border-b border-slate-200 pb-4 mb-5">
          {['deposit', 'withdraw', 'transfer'].map((t) => (
            <button
              key={t}
              onClick={() => {
                setTab(t);
                setStatusMsg({ type: '', text: '' });
              }}
              className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-colors cursor-pointer ${
                tab === t
                  ? 'bg-emerald-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {statusMsg.text && (
          <div
            className={`mb-4 p-3 rounded-lg text-sm border ${
              statusMsg.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {tab === 'transfer' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Recipient Account Number
              </label>
              <input
                type="text"
                required
                value={toAccountNumber}
                onChange={(e) => setToAccountNumber(e.target.value)}
                placeholder="BSAI10000002"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
              {beneficiaries.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {beneficiaries.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setToAccountNumber(b.accountNumber)}
                      className="text-xs px-2.5 py-1 bg-slate-100 hover:bg-slate-200 rounded-md text-slate-700 cursor-pointer"
                    >
                      {b.name} ({b.accountNumber})
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Amount (INR)</label>
            <input
              type="number"
              min="1"
              step="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="1000"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Description (Optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Monthly savings"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-emerald-900 hover:bg-emerald-800 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-60 cursor-pointer"
          >
            {loading ? 'Processing...' : `Confirm ${tab}`}
          </button>
        </form>
      </div>
    </div>
  );
}
