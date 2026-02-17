import { useState, useEffect } from 'react';
import { listUsers, getUserProfile, listUserPlans, getUserAnalytics, getPlan } from '../services/api';
import Card from '../components/Card';
import { Link, useNavigate } from 'react-router-dom';
import { Users, Search, ChevronRight, Eye } from 'lucide-react';

export default function NutritionistPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [profile, setProfile] = useState(null);
  const [plans, setPlans] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    listUsers()
      .then((r) => setUsers(r.data.filter((u) => u.role === 'user')))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const selectUser = async (u) => {
    setSelected(u);
    try {
      const [pRes, plRes, aRes] = await Promise.allSettled([
        getUserProfile(u.id),
        listUserPlans(u.id),
        getUserAnalytics(u.id),
      ]);
      setProfile(pRes.status === 'fulfilled' ? pRes.value.data : null);
      setPlans(plRes.status === 'fulfilled' ? plRes.value.data : []);
      setAnalytics(aRes.status === 'fulfilled' ? aRes.value.data : null);
    } catch {}
  };

  const filtered = users.filter(
    (u) => u.full_name.toLowerCase().includes(search.toLowerCase()) || u.username.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto p-6">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Patient Management</h1>

      <div className="grid md:grid-cols-3 gap-6">
        {/* User List */}
        <Card title={`Patients (${users.length})`} className="md:col-span-1">
          <div className="mb-3">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-2.5 text-gray-400" />
              <input
                type="text" placeholder="Search patients..."
                className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                value={search} onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          {loading ? (
            <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-emerald-600" /></div>
          ) : filtered.length === 0 ? (
            <p className="text-center text-gray-400 py-6 text-sm">No patients found.</p>
          ) : (
            <div className="space-y-1 max-h-[500px] overflow-y-auto">
              {filtered.map((u) => (
                <button
                  key={u.id}
                  onClick={() => selectUser(u)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors flex items-center justify-between ${
                    selected?.id === u.id ? 'bg-emerald-50 text-emerald-700' : 'hover:bg-gray-50 text-gray-700'
                  }`}
                >
                  <div>
                    <p className="font-medium">{u.full_name}</p>
                    <p className="text-xs text-gray-400">@{u.username}</p>
                  </div>
                  <ChevronRight size={16} className="text-gray-300" />
                </button>
              ))}
            </div>
          )}
        </Card>

        {/* Detail Panel */}
        <div className="md:col-span-2 space-y-6">
          {!selected ? (
            <Card>
              <div className="text-center py-16">
                <Users size={48} className="mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500">Select a patient to view their details</p>
              </div>
            </Card>
          ) : (
            <>
              {/* Profile */}
              <Card title={`${selected.full_name}'s Profile`}>
                {!profile ? (
                  <p className="text-gray-400 text-sm">This user hasn't created a profile yet.</p>
                ) : (
                  <div className="grid sm:grid-cols-3 gap-4 text-sm">
                    <InfoItem label="Age" value={profile.age} />
                    <InfoItem label="Gender" value={profile.gender} />
                    <InfoItem label="Height" value={`${profile.height_cm} cm`} />
                    <InfoItem label="Weight" value={`${profile.weight_kg} kg`} />
                    <InfoItem label="Activity" value={profile.activity_level.replace(/_/g, ' ')} />
                    <InfoItem label="Diet Type" value={profile.diet_type} />
                    <InfoItem label="Goal" value={profile.health_goal.replace(/_/g, ' ')} />
                    <InfoItem label="Daily Calories" value={`${Math.round(profile.daily_calories || 0)} kcal`} highlight />
                    <InfoItem label="Allergies" value={profile.allergies?.join(', ') || 'None'} />
                  </div>
                )}
              </Card>

              {/* Analytics */}
              {analytics && analytics.total_logs > 0 && (
                <Card title="Analytics">
                  <div className="grid sm:grid-cols-4 gap-4 text-center text-sm">
                    <div className="bg-blue-50 rounded-lg p-3">
                      <p className="text-blue-700 font-bold text-xl">{analytics.current_weight || '—'} kg</p>
                      <p className="text-gray-500 text-xs">Current Weight</p>
                    </div>
                    <div className="bg-emerald-50 rounded-lg p-3">
                      <p className="text-emerald-700 font-bold text-xl">{Math.round(analytics.overall_adherence_rate * 100)}%</p>
                      <p className="text-gray-500 text-xs">Adherence</p>
                    </div>
                    <div className="bg-purple-50 rounded-lg p-3">
                      <p className="text-purple-700 font-bold text-xl">{analytics.total_logs}</p>
                      <p className="text-gray-500 text-xs">Days Logged</p>
                    </div>
                    <div className={`rounded-lg p-3 ${(analytics.weight_change || 0) <= 0 ? 'bg-green-50' : 'bg-amber-50'}`}>
                      <p className={`font-bold text-xl ${(analytics.weight_change || 0) <= 0 ? 'text-green-700' : 'text-amber-700'}`}>
                        {analytics.weight_change != null ? `${analytics.weight_change > 0 ? '+' : ''}${analytics.weight_change} kg` : '—'}
                      </p>
                      <p className="text-gray-500 text-xs">Weight Change</p>
                    </div>
                  </div>
                </Card>
              )}

              {/* Plans */}
              <Card title={`Diet Plans (${plans.length})`}>
                {plans.length === 0 ? (
                  <p className="text-gray-400 text-sm">No diet plans yet.</p>
                ) : (
                  <div className="space-y-2">
                    {plans.map((p) => (
                      <div key={p.id} className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-3">
                        <div>
                          <p className="text-sm font-medium text-gray-800">{p.title} v{p.version}</p>
                          <p className="text-xs text-gray-500">{Math.round(p.daily_calories)} kcal · {new Date(p.created_at).toLocaleDateString()}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColor(p.status)}`}>
                            {p.status.replace(/_/g, ' ')}
                          </span>
                          <button
                            onClick={() => navigate(`/diet-plans/${p.id}`)}
                            className="p-1.5 text-gray-400 hover:text-emerald-600 transition-colors"
                          >
                            <Eye size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function InfoItem({ label, value, highlight }) {
  return (
    <div>
      <p className="text-xs text-gray-400">{label}</p>
      <p className={`font-medium capitalize ${highlight ? 'text-emerald-700' : 'text-gray-800'}`}>{value}</p>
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
