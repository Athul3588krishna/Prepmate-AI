import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, FileCheck2, MessageSquare } from 'lucide-react';
import { sessionsAPI } from '../services/api.js';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/StatusStates.jsx';

export default function PracticeHistoryPage() {
  const [sessions, setSessions] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [q, setQ] = useState('');
  const [mode, setMode] = useState('');
  const [status, setStatus] = useState('');
  const [minScore, setMinScore] = useState('');
  const [page, setPage] = useState(1);

  const fetchHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await sessionsAPI.list({
        q: q || undefined,
        mode: mode || undefined,
        status: status || undefined,
        minScore: minScore || undefined,
        page,
        limit: 10,
      });
      setSessions(res.data.sessions);
      setMeta(res.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [mode, status, minScore, page]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchHistory();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Practice History</h2>
        <p className="text-sm text-slate-400">
          Search and filter past sessions, review Q&A transcripts, and inspect evaluation reports.
        </p>
      </div>

      <form onSubmit={handleSearch} className="rounded-2xl bg-slate-900 border border-slate-800 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by title or topic..."
            className="w-full rounded-lg bg-slate-950 border border-slate-700 pl-9 pr-3 py-2 text-sm text-white"
          />
        </div>
        <select
          value={mode}
          onChange={(e) => { setMode(e.target.value); setPage(1); }}
          className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
        >
          <option value="">All Modes</option>
          <option value="interview">Interview</option>
          <option value="presentation">Presentation</option>
          <option value="viva">Viva</option>
          <option value="group_discussion">Group Discussion</option>
          <option value="communication">Communication</option>
        </select>
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
        >
          <option value="">All Statuses</option>
          <option value="evaluated">Evaluated</option>
          <option value="active">Active</option>
        </select>
        <div className="flex gap-2">
          <input
            type="number"
            min={0}
            max={100}
            value={minScore}
            onChange={(e) => { setMinScore(e.target.value); setPage(1); }}
            placeholder="Min Score"
            className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white cursor-pointer"
          >
            Go
          </button>
        </div>
      </form>

      {error && <ErrorBanner message={error} onRetry={fetchHistory} />}

      {loading ? (
        <LoadingSpinner label="Loading practice history..." />
      ) : sessions.length === 0 ? (
        <EmptyState
          title="No matching practice sessions"
          description="Try clearing your filters or start a new practice session."
        />
      ) : (
        <div className="space-y-3">
          {sessions.map((s) => {
            const evalInfo = s.evaluationId;
            return (
              <div
                key={s._id}
                className="rounded-xl bg-slate-900 border border-slate-800 p-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[11px] font-semibold uppercase">
                      {s.mode.replace('_', ' ')}
                    </span>
                    <span className="text-xs text-slate-400 capitalize">{s.difficulty}</span>
                    <span className="text-xs text-slate-500">· {new Date(s.createdAt).toLocaleDateString()}</span>
                  </div>
                  <h3 className="font-semibold text-white mt-1">{s.title}</h3>
                  {s.topic && <p className="text-xs text-slate-400">{s.topic}</p>}
                </div>

                <div className="flex items-center gap-3">
                  {evalInfo && !evalInfo.insufficientData && evalInfo.overallScore !== null && (
                    <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-sm font-bold text-emerald-400">
                      {evalInfo.overallScore}/100
                    </div>
                  )}

                  <Link
                    to={`/practice/${s._id}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    {s.status === 'active' ? 'Resume' : 'Transcript'}
                  </Link>

                  {s.status === 'evaluated' && (
                    <Link
                      to={`/evaluations/${s._id}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
                    >
                      <FileCheck2 className="w-3.5 h-3.5" />
                      Evaluation
                    </Link>
                  )}
                </div>
              </div>
            );
          })}

          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 text-xs text-slate-400">
              <span>
                Page {meta.page} of {meta.totalPages} ({meta.total} sessions)
              </span>
              <div className="flex gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <button
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
