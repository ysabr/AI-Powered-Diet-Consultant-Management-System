import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UtensilsCrossed, LogOut, User, LayoutDashboard, Apple, Activity, Users, MessageSquare } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) return null;

  const isNutritionist = user.role === 'nutritionist' || user.role === 'admin';

  return (
    <nav className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center gap-8">
            <Link to="/dashboard" className="flex items-center gap-2 text-emerald-600 font-bold text-lg">
              <UtensilsCrossed size={24} />
              <span className="hidden sm:inline">DietAI</span>
            </Link>
            <div className="hidden md:flex items-center gap-1">
              <NavLink to="/dashboard" icon={<LayoutDashboard size={18} />} label="Dashboard" />
              <NavLink to="/profile" icon={<User size={18} />} label="Profile" />
              <NavLink to="/diet-plans" icon={<Apple size={18} />} label="Diet Plans" />
              <NavLink to="/progress" icon={<Activity size={18} />} label="Progress" />
              {isNutritionist && (
                <NavLink to="/nutritionist" icon={<Users size={18} />} label="Patients" />
              )}
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:block text-sm text-gray-600">
              <span className="font-medium">{user.full_name}</span>
              <span className="ml-2 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700 capitalize">
                {user.role}
              </span>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1 text-gray-500 hover:text-red-600 transition-colors text-sm"
            >
              <LogOut size={18} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
        {/* Mobile nav */}
        <div className="md:hidden flex gap-1 pb-2 overflow-x-auto">
          <NavLink to="/dashboard" icon={<LayoutDashboard size={16} />} label="Dashboard" />
          <NavLink to="/profile" icon={<User size={16} />} label="Profile" />
          <NavLink to="/diet-plans" icon={<Apple size={16} />} label="Plans" />
          <NavLink to="/progress" icon={<Activity size={16} />} label="Progress" />
          {isNutritionist && (
            <NavLink to="/nutritionist" icon={<Users size={16} />} label="Patients" />
          )}
        </div>
      </div>
    </nav>
  );
}

function NavLink({ to, icon, label }) {
  return (
    <Link
      to={to}
      className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
    >
      {icon}
      {label}
    </Link>
  );
}
