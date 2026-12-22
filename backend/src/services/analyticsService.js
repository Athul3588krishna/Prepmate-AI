import { Evaluation } from '../models/Evaluation.js';
import { PracticeSession } from '../models/PracticeSession.js';
import { MODE_LABELS } from '../ai/rubrics.js';

/**
 * Aggregates comprehensive performance analytics for a specific user.
 * Strictly scoped to userId so private user data is never exposed.
 */
export async function getUserAnalytics(userId, { mode } = {}) {
  const sessionFilter = { userId };
  const evalFilter = { userId, insufficientData: false, overallScore: { $ne: null } };

  if (mode) {
    sessionFilter.mode = mode;
    evalFilter.mode = mode;
  }

  const [totalSessions, evaluatedSessions, evaluations] = await Promise.all([
    PracticeSession.countDocuments(sessionFilter),
    Evaluation.countDocuments(evalFilter),
    Evaluation.find(evalFilter).sort({ evaluatedAt: 1 }).lean(),
  ]);

  if (evaluations.length === 0) {
    return {
      overview: {
        totalSessions,
        evaluatedSessions: 0,
        overallAverageScore: null,
        latestScore: null,
        scoreTrendDelta: 0,
        totalPracticeWords: 0,
      },
      criterionAverages: [],
      strengths: [],
      weaknesses: [],
      progressOverTime: [],
      moduleBreakdown: [],
    };
  }

  const scores = evaluations.map((e) => e.overallScore);
  const overallAverageScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  const latestScore = scores[scores.length - 1];
  const previousScore = scores.length > 1 ? scores[scores.length - 2] : latestScore;
  const scoreTrendDelta = latestScore - previousScore;

  const totalPracticeWords = evaluations.reduce(
    (sum, e) => sum + (e.objectiveMetrics?.totalWords || 0),
    0
  );

  // Criterion averages
  const criterionMap = new Map();
  for (const ev of evaluations) {
    for (const c of ev.criteriaScores || []) {
      const existing = criterionMap.get(c.key) || {
        key: c.key,
        label: c.label,
        total: 0,
        count: 0,
        modes: new Set(),
      };
      existing.total += c.score;
      existing.count += 1;
      existing.modes.add(ev.mode);
      criterionMap.set(c.key, existing);
    }
  }

  const criterionAverages = [...criterionMap.values()]
    .map((item) => ({
      key: item.key,
      label: item.label,
      averageScore: Math.round(item.total / item.count),
      evaluationsCount: item.count,
      modes: [...item.modes],
    }))
    .sort((a, b) => b.averageScore - a.averageScore);

  const strengths = criterionAverages
    .filter((c) => c.averageScore >= 70)
    .slice(0, 3)
    .map((c) => ({ criterion: c.label, score: c.averageScore }));

  const weaknesses = [...criterionAverages]
    .reverse()
    .filter((c) => c.averageScore < 75)
    .slice(0, 3)
    .map((c) => ({ criterion: c.label, score: c.averageScore }));

  // Progress over time
  const progressOverTime = evaluations.map((ev, index) => ({
    index: index + 1,
    sessionId: ev.sessionId.toString(),
    mode: ev.mode,
    modeLabel: MODE_LABELS[ev.mode] || ev.mode,
    overallScore: ev.overallScore,
    evaluatedAt: ev.evaluatedAt,
  }));

  // Module-wise breakdown
  const moduleMap = new Map();
  for (const ev of evaluations) {
    const mod = moduleMap.get(ev.mode) || {
      mode: ev.mode,
      label: MODE_LABELS[ev.mode] || ev.mode,
      sessionsCount: 0,
      totalScore: 0,
      bestScore: 0,
      latestScore: 0,
    };
    mod.sessionsCount += 1;
    mod.totalScore += ev.overallScore;
    mod.bestScore = Math.max(mod.bestScore, ev.overallScore);
    mod.latestScore = ev.overallScore;
    moduleMap.set(ev.mode, mod);
  }

  const moduleBreakdown = [...moduleMap.values()].map((m) => ({
    mode: m.mode,
    label: m.label,
    sessionsCount: m.sessionsCount,
    averageScore: Math.round(m.totalScore / m.sessionsCount),
    bestScore: m.bestScore,
    latestScore: m.latestScore,
  }));

  return {
    overview: {
      totalSessions,
      evaluatedSessions,
      overallAverageScore,
      latestScore,
      scoreTrendDelta,
      totalPracticeWords,
    },
    criterionAverages,
    strengths,
    weaknesses,
    progressOverTime,
    moduleBreakdown,
  };
}
