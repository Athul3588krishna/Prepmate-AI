import { Evaluation } from '../models/Evaluation.js';
import { LearningPlan } from '../models/LearningPlan.js';
import { Resource } from '../models/Resource.js';
import { generateWithGemini } from '../ai/geminiClient.js';
import { MODE_LABELS } from '../ai/rubrics.js';

const CURATED_RESOURCES = {
  interview: {
    title: 'STAR Method & Structured Technical Interviewing',
    type: 'framework',
    description: 'Structure behavioral and system design answers using Situation, Task, Action, Result and explicit trade-offs.',
    urlOrRef: 'internal://guides/star-interview',
  },
  presentation: {
    title: 'Slide-by-Slide Signposting & Q&A Handling',
    type: 'guide',
    description: 'Practice summarizing each slide’s core takeaway in 15 seconds before diving into supporting evidence.',
    urlOrRef: 'internal://guides/presentation-qa',
  },
  viva: {
    title: 'First-Principles Concept Defense for Viva Exams',
    type: 'guide',
    description: 'Connect definitions to real-world edge cases, complexity trade-offs, and practical applications.',
    urlOrRef: 'internal://guides/viva-defense',
  },
  group_discussion: {
    title: 'Active Listening & Evidence-Backed GD Transitions',
    type: 'guide',
    description: 'Acknowledge prior speakers by name, synthesize viewpoints, and introduce structured counterpoints.',
    urlOrRef: 'internal://guides/gd-transitions',
  },
  communication: {
    title: 'Clear Sentence Structuring & Transition Connectors',
    type: 'guide',
    description: 'Use concise subject-verb-object phrasing and logical connectors to improve fluency and clarity.',
    urlOrRef: 'internal://guides/communication-clarity',
  },
};

