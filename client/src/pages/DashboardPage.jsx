import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownLeft, ArrowUpRight, Wallet, Activity, Bot } from 'lucide-react';
import { apiRequest, formatINR } from '../lib/api';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/api/banking/dashboard')
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-sm text-slate-500">Loading account overview...</div>;
  if (!data) return <div className="text-sm text-red-600">Failed to load dashboard.</div>;

  const account = data.customer?.accounts?.[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Welcome back, {data.customer.fullName}
          </h1>
          <p className="text-sm text-slate-500">
            Account No: <span className="font-mono font-medium text-slate-700">{account?.accountNumber}</span> •{' '}
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-100 text-emerald-800">
              {account?.status}
            </span>
          </p>
        </div>
        <Link
          to="/dashboard/assistant"
          className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-900 hover:bg-emerald-800 text-white rounded-lg text-sm font-medium transition-colors"
        >
          <Bot className="w-4 h-4" />
          Ask AI Assistant
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-emerald-950 text-white rounded-xl p-5">
          <div className="flex items-center justify-between text-emerald-300 text-xs font-medium mb-2">
            <span>CURRENT BALANCE</span>
            <Wallet className="w-4 h-4" />
          </div>
          <p className="text-2xl font-semibold">{formatINR(account?.balance)}</p>
          <p className="text-xs text-emerald-300 mt-1">{account?.accountType} Account</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
            <span>TOTAL DEPOSITS</span>
            <ArrowDownLeft className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="text-2xl font-semibold text-slate-900">{formatINR(data.stats.totalDeposits)}</p>
          <p className="text-xs text-slate-500 mt-1">Completed credits</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
            <span>TOTAL WITHDRAWALS</span>
            <ArrowUpRight className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-semibold text-slate-900">{formatINR(data.stats.totalWithdrawals)}</p>
          <p className="text-xs text-slate-500 mt-1">Completed debits</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
            <span>TRANSACTIONS</span>
            <Activity className="w-4 h-4 text-slate-600" />
          </div>
          <p className="text-2xl font-semibold text-slate-900">{data.stats.transactionCount}</p>
          <p className="text-xs text-slate-500 mt-1">Total recorded</p>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Recent Transactions</h2>
          <Link to="/dashboard/transactions" className="text-sm text-emerald-800 font-medium hover:underline">
            View all
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-5 py-3">Reference</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Description</th>
                <th className="px-5 py-3">Amount</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {data.recentTransactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-6 text-center text-slate-500">
                    No transactions yet.
                  </td>
                </tr>
              ) : (
                data.recentTransactions.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3 font-mono text-xs text-slate-600">{t.referenceId}</td>
                    <td className="px-5 py-3 font-medium text-slate-800">{t.type}</td>
                    <td className="px-5 py-3 text-slate-600">{t.description || '-'}</td>
                    <td className="px-5 py-3 font-semibold text-slate-900">{formatINR(t.amount)}</td>
                    <td className="px-5 py-3">
                      <span className="px-2 py-0.5 rounded text-xs font-medium bg-emerald-100 text-emerald-800">
                        {t.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-500 text-xs">
                      {new Date(t.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
