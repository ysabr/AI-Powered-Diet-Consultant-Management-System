import { useState, useEffect } from 'react';
import { createProgressLog, listMyLogs, getMyAnalytics } from '../services/api';
import Card from '../components/Card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { Plus, TrendingUp, Scale, CheckCircle } from 'lucide-react';

export default function ProgressPage() {
  const [logs, setLogs] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ log_date: new Date().toISOString().split('T')[0], weight_kg: '', adhered: true, notes: '' });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const load = async () => {
    try {
      const [lRes, aRes] = await Promise.all([listMyLogs(), getMyAnalytics()]);
      setLogs(lRes.data);
      setAnalytics(aRes.data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      await createProgressLog({
        ...form,
        weight_kg: form.weight_kg ? parseFloat(form.weight_kg) : null,
      });
      setMsg('Log saved!');
      setShowForm(false);
      setForm({ log_date: new Date().toISOString().split('T')[0], weight_kg: '', adhered: true, notes: '' });
      load();
    } catch (err) {
      setMsg(err.response?.data?.detail || 'Error saving log');
    }
    setSaving(false);
  };

  // Prepare chart data
  const weightData = [...logs]
    .filter((l) => l.weight_kg)
    .reverse()
    .map((l) => ({ date: l.log_date, weight: l.weight_kg }));

  const adherenceData = (analytics?.weekly_summaries || []).map((w) => ({
    week: w.week_start,
    rate: Math.round(w.adherence_rate * 100),
  }));

  if (loading) return <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" /></div>;

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Progress Tracking</h1>
          <p className="text-gray-500 text-sm">Log your daily weight and adherence</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700"
        >
          <Plus size={18} /> Log Today
        </button>
      </div>

      {msg && <div className="bg-emerald-50 text-emerald-700 text-sm rounded-lg p-3 mb-4">{msg}</div>}

      {/* Log Form */}
      {showForm && (
        <Card title="New Progress Log" className="mb-6">
          <form onSubmit={handleSubmit} className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
              <input type="date" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                value={form.log_date} onChange={(e) => setForm({ ...form, log_date: e.target.value })} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Weight (kg) <span className="text-gray-400">(optional)</span></label>
              <input type="number" step="0.1" min="30" max="300"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                value={form.weight_kg} onChange={(e) => setForm({ ...form, weight_kg: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Followed plan today?</label>
              <div className="flex gap-3 mt-1">
                <label className={`flex-1 text-center py-2 rounded-lg text-sm font-medium cursor-pointer transition-colors ${form.adhered ? 'bg-emerald-100 text-emerald-700 ring-2 ring-emerald-300' : 'bg-gray-100 text-gray-500'}`}>
                  <input type="radio" className="sr-only" checked={form.adhered} onChange={() => setForm({ ...form, adhered: true })} /> Yes ✓
                </label>
                <label className={`flex-1 text-center py-2 rounded-lg text-sm font-medium cursor-pointer transition-colors ${!form.adhered ? 'bg-red-100 text-red-700 ring-2 ring-red-300' : 'bg-gray-100 text-gray-500'}`}>
                  <input type="radio" className="sr-only" checked={!form.adhered} onChange={() => setForm({ ...form, adhered: false })} /> No ✗
                </label>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes <span className="text-gray-400">(optional)</span></label>
              <input type="text" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="How was your day?" />
            </div>
            <div className="sm:col-span-2">
              <button type="submit" disabled={saving}
                className="px-6 py-2 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 disabled:opacity-50">
                {saving ? 'Saving...' : 'Save Log'}
              </button>
            </div>
          </form>
        </Card>
      )}

      {/* Analytics Summary */}
      {analytics && analytics.total_logs > 0 && (
        <div className="grid sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-xl border p-5 text-center">
            <Scale size={24} className="mx-auto text-blue-500 mb-2" />
            <p className="text-2xl font-bold text-gray-800">{analytics.current_weight || '—'} kg</p>
            <p className="text-sm text-gray-500">Current Weight</p>
            {analytics.weight_change != null && (
              <p className={`text-xs mt-1 ${analytics.weight_change <= 0 ? 'text-emerald-600' : 'text-amber-600'}`}>
                {analytics.weight_change > 0 ? '+' : ''}{analytics.weight_change} kg total
              </p>
            )}
          </div>
          <div className="bg-white rounded-xl border p-5 text-center">
            <CheckCircle size={24} className="mx-auto text-emerald-500 mb-2" />
            <p className="text-2xl font-bold text-gray-800">{Math.round(analytics.overall_adherence_rate * 100)}%</p>
            <p className="text-sm text-gray-500">Overall Adherence</p>
          </div>
          <div className="bg-white rounded-xl border p-5 text-center">
            <TrendingUp size={24} className="mx-auto text-purple-500 mb-2" />
            <p className="text-2xl font-bold text-gray-800">{analytics.total_logs}</p>
            <p className="text-sm text-gray-500">Days Logged</p>
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        <Card title="Weight Trend">
          {weightData.length > 1 ? (
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={weightData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis domain={['auto', 'auto']} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="weight" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-center text-gray-400 py-12 text-sm">Log at least 2 weight entries to see the trend.</p>
          )}
        </Card>

        <Card title="Weekly Adherence">
          {adherenceData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={adherenceData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="week" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v) => `${v}%`} />
                <Bar dataKey="rate" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-center text-gray-400 py-12 text-sm">No weekly data yet.</p>
          )}
        </Card>
      </div>

      {/* Log History */}
      <Card title="Log History">
        {logs.length === 0 ? (
          <p className="text-center text-gray-400 py-8 text-sm">No logs yet. Start tracking your progress!</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 px-3 text-gray-500 font-medium">Date</th>
                  <th className="text-left py-2 px-3 text-gray-500 font-medium">Weight</th>
                  <th className="text-left py-2 px-3 text-gray-500 font-medium">Adhered</th>
                  <th className="text-left py-2 px-3 text-gray-500 font-medium">Notes</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-2 px-3">{l.log_date}</td>
                    <td className="py-2 px-3">{l.weight_kg ? `${l.weight_kg} kg` : '—'}</td>
                    <td className="py-2 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${l.adhered ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                        {l.adhered ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-gray-500">{l.notes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
