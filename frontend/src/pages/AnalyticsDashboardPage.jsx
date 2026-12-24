import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Play, TrendingUp, Target, BookOpen } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { analyticsAPI } from '../services/api.js';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/StatusStates.jsx';

const MODE_OPTIONS = [
  { value: '', label: 'All Practice Modes' },
  { value: 'interview', label: 'AI Interview' },
  { value: 'presentation', label: 'Presentation & Seminar' },
  { value: 'viva', label: 'AI Viva' },
  { value: 'group_discussion', label: 'Group Discussion' },
  { value: 'communication', label: 'Communication' },
];

export default function AnalyticsDashboardPage() {
  const [mode, setMode] = useState('');
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAnalytics = async (selectedMode) => {
    setLoading(true);
    setError('');
    try {
      const data = await analyticsAPI.getDashboard(selectedMode || undefined);
      setAnalytics(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics(mode);
  }, [mode]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Performance Analytics</h2>
          <p className="text-sm text-slate-400">
            Track overall scores, criterion-level mastery, strengths, weaknesses, and progress over time.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            className="rounded-xl bg-slate-900 border border-slate-700 px-3.5 py-2 text-sm text-white"
          >
            {MODE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <Link
            to="/practice"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white"
          >
            <Play className="w-4 h-4" />
            New Practice
          </Link>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => fetchAnalytics(mode)} />}

      {loading ? (
        <LoadingSpinner label="Calculating your analytics..." />
      ) : !analytics || analytics.overview.evaluatedSessions === 0 ? (
        <EmptyState
          title="No evaluated sessions yet"
          description="Complete and evaluate a practice session to unlock visual progress charts, criterion breakdowns, and personalized recommendations."
          action={
            <Link
              to="/practice"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white"
            >
              Start Your First Session
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              icon={Award}
              label="Overall Average Score"
              value={`${analytics.overview.overallAverageScore}/100`}
              sub={`Latest: ${analytics.overview.latestScore}/100`}
            />
            <StatCard
              icon={TrendingUp}
              label="Latest Trend"
              value={`${analytics.overview.scoreTrendDelta >= 0 ? '+' : ''}${analytics.overview.scoreTrendDelta} pts`}
              sub="vs previous evaluation"
            />
            <StatCard
              icon={Target}
              label="Evaluated Sessions"
              value={analytics.overview.evaluatedSessions}
              sub={`${analytics.overview.totalSessions} total sessions`}
            />
            <StatCard
              icon={BookOpen}
              label="Total Practice Words"
              value={analytics.overview.totalPracticeWords.toLocaleString()}
              sub="Across evaluated responses"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
              <h3 className="font-semibold text-white mb-4">Progress Over Time</h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.progressOverTime}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="index" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} stroke="#94a3b8" tick={{ fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc' }}
                    />
                    <Line
                      type="monotone"
                      dataKey="overallScore"
                      name="Score"
                      stroke="#6366f1"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#818cf8' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
              <h3 className="font-semibold text-white mb-4">Module-Wise Performance</h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.moduleBreakdown}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="label" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} stroke="#94a3b8" tick={{ fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc' }}
                    />
                    <Bar dataKey="averageScore" name="Avg Score" fill="#6366f1" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="bestScore" name="Best Score" fill="#10b981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
              <h3 className="font-semibold text-emerald-400 mb-3">Top Strengths</h3>
              {analytics.strengths.length === 0 ? (
                <p className="text-xs text-slate-400">Keep practicing to surface consistent 70+ strengths.</p>
              ) : (
                <ul className="space-y-2">
                  {analytics.strengths.map((s) => (
                    <li key={s.criterion} className="flex justify-between text-sm bg-slate-950 rounded-lg px-3 py-2">
                      <span className="text-slate-200">{s.criterion}</span>
                      <span className="font-bold text-emerald-400">{s.score}/100</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
              <h3 className="font-semibold text-amber-400 mb-3">Focus Areas</h3>
              {analytics.weaknesses.length === 0 ? (
                <p className="text-xs text-slate-400">No criteria below 75! Great consistency.</p>
              ) : (
                <ul className="space-y-2">
                  {analytics.weaknesses.map((w) => (
                    <li key={w.criterion} className="flex justify-between text-sm bg-slate-950 rounded-lg px-3 py-2">
                      <span className="text-slate-200">{w.criterion}</span>
                      <span className="font-bold text-amber-400">{w.score}/100</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
              <h3 className="font-semibold text-white mb-3">All Criteria Averages</h3>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {analytics.criterionAverages.map((c) => (
                  <div key={c.key} className="text-xs">
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-300">{c.label}</span>
                      <span className="text-indigo-300 font-semibold">{c.averageScore}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${c.averageScore}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, sub }) {
  return (
    <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
      <div className="flex items-center justify-between text-slate-400 mb-2">
        <span className="text-xs font-medium">{label}</span>
        <Icon className="w-4 h-4 text-indigo-400" />
      </div>
      <div className="text-2xl font-bold text-white">{value}</div>
      <div className="text-xs text-slate-500 mt-1">{sub}</div>
    </div>
  );
}
