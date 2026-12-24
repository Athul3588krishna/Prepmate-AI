import { useEffect, useState } from 'react';
import { RefreshCw, CheckCircle2, Circle, BookMarked, AlertTriangle } from 'lucide-react';
import { recommendationsAPI } from '../services/api.js';
import { ErrorBanner, LoadingSpinner } from '../components/StatusStates.jsx';

export default function RecommendationsPage() {
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const loadPlan = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await recommendationsAPI.getLatest();
      setPlan(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPlan();
  }, []);

  const handleRegenerate = async () => {
    setGenerating(true);
    setError('');
    try {
      const data = await recommendationsAPI.generate();
      setPlan(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const toggleStep = async (step) => {
    const nextStatus = step.status === 'completed' ? 'pending' : 'completed';
    try {
      const updated = await recommendationsAPI.updateStep(plan._id, step._id, nextStatus);
      setPlan(updated);
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingSpinner label="Loading your personalized learning plan..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Personalized Learning Plan</h2>
          <p className="text-sm text-slate-400">
            Targeted knowledge gaps, recommended topics, resources, and a step-by-step practice roadmap.
          </p>
        </div>

        <button
          onClick={handleRegenerate}
          disabled={generating}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-sm font-semibold text-white cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${generating ? 'animate-spin' : ''}`} />
          {generating ? 'Refreshing...' : 'Refresh Recommendations'}
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadPlan} />}

      {plan && (
        <>
          {plan.baselineScore !== null && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-xl bg-slate-900 border border-slate-800 p-4">
                <div className="text-xs text-slate-400">Baseline Score</div>
                <div className="text-xl font-bold text-white mt-1">{plan.baselineScore}/100</div>
              </div>
              <div className="rounded-xl bg-slate-900 border border-slate-800 p-4">
                <div className="text-xs text-slate-400">Current Score</div>
                <div className="text-xl font-bold text-indigo-400 mt-1">{plan.currentScore}/100</div>
              </div>
              <div className="rounded-xl bg-slate-900 border border-slate-800 p-4">
                <div className="text-xs text-slate-400">Improvement Tracked</div>
                <div className="text-xl font-bold text-emerald-400 mt-1">
                  {plan.improvementDelta >= 0 ? `+${plan.improvementDelta}` : plan.improvementDelta} pts
                </div>
              </div>
            </div>
          )}

          {/* Knowledge Gaps */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
            <h3 className="font-semibold text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              Identified Knowledge Gaps
            </h3>
            {plan.knowledgeGaps?.length === 0 ? (
              <p className="text-sm text-slate-400">No major gaps detected yet. Complete more evaluations to refine gap detection.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {plan.knowledgeGaps.map((gap, i) => (
                  <div key={i} className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm text-white">{gap.criterionLabel}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold uppercase ${
                          gap.severity === 'high'
                            ? 'bg-rose-500/20 text-rose-300'
                            : gap.severity === 'medium'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-emerald-500/20 text-emerald-300'
                        }`}
                      >
                        {gap.severity} priority
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">{gap.description}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Interactive Practice Plan */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
            <h3 className="font-semibold text-white">Actionable Practice Plan</h3>
            <div className="space-y-2.5">
              {(plan.practicePlan || []).map((step) => {
                const done = step.status === 'completed';
                return (
                  <div
                    key={step._id || step.stepNumber}
                    onClick={() => toggleStep(step)}
                    className={`rounded-xl border p-4 flex items-start gap-3 transition-colors cursor-pointer ${
                      done
                        ? 'bg-emerald-500/5 border-emerald-500/30'
                        : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className={`font-semibold text-sm ${done ? 'line-through text-slate-400' : 'text-white'}`}>
                          Step {step.stepNumber}: {step.title}
                        </span>
                        <span className="text-xs text-indigo-300 capitalize">
                          {step.mode.replace('_', ' ')} · {step.difficulty} · {step.targetDurationMin}m
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">{step.goal}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Suggested Resources */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
            <h3 className="font-semibold text-white flex items-center gap-2">
              <BookMarked className="w-4 h-4 text-indigo-400" />
              Suggested Learning Resources
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(plan.suggestedResources || []).map((res, i) => (
                <div key={i} className="rounded-xl bg-slate-950 border border-slate-800 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-white">{res.title}</span>
                    <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                      {res.isUserResource ? 'Your Material' : res.type}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{res.description}</p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
