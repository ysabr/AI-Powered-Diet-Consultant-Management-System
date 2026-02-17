import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getMyProfile, listMyPlans, getMyAnalytics } from '../services/api';
import { Link } from 'react-router-dom';
import StatCard from '../components/StatCard';
import Card from '../components/Card';
import { Target, Flame, TrendingDown, TrendingUp, Activity, Apple, Scale, CheckCircle } from 'lucide-react';

export default function DashboardPage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [plans, setPlans] = useState([]);
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [pRes, plRes, aRes] = await Promise.allSettled([
          getMyProfile(),
          listMyPlans(),
          getMyAnalytics(),
        ]);
        if (pRes.status === 'fulfilled') setProfile(pRes.value.data);
        if (plRes.status === 'fulfilled') setPlans(plRes.value.data);
        if (aRes.status === 'fulfilled') setAnalytics(aRes.value.data);
      } catch {}
    };
    if (user?.role === 'user') load();
  }, [user]);

  const isNutritionist = user?.role === 'nutritionist' || user?.role === 'admin';

  if (isNutritionist) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Welcome, {user.full_name}</h1>
        <p className="text-gray-500 mb-8">Nutritionist Dashboard</p>
        <div className="grid md:grid-cols-2 gap-6">
          <Link to="/nutritionist">
            <Card title="Patient Management" className="hover:shadow-md transition-shadow cursor-pointer">
              <p className="text-gray-500">View and manage patient profiles, diet plans, and progress logs.</p>
            </Card>
          </Link>
          <Link to="/diet-plans">
            <Card title="My Diet Plans" className="hover:shadow-md transition-shadow cursor-pointer">
              <p className="text-gray-500">View AI-generated plans awaiting your review and feedback.</p>
            </Card>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      <h1 className="text-2xl font-bold text-gray-800 mb-2">Welcome, {user?.full_name}</h1>
      <p className="text-gray-500 mb-8">Here's your nutrition overview</p>

      {!profile ? (
        <Card>
          <div className="text-center py-8">
            <p className="text-gray-500 mb-4">You haven't set up your profile yet.</p>
            <Link to="/profile" className="px-6 py-2 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700">
              Create Profile
            </Link>
          </div>
        </Card>
      ) : (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <StatCard
              icon={<Flame size={24} />} label="Daily Calories" color="amber"
              value={`${Math.round(profile.daily_calories || 0)} kcal`}
              sub={`BMR: ${Math.round(profile.bmr || 0)} | TDEE: ${Math.round(profile.tdee || 0)}`}
            />
            <StatCard
              icon={<Target size={24} />} label="Goal" color="emerald"
              value={profile.health_goal.replace('_', ' ')}
              sub={`${profile.diet_type} diet`}
            />
            <StatCard
              icon={<Scale size={24} />} label="Current Weight" color="blue"
              value={`${analytics?.current_weight || profile.weight_kg} kg`}
              sub={analytics?.weight_change != null ? `${analytics.weight_change > 0 ? '+' : ''}${analytics.weight_change} kg total` : null}
            />
            <StatCard
              icon={<CheckCircle size={24} />} label="Adherence" color="purple"
              value={`${Math.round((analytics?.overall_adherence_rate || 0) * 100)}%`}
              sub={`${analytics?.total_logs || 0} days logged`}
            />
          </div>

          <div className="grid md:grid-cols-3 gap-4 mb-8">
            <Card title="Macros (daily)">
              <div className="space-y-3">
                <MacroBar label="Protein" value={profile.protein_g} color="bg-blue-500" />
                <MacroBar label="Carbs" value={profile.carbs_g} color="bg-amber-500" />
                <MacroBar label="Fat" value={profile.fat_g} color="bg-rose-500" />
              </div>
            </Card>

            <Card title="Recent Plans" actions={
              <Link to="/diet-plans" className="text-sm text-emerald-600 hover:underline">View all</Link>
            }>
              {plans.length === 0 ? (
                <p className="text-gray-400 text-sm">No plans yet. Generate your first!</p>
              ) : (
                <ul className="space-y-2">
                  {plans.slice(0, 3).map((p) => (
                    <li key={p.id} className="flex justify-between items-center text-sm">
                      <Link to={`/diet-plans/${p.id}`} className="text-emerald-600 hover:underline">
                        {p.title} v{p.version}
                      </Link>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColor(p.status)}`}>
                        {p.status.replace('_', ' ')}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card title="Quick Actions">
              <div className="space-y-3">
                <Link to="/diet-plans" className="block w-full text-center py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700">
                  Generate Diet Plan
                </Link>
                <Link to="/progress" className="block w-full text-center py-2 border border-emerald-600 text-emerald-600 rounded-lg text-sm font-medium hover:bg-emerald-50">
                  Log Progress
                </Link>
                <Link to="/profile" className="block w-full text-center py-2 border border-gray-300 text-gray-600 rounded-lg text-sm font-medium hover:bg-gray-50">
                  Update Profile
                </Link>
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function MacroBar({ label, value, color }) {
  const max = 300;
  const pct = Math.min((value / max) * 100, 100);
  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className="text-gray-600">{label}</span>
        <span className="font-medium">{Math.round(value)}g</span>
      </div>
      <div className="w-full bg-gray-100 rounded-full h-2">
        <div className={`${color} h-2 rounded-full transition-all`} style={{ width: `${pct}%` }} />
      </div>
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
