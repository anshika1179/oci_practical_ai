import { useEffect, useState } from 'react';
import { apiRequest, formatINR } from '../lib/api';

export default function AdminPage() {
  const [stats, setStats] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  async function loadAll() {
    setLoading(true);
    try {
      const [s, c, t] = await Promise.all([
        apiRequest('/api/admin/stats'),
        apiRequest('/api/admin/customers'),
        apiRequest('/api/admin/transactions'),
      ]);
      setStats(s);
      setCustomers(c.customers || []);
      setTransactions(t.transactions || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function updateStatus(accountId, status) {
    await apiRequest(`/api/admin/accounts/${accountId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await loadAll();
  }

  if (loading) return <div className="text-sm text-slate-500">Loading admin console...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Admin Console</h1>
        <p className="text-sm text-slate-500">Manage demo customers, accounts, and system activity</p>
      </div>

      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-emerald-950 text-white rounded-xl p-5">
            <p className="text-xs text-emerald-300 font-medium">TOTAL BANK LIQUIDITY</p>
            <p className="text-2xl font-semibold mt-1">{formatINR(stats.totalBankLiquidity)}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500 font-medium">TOTAL CUSTOMERS</p>
            <p className="text-2xl font-semibold text-slate-900 mt-1">{stats.totalCustomers}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500 font-medium">TOTAL ACCOUNTS</p>
            <p className="text-2xl font-semibold text-slate-900 mt-1">{stats.totalAccounts}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500 font-medium">TOTAL TRANSACTIONS</p>
            <p className="text-2xl font-semibold text-slate-900 mt-1">{stats.totalTransactions}</p>
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 font-semibold text-slate-900">
          Customer Accounts
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Account No</th>
                <th className="px-5 py-3">Balance</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {customers.map((c) => (
                <tr key={c.id}>
                  <td className="px-5 py-3">
                    <p className="font-medium text-slate-900">{c.fullName}</p>
                    <p className="text-xs text-slate-500">{c.email}</p>
                  </td>
                  <td className="px-5 py-3 font-mono text-xs">{c.account?.accountNumber || '-'}</td>
                  <td className="px-5 py-3 font-semibold">{formatINR(c.account?.balance)}</td>
                  <td className="px-5 py-3">
                    <span className="px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-800">
                      {c.account?.status}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    {c.account && (
                      <select
                        value={c.account.status}
                        onChange={(e) => updateStatus(c.account.id, e.target.value)}
                        className="px-2 py-1 border border-slate-300 rounded text-xs bg-white"
                      >
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="FROZEN">FROZEN</option>
                        <option value="CLOSED">CLOSED</option>
                      </select>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 font-semibold text-slate-900">
          Recent System Transactions
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-5 py-3">Reference</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Amount</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {transactions.slice(0, 10).map((t) => (
                <tr key={t.id}>
                  <td className="px-5 py-3 font-mono text-xs">{t.referenceId}</td>
                  <td className="px-5 py-3 font-medium">{t.type}</td>
                  <td className="px-5 py-3 font-semibold">{formatINR(t.amount)}</td>
                  <td className="px-5 py-3 text-xs">{t.status}</td>
                  <td className="px-5 py-3 text-xs text-slate-500">
                    {new Date(t.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
