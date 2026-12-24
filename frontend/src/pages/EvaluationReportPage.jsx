import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Info, ShieldCheck, Sparkles } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { evaluationsAPI, sessionsAPI } from '../services/api.js';
import { ErrorBanner, LoadingSpinner } from '../components/StatusStates.jsx';

export default function EvaluationReportPage() {
  const { sessionId } = useParams();
  const [evaluation, setEvaluation] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    Promise.all([evaluationsAPI.getBySession(sessionId), sessionsAPI.get(sessionId)])
      .then(([evalData, sessData]) => {
        setEvaluation(evalData);
        setSession(sessData);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [sessionId]);

  if (loading) return <LoadingSpinner label="Loading evaluation report..." />;
  if (error) return <ErrorBanner message={error} />;
  if (!evaluation) return null;

  const { objectiveMetrics: obj, subjectiveFeedback: subj, criteriaScores, questionBreakdown } = evaluation;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link to="/history" className="inline-flex items-center gap-1.5 text-xs text-indigo-400 hover:underline mb-2">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Practice History
          </Link>
          <h2 className="text-2xl font-bold text-white">{session?.title || 'Evaluation Report'}</h2>
          <p className="text-xs text-slate-400 mt-1">
            Mode: <span className="uppercase text-slate-200">{evaluation.mode.replace('_', ' ')}</span> ·
            Method: <span className="text-slate-200">{evaluation.scoringMethod.replaceAll('_', ' ')}</span> ·
            Evaluated {new Date(evaluation.evaluatedAt).toLocaleString()}
          </p>
        </div>

        <div className="rounded-2xl bg-slate-900 border border-slate-800 px-6 py-4 text-center">
          <div className="text-xs text-slate-400 uppercase tracking-wider">Overall Score</div>
          {evaluation.insufficientData ? (
            <div className="text-lg font-bold text-amber-400 mt-1">Insufficient Data</div>
          ) : (
            <div className="text-3xl font-extrabold text-indigo-400 mt-1">{evaluation.overallScore} / 100</div>
          )}
        </div>
      </div>

      {evaluation.insufficientData && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 flex items-start gap-3 text-amber-200 text-sm">
          <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong>No arbitrary score generated:</strong> {subj.detailedCritique}
          </div>
        </div>
      )}

      {/* Objective Metrics vs Subjective Feedback Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
          <div className="flex items-center gap-2 text-emerald-400">
            <ShieldCheck className="w-5 h-5" />
            <h3 className="font-semibold text-white">Objective Session Metrics</h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
            <MetricBox label="User Turns" value={obj.totalUserTurns} />
            <MetricBox label="Total Words" value={obj.totalWords} />
            <MetricBox label="Avg Words/Turn" value={obj.avgWordsPerTurn} />
            <MetricBox label="Prompt Relevance" value={`${Math.round((obj.avgRelevanceRatio || 0) * 100)}%`} />
            <MetricBox label="Structure Signals" value={obj.structureSignalsCount} />
            <MetricBox label="Resource Coverage" value={`${Math.round((obj.resourceConceptCoverage || 0) * 100)}%`} />
            {obj.avgSpeechWpm !== null && <MetricBox label="Speech Pace (WPM)" value={obj.avgSpeechWpm} />}
            {obj.avgSpeechConfidence !== null && (
              <MetricBox label="Transcript Clarity" value={`${Math.round(obj.avgSpeechConfidence * 100)}%`} />
            )}
          </div>
          <p className="text-xs text-slate-400 flex items-start gap-1.5 pt-2 border-t border-slate-800">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-500" />
            <span>{obj.voiceMetricsNote}</span>
          </p>
        </div>

        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
          <div className="flex items-center gap-2 text-indigo-400">
            <Sparkles className="w-5 h-5" />
            <h3 className="font-semibold text-white">Subjective AI Feedback</h3>
          </div>
          <p className="text-sm text-slate-200">{subj.summary}</p>
          <p className="text-xs text-slate-400 leading-relaxed">{subj.detailedCritique}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <h4 className="text-xs font-semibold text-emerald-400 uppercase mb-1.5">Strengths</h4>
              <ul className="space-y-1 text-xs text-slate-300">
                {(subj.strengths || []).map((s, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-amber-400 uppercase mb-1.5">Areas to Improve</h4>
              <ul className="space-y-1 text-xs text-slate-300">
                {(subj.weaknesses || []).map((w, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-800">{subj.disclaimer}</p>
        </div>
      </div>

      {/* Criterion Scores Chart & Details */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
        <h3 className="font-semibold text-white">Criterion-by-Criterion Breakdown</h3>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={criteriaScores} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="label" stroke="#94a3b8" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} stroke="#94a3b8" tick={{ fontSize: 11 }} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc' }}
              />
              <Bar dataKey="score" fill="#6366f1" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {criteriaScores.map((c) => (
            <div key={c.key} className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm text-white">{c.label}</span>
                <span className="text-sm font-bold text-indigo-400">{c.score}/100</span>
              </div>
              <p className="text-xs text-emerald-300/90">
                <strong>Objective evidence:</strong> {c.objectiveEvidence}
              </p>
              <p className="text-xs text-slate-400">
                <strong>Rationale:</strong> {c.aiRationale}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Q&A Breakdown */}
      {questionBreakdown?.length > 0 && (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
          <h3 className="font-semibold text-white">Question & Answer Breakdown</h3>
          <div className="space-y-3">
            {questionBreakdown.map((item, idx) => (
              <div key={idx} className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-indigo-300">Q{idx + 1}: {item.question}</span>
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 shrink-0">
                    Relevance: {item.relevanceScore}%
                  </span>
                </div>
                <p className="text-slate-300"><strong>Your answer:</strong> {item.answerExcerpt}</p>
                <p className="text-slate-400"><strong>Signal:</strong> {item.accuracySignal} — {item.feedback}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function MetricBox({ label, value }) {
  return (
    <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
      <div className="text-[11px] text-slate-400">{label}</div>
      <div className="text-lg font-bold text-white mt-0.5">{value}</div>
    </div>
  );
}