export async function generateLearningRecommendations(userId) {
  const [evaluations, userResources, previousPlan] = await Promise.all([
    Evaluation.find({ userId, insufficientData: false, overallScore: { $ne: null } })
      .sort({ evaluatedAt: -1 })
      .limit(15)
      .lean(),
    Resource.find({ userId }).select('_id title type').sort({ createdAt: -1 }).limit(10).lean(),
    LearningPlan.findOne({ userId }).sort({ createdAt: -1 }).lean(),
  ]);

  if (evaluations.length === 0) {
    const starterPlan = await LearningPlan.create({
      userId,
      generatedFromEvaluationIds: [],
      knowledgeGaps: [],
      recommendedTopics: [
        {
          title: 'Baseline Mock Interview or Communication Session',
          mode: 'interview',
          priority: 'high',
          reason: 'Complete at least one evaluated practice session so PrepMate AI can identify your exact strengths and knowledge gaps.',
          relatedResourceIds: userResources.slice(0, 2).map((r) => r._id),
        },
      ],
      suggestedResources: [
        ...userResources.slice(0, 3).map((r) => ({
          title: r.title,
          type: r.type,
          description: 'Your uploaded study/reference material.',
          urlOrRef: `/resources/${r._id}`,
          isUserResource: true,
        })),
        { ...CURATED_RESOURCES.interview, isUserResource: false },
      ],
      practicePlan: [
        {
          stepNumber: 1,
          title: 'Complete a 15-minute baseline Interview or Viva session',
          mode: 'interview',
          difficulty: 'intermediate',
          targetDurationMin: 15,
          goal: 'Establish your baseline score across technical knowledge, relevance, and structure.',
          status: 'pending',
        },
      ],
      baselineScore: null,
      currentScore: null,
      improvementDelta: 0,
    });
    return starterPlan;
  }

  // Aggregate criterion performance across recent evaluations
  const criterionStats = new Map();
  for (const ev of evaluations) {
    for (const c of ev.criteriaScores || []) {
      const mapKey = `${ev.mode}::${c.key}`;
      const existing = criterionStats.get(mapKey) || {
        mode: ev.mode,
        criterion: c.key,
        criterionLabel: c.label,
        total: 0,
        count: 0,
      };
      existing.total += c.score;
      existing.count += 1;
      criterionStats.set(mapKey, existing);
    }
  }

  const knowledgeGaps = [...criterionStats.values()]
    .map((item) => {
      const avg = Math.round(item.total / item.count);
      const severity = avg < 60 ? 'high' : avg < 75 ? 'medium' : 'low';
      return {
        mode: item.mode,
        criterion: item.criterion,
        criterionLabel: item.criterionLabel,
        currentAvgScore: avg,
        targetScore: Math.min(95, Math.max(80, avg + 15)),
        severity,
        description: `Average score of ${avg}/100 in ${item.criterionLabel} (${MODE_LABELS[item.mode] || item.mode}) across ${item.count} evaluation(s).`,
      };
    })
    .filter((g) => g.currentAvgScore < 85)
    .sort((a, b) => a.currentAvgScore - b.currentAvgScore)
    .slice(0, 6);

  const recommendedTopics = knowledgeGaps.slice(0, 4).map((gap) => ({
    title: `Strengthen ${gap.criterionLabel} in ${MODE_LABELS[gap.mode] || gap.mode}`,
    mode: gap.mode,
    priority: gap.severity,
    reason: `Current average is ${gap.currentAvgScore}/100; targeted practice can raise this toward ${gap.targetScore}/100.`,
    relatedResourceIds: userResources.slice(0, 2).map((r) => r._id),
  }));

  if (recommendedTopics.length === 0) {
    const topMode = evaluations[0].mode;
    recommendedTopics.push({
      title: `Advance to Hard-Difficulty ${MODE_LABELS[topMode] || topMode}`,
      mode: topMode,
      priority: 'medium',
      reason: 'Your recent scores are consistently strong (85+); challenge yourself with advanced scenarios.',
      relatedResourceIds: userResources.slice(0, 2).map((r) => r._id),
    });
  }

  const activeModes = [...new Set(evaluations.map((e) => e.mode))];
  const suggestedResources = [
    ...userResources.slice(0, 3).map((r) => ({
      title: r.title,
      type: r.type,
      description: 'Uploaded personal resource — attach this to your next practice session for targeted questions.',
      urlOrRef: `/resources`,
      isUserResource: true,
    })),
    ...activeModes.map((m) => ({
      ...(CURATED_RESOURCES[m] || CURATED_RESOURCES.interview),
      isUserResource: false,
    })),
  ];

  // Build personalized practice plan (optionally enriched by Gemini)
  let practicePlan = recommendedTopics.map((topic, idx) => ({
    stepNumber: idx + 1,
    title: topic.title,
    mode: topic.mode,
    difficulty: topic.priority === 'high' ? 'beginner' : 'intermediate',
    targetDurationMin: 15,
    goal: topic.reason,
    status: 'pending',
  }));

  const aiPlanJson = await generateWithGemini({
    systemInstruction:
      'You are an AI Learning Coach. Generate a concise 3-to-4 step personalized practice plan in JSON.',
    prompt: `User's knowledge gaps:\n${JSON.stringify(knowledgeGaps)}\n\nReturn JSON ONLY: { "steps": [{ "title": "string", "mode": "interview|presentation|viva|group_discussion|communication", "difficulty": "beginner|intermediate|advanced", "targetDurationMin": 15, "goal": "string" }] }`,
    jsonMode: true,
    temperature: 0.3,
  });

  if (aiPlanJson) {
    try {
      const parsed = JSON.parse(aiPlanJson);
      if (Array.isArray(parsed.steps) && parsed.steps.length > 0) {
        const validModes = new Set(['interview', 'presentation', 'viva', 'group_discussion', 'communication']);
        const validDiff = new Set(['beginner', 'intermediate', 'advanced']);
        practicePlan = parsed.steps.slice(0, 5).map((s, idx) => ({
          stepNumber: idx + 1,
          title: String(s.title || `Practice Step ${idx + 1}`).slice(0, 140),
          mode: validModes.has(s.mode) ? s.mode : 'interview',
          difficulty: validDiff.has(s.difficulty) ? s.difficulty : 'intermediate',
          targetDurationMin: Math.min(60, Math.max(5, Number(s.targetDurationMin) || 15)),
          goal: String(s.goal || 'Focus on clarity and structured answers.').slice(0, 300),
          status: 'pending',
        }));
      }
    } catch {
      // Keep deterministic practicePlan
    }
  }

  const chronological = [...evaluations].reverse();
  const baselineScore = previousPlan?.baselineScore ?? chronological[0].overallScore;
  const currentScore = chronological[chronological.length - 1].overallScore;
  const improvementDelta = currentScore - baselineScore;

  const plan = await LearningPlan.create({
    userId,
    generatedFromEvaluationIds: evaluations.map((e) => e._id),
    knowledgeGaps,
    recommendedTopics,
    suggestedResources,
    practicePlan,
    baselineScore,
    currentScore,
    improvementDelta,
  });

  return plan;
}
