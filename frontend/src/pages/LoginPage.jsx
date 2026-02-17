import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { login as loginApi, register as registerApi, getMe } from '../services/api';
import { UtensilsCrossed } from 'lucide-react';

export default function LoginPage() {
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ username: '', password: '', email: '', full_name: '', role: 'user' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { loginUser } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isRegister) {
        await registerApi(form);
      }
      const res = await loginApi({ username: form.username, password: form.password });

      // Store token BEFORE calling getMe so the interceptor can attach it
      localStorage.setItem('token', res.data.access_token);

      const meRes = await getMe();
      loginUser(res.data.access_token, meRes.data);
      navigate('/dashboard');
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (Array.isArray(detail)) {
        setError(detail.map((e) => e.msg || e.message || JSON.stringify(e)).join('. '));
      } else {
        setError(detail || 'Something went wrong');
      }
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3 mb-4">
            <div className="bg-emerald-600 text-white p-3 rounded-xl">
              <UtensilsCrossed size={32} />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-gray-800">AI Diet Consultant</h1>
          <p className="text-gray-500 mt-2">Personalized nutrition powered by AI</p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-6">
            {isRegister ? 'Create Account' : 'Welcome Back'}
          </h2>

          {error && (
            <div className="bg-red-50 text-red-600 text-sm rounded-lg p-3 mb-4">{error}</div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <>
                <input
                  type="text" placeholder="Full Name" required minLength={2}
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                  value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                />
                <input
                  type="email" placeholder="Email" required
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                  value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
                <select
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none text-gray-600"
                  value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}
                >
                  <option value="user">User (Patient)</option>
                  <option value="nutritionist">Nutritionist</option>
                </select>
              </>
            )}
            <input
              type="text" placeholder="Username" required minLength={3}
              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
              value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })}
            />
            <input
              type="password" placeholder={isRegister ? 'Password (min 8 characters)' : 'Password'} required minLength={isRegister ? 8 : undefined}
              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
              value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
            <button
              type="submit" disabled={loading}
              className="w-full py-3 bg-emerald-600 text-white rounded-lg font-semibold hover:bg-emerald-700 transition-colors disabled:opacity-50"
            >
              {loading ? 'Please wait...' : isRegister ? 'Create Account' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-gray-500">
            {isRegister ? 'Already have an account?' : "Don't have an account?"}
            <button
              onClick={() => { setIsRegister(!isRegister); setError(''); }}
              className="ml-1 text-emerald-600 font-medium hover:underline"
            >
              {isRegister ? 'Sign In' : 'Register'}
            </button>
          </div>

          {!isRegister && (
            <div className="mt-4 p-3 bg-gray-50 rounded-lg text-xs text-gray-500">
              <p className="font-medium mb-1">Demo Accounts:</p>
              <p>Admin: <code className="text-emerald-700">admin</code> / <code className="text-emerald-700">admin123</code></p>
              <p>Nutritionist: <code className="text-emerald-700">nutritionist</code> / <code className="text-emerald-700">nutri123</code></p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
