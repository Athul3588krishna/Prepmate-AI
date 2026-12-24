import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import { LoadingSpinner } from './components/StatusStates.jsx';
import AuthPage from './pages/AuthPage.jsx';
import AnalyticsDashboardPage from './pages/AnalyticsDashboardPage.jsx';
import PracticeSetupPage from './pages/PracticeSetupPage.jsx';
import PracticeSessionPage from './pages/PracticeSessionPage.jsx';
import EvaluationReportPage from './pages/EvaluationReportPage.jsx';
import RecommendationsPage from './pages/RecommendationsPage.jsx';
import PracticeHistoryPage from './pages/PracticeHistoryPage.jsx';
import ResourcesPage from './pages/ResourcesPage.jsx';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <LoadingSpinner label="Verifying session..." />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<AuthPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<AnalyticsDashboardPage />} />
            <Route path="practice" element={<PracticeSetupPage />} />
            <Route path="practice/:id" element={<PracticeSessionPage />} />
            <Route path="evaluations/:sessionId" element={<EvaluationReportPage />} />
            <Route path="recommendations" element={<RecommendationsPage />} />
            <Route path="history" element={<PracticeHistoryPage />} />
            <Route path="resources" element={<ResourcesPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
