import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import DietPlansPage from './pages/DietPlansPage';
import PlanDetailPage from './pages/PlanDetailPage';
import ProgressPage from './pages/ProgressPage';
import NutritionistPage from './pages/NutritionistPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="min-h-screen bg-gray-50">
          <Navbar />
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
            <Route path="/diet-plans" element={<ProtectedRoute><DietPlansPage /></ProtectedRoute>} />
            <Route path="/diet-plans/:id" element={<ProtectedRoute><PlanDetailPage /></ProtectedRoute>} />
            <Route path="/progress" element={<ProtectedRoute><ProgressPage /></ProtectedRoute>} />
            <Route path="/nutritionist" element={<ProtectedRoute roles={['nutritionist', 'admin']}><NutritionistPage /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/dashboard" />} />
          </Routes>
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}
