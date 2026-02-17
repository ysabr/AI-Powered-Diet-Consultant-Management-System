import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getMyProfile, createProfile, updateProfile } from '../services/api';
import Card from '../components/Card';
import { Save, RefreshCw } from 'lucide-react';

const ACTIVITY_LEVELS = [
  { value: 'sedentary', label: 'Sedentary (office job, little exercise)' },
  { value: 'lightly_active', label: 'Lightly Active (light exercise 1-3 days/week)' },
  { value: 'moderately_active', label: 'Moderately Active (moderate exercise 3-5 days/week)' },
  { value: 'very_active', label: 'Very Active (hard exercise 6-7 days/week)' },
  { value: 'extra_active', label: 'Extra Active (very hard exercise or physical job)' },
];

const DIET_TYPES = [
  { value: 'standard', label: 'Standard' },
  { value: 'vegetarian', label: 'Vegetarian' },
  { value: 'vegan', label: 'Vegan' },
  { value: 'halal', label: 'Halal' },
  { value: 'keto', label: 'Keto' },
  { value: 'mediterranean', label: 'Mediterranean' },
];

const HEALTH_GOALS = [
  { value: 'weight_loss', label: 'Weight Loss' },
  { value: 'weight_gain', label: 'Weight Gain' },
  { value: 'maintenance', label: 'Weight Maintenance' },
];

const COMMON_ALLERGIES = ['peanuts', 'tree nuts', 'milk', 'eggs', 'wheat', 'soy', 'fish', 'shellfish', 'sesame', 'gluten'];

export default function ProfilePage() {
  const { user } = useAuth();
  const [form, setForm] = useState({
    age: '', gender: 'male', height_cm: '', weight_kg: '',
    activity_level: 'moderately_active', diet_type: 'standard',
    allergies: [], health_goal: 'maintenance',
  });
  const [existing, setExisting] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    getMyProfile()
      .then((r) => {
        setExisting(r.data);
        setForm({
          age: r.data.age,
          gender: r.data.gender,
          height_cm: r.data.height_cm,
          weight_kg: r.data.weight_kg,
          activity_level: r.data.activity_level,
          diet_type: r.data.diet_type,
          allergies: r.data.allergies || [],
          health_goal: r.data.health_goal,
        });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      const payload = {
        ...form,
        age: parseInt(form.age),
        height_cm: parseFloat(form.height_cm),
        weight_kg: parseFloat(form.weight_kg),
      };
      if (existing) {
        const res = await updateProfile(payload);
        setExisting(res.data);
        setMsg('Profile updated! Nutrition targets recalculated.');
      } else {
        const res = await createProfile(payload);
        setExisting(res.data);
        setMsg('Profile created! Your nutrition targets have been calculated.');
      }
    } catch (err) {
      setMsg(err.response?.data?.detail || 'Error saving profile');
    }
    setSaving(false);
  };

  const toggleAllergy = (a) => {
    setForm((f) => ({
      ...f,
      allergies: f.allergies.includes(a) ? f.allergies.filter((x) => x !== a) : [...f.allergies, a],
    }));
  };

  if (loading) return <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" /></div>;

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">
        {existing ? 'Edit Your Profile' : 'Create Your Profile'}
      </h1>

      <form onSubmit={handleSubmit}>
        <div className="grid md:grid-cols-2 gap-6">
          <Card title="Personal Information">
            <div className="space-y-4">
              <Field label="Age" type="number" min="13" max="120" value={form.age} onChange={(v) => setForm({ ...form, age: v })} />
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
                <select className="input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
              <Field label="Height (cm)" type="number" min="100" max="250" step="0.1" value={form.height_cm} onChange={(v) => setForm({ ...form, height_cm: v })} />
              <Field label="Weight (kg)" type="number" min="30" max="300" step="0.1" value={form.weight_kg} onChange={(v) => setForm({ ...form, weight_kg: v })} />
            </div>
          </Card>

          <Card title="Diet & Goals">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Activity Level</label>
                <select className="input" value={form.activity_level} onChange={(e) => setForm({ ...form, activity_level: e.target.value })}>
                  {ACTIVITY_LEVELS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Diet Type</label>
                <select className="input" value={form.diet_type} onChange={(e) => setForm({ ...form, diet_type: e.target.value })}>
                  {DIET_TYPES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Health Goal</label>
                <select className="input" value={form.health_goal} onChange={(e) => setForm({ ...form, health_goal: e.target.value })}>
                  {HEALTH_GOALS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
                </select>
              </div>
            </div>
          </Card>

          <Card title="Allergies" className="md:col-span-2">
            <div className="flex flex-wrap gap-2">
              {COMMON_ALLERGIES.map((a) => (
                <button
                  key={a} type="button" onClick={() => toggleAllergy(a)}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                    form.allergies.includes(a)
                      ? 'bg-red-100 text-red-700 ring-2 ring-red-300'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>
          </Card>

          {existing && (
            <Card title="Computed Nutrition Targets" className="md:col-span-2">
              <div className="grid sm:grid-cols-3 md:grid-cols-6 gap-4 text-center">
                <NutritionStat label="BMR" value={`${Math.round(existing.bmr)} kcal`} />
                <NutritionStat label="TDEE" value={`${Math.round(existing.tdee)} kcal`} />
                <NutritionStat label="Daily Target" value={`${Math.round(existing.daily_calories)} kcal`} highlight />
                <NutritionStat label="Protein" value={`${Math.round(existing.protein_g)}g`} />
                <NutritionStat label="Carbs" value={`${Math.round(existing.carbs_g)}g`} />
                <NutritionStat label="Fat" value={`${Math.round(existing.fat_g)}g`} />
              </div>
            </Card>
          )}
        </div>

        {msg && (
          <div className={`mt-4 p-3 rounded-lg text-sm ${msg.includes('Error') ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-700'}`}>
            {msg}
          </div>
        )}

        <div className="mt-6 flex gap-3">
          <button
            type="submit" disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 disabled:opacity-50"
          >
            {saving ? <RefreshCw size={18} className="animate-spin" /> : <Save size={18} />}
            {existing ? 'Update Profile' : 'Create Profile'}
          </button>
        </div>
      </form>

      <style>{`
        .input { width: 100%; padding: 0.625rem 0.875rem; border: 1px solid #e5e7eb; border-radius: 0.5rem; outline: none; font-size: 0.875rem; }
        .input:focus { box-shadow: 0 0 0 2px rgb(16 185 129 / 0.3); border-color: transparent; }
      `}</style>
    </div>
  );
}

function Field({ label, type, value, onChange, ...props }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <input type={type} className="input" value={value} onChange={(e) => onChange(e.target.value)} required {...props} />
    </div>
  );
}

function NutritionStat({ label, value, highlight }) {
  return (
    <div className={`p-3 rounded-lg ${highlight ? 'bg-emerald-50' : 'bg-gray-50'}`}>
      <p className="text-xs text-gray-500">{label}</p>
      <p className={`text-lg font-bold ${highlight ? 'text-emerald-700' : 'text-gray-800'}`}>{value}</p>
    </div>
  );
}
