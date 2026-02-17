import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { getPlan, getFeedbackForPlan, createFeedback, updatePlanStatus } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Card from '../components/Card';
import { AlertTriangle, CheckCircle, MessageSquare, Send, Star } from 'lucide-react';

const MEAL_ICONS = { breakfast: '🌅', lunch: '☀️', dinner: '🌙', snacks: '🍎' };

export default function PlanDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [plan, setPlan] = useState(null);
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fbForm, setFbForm] = useState({ comment: '', rating: 5 });
  const [sending, setSending] = useState(false);

  const isNutritionist = user?.role === 'nutritionist' || user?.role === 'admin';

  useEffect(() => {
    Promise.all([getPlan(id), getFeedbackForPlan(id)])
      .then(([pRes, fRes]) => { setPlan(pRes.data); setFeedbacks(fRes.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  const handleFeedback = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      await createFeedback({ diet_plan_id: parseInt(id), ...fbForm });
      const fRes = await getFeedbackForPlan(id);
      setFeedbacks(fRes.data);
      const pRes = await getPlan(id);
      setPlan(pRes.data);
      setFbForm({ comment: '', rating: 5 });
    } catch {}
    setSending(false);
  };

  const handleApprove = async () => {
    await updatePlanStatus(id, 'nutritionist_approved');
    const pRes = await getPlan(id);
    setPlan(pRes.data);
  };

  if (loading) return <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" /></div>;
  if (!plan) return <div className="p-6 text-center text-gray-500">Plan not found.</div>;

  const days = plan.plan_json?.days || [];

  return (
    <div className="max-w-6xl mx-auto p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">{plan.title} <span className="text-gray-400">v{plan.version}</span></h1>
          <p className="text-gray-500 text-sm">{Math.round(plan.daily_calories)} kcal/day · Protein {Math.round(plan.protein_g || 0)}g · Carbs {Math.round(plan.carbs_g || 0)}g · Fat {Math.round(plan.fat_g || 0)}g</p>
        </div>
        <div className="flex items-center gap-3">
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusColor(plan.status)}`}>
            {plan.status.replace(/_/g, ' ')}
          </span>
          {isNutritionist && plan.status !== 'nutritionist_approved' && (
            <button onClick={handleApprove} className="flex items-center gap-1 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700">
              <CheckCircle size={16} /> Approve
            </button>
          )}
        </div>
      </div>

      {/* Disclaimer */}
      {plan.disclaimer && (
        <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6">
          <AlertTriangle size={20} className="text-amber-500 mt-0.5 shrink-0" />
          <p className="text-sm text-amber-700">{plan.disclaimer}</p>
        </div>
      )}

      {/* Rationale */}
      {plan.rationale && (
        <Card title="Plan Rationale" className="mb-6">
          <p className="text-sm text-gray-600">{plan.rationale}</p>
        </Card>
      )}

      {/* 7-Day Plan */}
      <div className="space-y-4 mb-8">
        {days.map((day) => (
          <DayCard key={day.day} day={day} />
        ))}
      </div>

      {/* Feedback Section */}
      <Card title={`Feedback (${feedbacks.length})`} className="mb-6">
        {feedbacks.length > 0 && (
          <div className="space-y-4 mb-6">
            {feedbacks.map((fb) => (
              <div key={fb.id} className="border-l-4 border-emerald-400 pl-4 py-2">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-sm text-gray-800">{fb.nutritionist_name || 'Nutritionist'}</span>
                  {fb.rating && <span className="flex items-center gap-0.5 text-amber-500 text-sm"><Star size={14} /> {fb.rating}/5</span>}
                  <span className="text-xs text-gray-400">{new Date(fb.created_at).toLocaleString()}</span>
                </div>
                <p className="text-sm text-gray-600">{fb.comment}</p>
              </div>
            ))}
          </div>
        )}

        {isNutritionist && (
          <form onSubmit={handleFeedback} className="border-t pt-4">
            <h4 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-1"><MessageSquare size={16} /> Add Feedback</h4>
            <textarea
              className="w-full border border-gray-200 rounded-lg p-3 text-sm outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
              rows="3" placeholder="Write your feedback or recommendations..."
              value={fbForm.comment} onChange={(e) => setFbForm({ ...fbForm, comment: e.target.value })}
              required minLength={5}
            />
            <div className="flex items-center justify-between mt-3">
              <div className="flex items-center gap-2">
                <label className="text-sm text-gray-600">Rating:</label>
                <select className="border border-gray-200 rounded px-2 py-1 text-sm"
                  value={fbForm.rating} onChange={(e) => setFbForm({ ...fbForm, rating: parseInt(e.target.value) })}>
                  {[1,2,3,4,5].map((v) => <option key={v} value={v}>{v} ★</option>)}
                </select>
              </div>
              <button type="submit" disabled={sending}
                className="flex items-center gap-1 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 disabled:opacity-50">
                <Send size={14} /> Submit
              </button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}

function DayCard({ day }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors"
      >
        <span className="font-semibold text-gray-800">Day {day.day}</span>
        <div className="flex items-center gap-3">
          {day.total_calories && <span className="text-sm text-gray-500">{Math.round(day.total_calories)} kcal</span>}
          <span className="text-gray-400">{open ? '▲' : '▼'}</span>
        </div>
      </button>
      {open && (
        <div className="px-6 pb-5 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {['breakfast', 'lunch', 'dinner', 'snacks'].map((meal) => (
            <div key={meal} className="bg-gray-50 rounded-lg p-4">
              <h5 className="font-medium text-sm text-gray-700 mb-2">{MEAL_ICONS[meal]} {meal.charAt(0).toUpperCase() + meal.slice(1)}</h5>
              <ul className="space-y-2">
                {(day[meal] || []).map((item, i) => (
                  <li key={i} className="text-sm">
                    <span className="text-gray-800">{item.name}</span>
                    <div className="text-xs text-gray-400 mt-0.5">
                      {item.calories && `${Math.round(item.calories)} kcal`}
                      {item.protein_g && ` · P${Math.round(item.protein_g)}g`}
                      {item.carbs_g && ` · C${Math.round(item.carbs_g)}g`}
                      {item.fat_g && ` · F${Math.round(item.fat_g)}g`}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {day.notes && <p className="sm:col-span-2 lg:col-span-4 text-xs text-gray-500 italic">{day.notes}</p>}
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
