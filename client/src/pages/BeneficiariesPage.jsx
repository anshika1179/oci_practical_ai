import { useEffect, useState } from 'react';
import { Trash2, UserPlus } from 'lucide-react';
import { apiRequest } from '../lib/api';

export default function BeneficiariesPage() {
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [form, setForm] = useState({ name: '', accountNumber: '', nickname: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function load() {
    const data = await apiRequest('/api/banking/beneficiaries');
    setBeneficiaries(data.beneficiaries || []);
  }

  useEffect(() => {
    load().catch(console.error);
  }, []);

  async function handleAdd(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiRequest('/api/banking/beneficiaries', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setForm({ name: '', accountNumber: '', nickname: '' });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id) {
    await apiRequest(`/api/banking/beneficiaries/${id}`, { method: 'DELETE' });
    await load();
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Saved Beneficiaries</h1>
        <p className="text-sm text-slate-500">Manage demo accounts for quick fund transfers</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-neutral-900" />
          Add New Beneficiary
        </h2>
        {error && (
          <div className="mb-3 p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            required
            placeholder="Full Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="text"
            required
            placeholder="Account No (e.g. BSAI10000002)"
            value={form.accountNumber}
            onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
          />
          <input
            type="text"
            placeholder="Nickname (Optional)"
            value={form.nickname}
            onChange={(e) => setForm({ ...form, nickname: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-neutral-900 hover:bg-neutral-800 text-white rounded-lg text-sm font-medium cursor-pointer"
          >
            {loading ? 'Saving...' : 'Add Beneficiary'}
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {beneficiaries.map((b) => (
          <div
            key={b.id}
            className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between"
          >
            <div>
              <p className="font-semibold text-slate-900">
                {b.name} {b.nickname ? <span className="text-xs text-slate-500">({b.nickname})</span> : null}
              </p>
              <p className="text-xs font-mono text-neutral-900 mt-0.5">{b.accountNumber}</p>
              <p className="text-xs text-slate-500">{b.bankName}</p>
            </div>
            <button
              onClick={() => handleDelete(b.id)}
              className="p-2 text-slate-400 hover:text-red-600 rounded-lg cursor-pointer"
              title="Remove beneficiary"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
