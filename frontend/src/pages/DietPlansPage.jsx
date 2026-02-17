import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { listMyPlans, generatePlan } from '../services/api';
import Card from '../components/Card';
import { Plus, Apple, RefreshCw } from 'lucide-react';

export default function DietPlansPage() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const load = () => {
    listMyPlans().then((r) => setPlans(r.data)).catch(() => {}).finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleGenerate = async () => {
    setGenerating(true);
    setError('');
    try {
      const res = await generatePlan();
      navigate(`/diet-plans/${res.data.id}`);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to generate plan. Make sure your profile is set up.');
    }
    setGenerating(false);
  };

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Diet Plans</h1>
          <p className="text-gray-500 text-sm">AI-generated personalized meal plans</p>
        </div>
        <button
          onClick={handleGenerate} disabled={generating}
          className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 disabled:opacity-50"
        >
          {generating ? <RefreshCw size={18} className="animate-spin" /> : <Plus size={18} />}
          Generate New Plan
        </button>
      </div>

      {error && <div className="bg-red-50 text-red-600 text-sm rounded-lg p-3 mb-4">{error}</div>}

      {loading ? (
        <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" /></div>
      ) : plans.length === 0 ? (
        <Card>
          <div className="text-center py-12">
            <Apple size={48} className="mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500 mb-4">No diet plans yet. Generate your first AI-powered meal plan!</p>
            <button
              onClick={handleGenerate} disabled={generating}
              className="px-6 py-2 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 disabled:opacity-50"
            >
              {generating ? 'Generating...' : 'Generate Plan'}
            </button>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {plans.map((p) => (
            <Link
              key={p.id} to={`/diet-plans/${p.id}`}
              className="block bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow p-5"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-gray-800">{p.title} <span className="text-gray-400 text-sm">v{p.version}</span></h3>
                  <p className="text-sm text-gray-500 mt-1">
                    {Math.round(p.daily_calories)} kcal/day · Created {new Date(p.created_at).toLocaleDateString()}
                  </p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColor(p.status)}`}>
                  {p.status.replace(/_/g, ' ')}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function statusColor(s) {
  const map = {
    ai_generated: 'bg-blue-100 text-blue-700',
    under_review: 'bg-yellow-100 text-yellow-700',
    nutritionist_approved: 'bg-green-100 text-green-700',
    revised: 'bg-purple-100 text-purple-700',
  };
  return map[s] || 'bg-gray-100 text-gray-700';
}
