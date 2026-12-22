import { generateWithGemini } from './geminiClient.js';
import { extractKeywords } from './ragEngine.js';
import { MODE_RUBRICS } from './rubrics.js';

const STRUCTURE_MARKERS = [
  'first', 'second', 'third', 'finally', 'because', 'therefore', 'however',
  'for example', 'such as', 'in conclusion', 'to summarize', 'as a result',
  'situation', 'task', 'action', 'result', 'step', 'furthermore', 'moreover',
];

function tokenize(text) {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function clampScore(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Computes strictly objective, reproducible metrics from the session transcript and attached resources.
 */
export function computeObjectiveMetrics(session, resources = []) {
  const messages = session.messages || [];
  const userMessages = messages.filter((m) => m.sender === 'user');
  const aiMessages = messages.filter((m) => m.sender === 'ai');

  const totalUserTurns = userMessages.length;
  const totalAiQuestions = aiMessages.length;
  const allUserText = userMessages.map((m) => m.content).join(' ');
  const userWords = tokenize(allUserText);
  const totalWords = userWords.length;
  const avgWordsPerTurn = totalUserTurns > 0 ? Number((totalWords / totalUserTurns).toFixed(1)) : 0;

  // Pair each user answer with preceding AI question for relevance overlap
  const topicKeywords = new Set(extractKeywords(`${session.topic || ''} ${session.title || ''}`, 12));
  const questionBreakdown = [];
  let relevanceSum = 0;

  for (let i = 0; i < messages.length; i += 1) {
    if (messages[i].sender !== 'user') continue;
    let prevAi = null;
    for (let j = i - 1; j >= 0; j -= 1) {
      if (messages[j].sender === 'ai') {
        prevAi = messages[j];
        break;
      }
    }

    const qText = prevAi ? prevAi.content : session.topic || session.title;
    const qKeywords = new Set([...extractKeywords(qText, 12), ...topicKeywords]);
    const aText = messages[i].content;
    const aKeywords = new Set(extractKeywords(aText, 25));

    let overlap = 0;
    for (const kw of qKeywords) {
      if (aKeywords.has(kw)) overlap += 1;
    }

    const aWordsCount = tokenize(aText).length;
    const keywordRatio = qKeywords.size > 0 ? overlap / Math.min(qKeywords.size, 6) : 0.4;
    const lengthFactor = Math.min(1, aWordsCount / 25);
    const relevanceScore = clampScore(keywordRatio * 65 + lengthFactor * 35);

    relevanceSum += relevanceScore / 100;
    questionBreakdown.push({
      question: qText.slice(0, 220),
      answerExcerpt: aText.slice(0, 240),
      relevanceScore,
      accuracySignal:
        aWordsCount < 6
          ? 'Very brief response; limited evidence'
          : overlap >= 2
            ? 'Directly addresses question keywords'
            : 'Partial keyword alignment with prompt',
      feedback:
        aWordsCount < 10
          ? 'Expand your answer with concrete reasoning or examples.'
          : 'Relevant response; consider adding structured examples for stronger impact.',
    });
  }

  const avgRelevanceRatio =
    totalUserTurns > 0 ? Number((relevanceSum / totalUserTurns).toFixed(2)) : 0;

  const lowerAll = allUserText.toLowerCase();
  const structureSignalsCount = STRUCTURE_MARKERS.reduce(
    (count, marker) => (lowerAll.includes(marker) ? count + 1 : count),
    0
  );

  // Resource concept coverage
  let resourceConceptCoverage = 0;
  if (resources.length > 0) {
    const resourceText = resources.map((r) => r.extractedText || '').join(' ');
    const resourceKeywords = extractKeywords(resourceText, 25);
    if (resourceKeywords.length > 0) {
      const userKeywordSet = new Set(extractKeywords(allUserText, 60));
      const matched = resourceKeywords.filter((k) => userKeywordSet.has(k)).length;
      resourceConceptCoverage = Number((matched / resourceKeywords.length).toFixed(2));
    }
  }

  // Voice metrics (only when actual voice telemetry was recorded)
  const voiceTurns = userMessages.filter((m) => m.inputType === 'voice' && m.voiceMetrics);
  const wpmValues = voiceTurns.map((m) => m.voiceMetrics.wpm).filter((v) => typeof v === 'number' && v > 0);
  const confValues = voiceTurns
    .map((m) => m.voiceMetrics.confidence)
    .filter((v) => typeof v === 'number' && v >= 0);

  const avgSpeechWpm =
    wpmValues.length > 0 ? Math.round(wpmValues.reduce((a, b) => a + b, 0) / wpmValues.length) : null;
  const avgSpeechConfidence =
    confValues.length > 0
      ? Number((confValues.reduce((a, b) => a + b, 0) / confValues.length).toFixed(2))
      : null;

  return {
    objectiveMetrics: {
      totalUserTurns,
      totalAiQuestions,
      totalWords,
      avgWordsPerTurn,
      avgRelevanceRatio,
      structureSignalsCount,
      resourceConceptCoverage,
      pronunciationSupported: avgSpeechConfidence !== null,
      avgSpeechWpm,
      avgSpeechConfidence,
      voiceMetricsNote:
        'Speech delivery metrics reflect transcription clarity and pacing only, never psychological or personality traits.',
    },
    questionBreakdown,
  };
}

function buildDeterministicCriteriaScores(mode, obj, allUserText) {
  const rubric = MODE_RUBRICS[mode] || MODE_RUBRICS.interview;
  const uniqueWords = new Set(tokenize(allUserText)).size;
  const lexicalRichness = obj.totalWords > 0 ? Math.min(1, uniqueWords / Math.max(25, obj.totalWords * 0.65)) : 0;
  const depthScore = Math.min(100, (obj.avgWordsPerTurn / 45) * 100);
  const relevanceScore = obj.avgRelevanceRatio * 100;
  const structureScore = Math.min(100, 35 + obj.structureSignalsCount * 12);
  const coverageScore = obj.resourceConceptCoverage > 0 ? Math.min(100, 40 + obj.resourceConceptCoverage * 60) : relevanceScore;

  return rubric.map((criterion) => {
    let score = 50;
    let evidence = `Based on ${obj.totalUserTurns} turns and ${obj.totalWords} total words.`;

    switch (criterion.key) {
      case 'technical_knowledge':
      case 'subject_knowledge':
      case 'topic_understanding':
        score = relevanceScore * 0.5 + depthScore * 0.3 + coverageScore * 0.2;
        evidence = `Relevance ratio ${(obj.avgRelevanceRatio * 100).toFixed(0)}%, avg ${obj.avgWordsPerTurn} words/turn.`;
        break;
      case 'answer_relevance':
      case 'relevant_participation':
      case 'qa_performance':
        score = relevanceScore * 0.75 + depthScore * 0.25;
        evidence = `Prompt-answer keyword alignment ${(obj.avgRelevanceRatio * 100).toFixed(0)}% across ${obj.totalUserTurns} turns.`;
        break;
      case 'content_coverage':
      case 'accuracy':
      case 'conceptual_understanding':
        score = coverageScore * 0.5 + relevanceScore * 0.3 + depthScore * 0.2;
        evidence = `Resource concept coverage ${(obj.resourceConceptCoverage * 100).toFixed(0)}%, avg ${obj.avgWordsPerTurn} words/turn.`;
        break;
      case 'answer_structure':
      case 'presentation_structure':
      case 'sentence_structure':
      case 'reasoning':
        score = structureScore * 0.6 + depthScore * 0.4;
        evidence = `Detected ${obj.structureSignalsCount} logical/structural transition markers.`;
        break;
      case 'vocabulary':
        score = lexicalRichness * 70 + depthScore * 0.3;
        evidence = `${uniqueWords} unique words out of ${obj.totalWords} total words.`;
        break;
      case 'pronunciation':
        score = obj.pronunciationSupported
          ? clampScore(obj.avgSpeechConfidence * 100)
          : clampScore(relevanceScore * 0.5 + 35);
        evidence = obj.pronunciationSupported
          ? `Speech recognition confidence ${(obj.avgSpeechConfidence * 100).toFixed(0)}% (clarity metric only).`
          : 'Text-only session: pronunciation telemetry unavailable; scored conservatively on clarity.';
        break;
      default:
        score = relevanceScore * 0.45 + structureScore * 0.3 + lexicalRichness * 25;
        evidence = `Avg ${obj.avgWordsPerTurn} words/turn, ${obj.structureSignalsCount} structure markers.`;
    }

    return {
      key: criterion.key,
      label: criterion.label,
      score: clampScore(score),
      weight: criterion.weight,
      objectiveEvidence: evidence,
      aiRationale: 'Evaluated from transcript depth, relevance alignment, and structural signals.',
    };
  });
}

function computeWeightedOverall(criteriaScores) {
  const totalWeight = criteriaScores.reduce((sum, c) => sum + (c.weight || 0), 0);
  if (totalWeight <= 0) return 0;
  const weighted = criteriaScores.reduce((sum, c) => sum + c.score * (c.weight || 0), 0);
  return clampScore(weighted / totalWeight);
}

/**
 * Evaluates a completed or active practice session using mode-specific rubrics,
 * separating objective metrics from subjective AI feedback.
 */
export async function evaluateSession(session, resources = []) {
  const { objectiveMetrics, questionBreakdown } = computeObjectiveMetrics(session, resources);

  // Rule: Never generate arbitrary or misleading performance scores on empty/minimal sessions.
  if (objectiveMetrics.totalUserTurns === 0 || objectiveMetrics.totalWords < 10) {
    const rubric = MODE_RUBRICS[session.mode] || MODE_RUBRICS.interview;
    return {
      mode: session.mode,
      overallScore: null,
      insufficientData: true,
      scoringMethod: 'deterministic_rubric',
      criteriaScores: rubric.map((c) => ({
        key: c.key,
        label: c.label,
        score: 0,
        weight: c.weight,
        objectiveEvidence: 'Insufficient user response data (fewer than 10 words recorded).',
        aiRationale: 'Not enough substantive input to evaluate this criterion fairly.',
      })),
      objectiveMetrics,
      subjectiveFeedback: {
        summary: 'Session has insufficient response data for a reliable performance score.',
        strengths: [],
        weaknesses: ['Too few responses recorded to assess performance accurately.'],
        detailedCritique:
          'To avoid arbitrary or misleading scores, PrepMate AI requires at least one substantive response (10+ words) before computing performance scores.',
        improvementTips: ['Complete at least 2–3 Q&A turns with detailed explanations, then re-run evaluation.'],
        disclaimer:
          'AI feedback is qualitative guidance derived from your session transcript and should be reviewed alongside objective metrics.',
      },
      questionBreakdown,
    };
  }

  const allUserText = (session.messages || [])
    .filter((m) => m.sender === 'user')
    .map((m) => m.content)
    .join(' ');

  const baselineCriteria = buildDeterministicCriteriaScores(session.mode, objectiveMetrics, allUserText);

  const transcript = (session.messages || [])
    .map((m) => `[${m.sender.toUpperCase()}${m.speakerName ? ` - ${m.speakerName}` : ''}]: ${m.content}`)
    .join('\n');

  const rubricList = (MODE_RUBRICS[session.mode] || MODE_RUBRICS.interview)
    .map((c) => `- ${c.key} (${c.label}, weight ${c.weight})`)
    .join('\n');

  const geminiPrompt = `Evaluate this ${session.mode} practice session strictly based on relevance, accuracy, and quality.
RULES:
1. Never invent facts not in the transcript.
2. Anchor scores to actual answer quality and the objective metrics below.
3. Do NOT make psychological diagnoses from voice/pacing data.
4. Return valid JSON ONLY matching this exact structure:
{
  "criteria": [
    { "key": "string", "score": 0-100, "aiRationale": "string" }
  ],
  "subjectiveFeedback": {
    "summary": "string",
    "strengths": ["string"],
    "weaknesses": ["string"],
    "detailedCritique": "string",
    "improvementTips": ["string"]
  }
}

Mode Rubric Keys:
${rubricList}

Objective Metrics:
${JSON.stringify(objectiveMetrics, null, 2)}

Transcript:
${transcript.slice(0, 12000)}`;

  const rawAiJson = await generateWithGemini({
    systemInstruction:
      'You are an objective AI Evaluation Engineer. Score strictly on evidence in the transcript. Output JSON only.',
    prompt: geminiPrompt,
    jsonMode: true,
    temperature: 0.2,
  });

  let scoringMethod = 'deterministic_rubric';
  let finalCriteria = baselineCriteria;
  let subjectiveFeedback = {
    summary: `Completed ${objectiveMetrics.totalUserTurns} response turns (${objectiveMetrics.totalWords} words) in ${session.mode} mode.`,
    strengths: [],
    weaknesses: [],
    detailedCritique:
      'Your responses were evaluated using PrepMate AI’s deterministic rubric based on relevance alignment, response depth, structural markers, and concept coverage.',
    improvementTips: [],
    disclaimer:
      'AI feedback is qualitative guidance derived from your session transcript and should be reviewed alongside objective metrics.',
  };

  if (rawAiJson) {
    try {
      const parsed = JSON.parse(rawAiJson);
      if (Array.isArray(parsed.criteria)) {
        scoringMethod = 'hybrid_gemini_rubric';
        const aiMap = new Map(parsed.criteria.map((c) => [c.key, c]));
        finalCriteria = baselineCriteria.map((base) => {
          const aiItem = aiMap.get(base.key);
          if (!aiItem || typeof aiItem.score !== 'number') return base;
          // Anchor Gemini score within +/-25 of objective baseline to prevent arbitrary drift
          const boundedAiScore = Math.max(
            base.score - 25,
            Math.min(base.score + 25, clampScore(aiItem.score))
          );
          const blended = clampScore(base.score * 0.4 + boundedAiScore * 0.6);
          return {
            ...base,
            score: blended,
            aiRationale: String(aiItem.aiRationale || base.aiRationale).slice(0, 400),
          };
        });
      }
      if (parsed.subjectiveFeedback && typeof parsed.subjectiveFeedback === 'object') {
        subjectiveFeedback = {
          summary: String(parsed.subjectiveFeedback.summary || subjectiveFeedback.summary).slice(0, 500),
          strengths: Array.isArray(parsed.subjectiveFeedback.strengths)
            ? parsed.subjectiveFeedback.strengths.slice(0, 5).map(String)
            : [],
          weaknesses: Array.isArray(parsed.subjectiveFeedback.weaknesses)
            ? parsed.subjectiveFeedback.weaknesses.slice(0, 5).map(String)
            : [],
          detailedCritique: String(
            parsed.subjectiveFeedback.detailedCritique || subjectiveFeedback.detailedCritique
          ).slice(0, 1500),
          improvementTips: Array.isArray(parsed.subjectiveFeedback.improvementTips)
            ? parsed.subjectiveFeedback.improvementTips.slice(0, 5).map(String)
            : [],
          disclaimer: subjectiveFeedback.disclaimer,
        };
      }
    } catch {
      // Keep deterministic fallback cleanly
    }
  }

  // Populate strengths/weaknesses/tips deterministically if empty
  if (subjectiveFeedback.strengths.length === 0) {
    const sorted = [...finalCriteria].sort((a, b) => b.score - a.score);
    subjectiveFeedback.strengths = sorted.slice(0, 2).map((c) => `Strongest in ${c.label} (${c.score}/100).`);
  }
  if (subjectiveFeedback.weaknesses.length === 0) {
    const sorted = [...finalCriteria].sort((a, b) => a.score - b.score);
    subjectiveFeedback.weaknesses = sorted
      .slice(0, 2)
      .filter((c) => c.score < 80)
      .map((c) => `${c.label} (${c.score}/100) has room for improvement.`);
  }
  if (subjectiveFeedback.improvementTips.length === 0) {
    subjectiveFeedback.improvementTips = [
      'Use structured frameworks (e.g., STAR or Problem-Approach-Result) to organize answers.',
      'Reference specific terminology and examples from your uploaded study materials or resume.',
    ];
  }

  const overallScore = computeWeightedOverall(finalCriteria);

  return {
    mode: session.mode,
    overallScore,
    insufficientData: false,
    scoringMethod,
    criteriaScores: finalCriteria,
    objectiveMetrics,
    subjectiveFeedback,
    questionBreakdown,
  };
}
