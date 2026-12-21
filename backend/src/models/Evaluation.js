import mongoose from 'mongoose';
import { PRACTICE_MODES } from './PracticeSession.js';

const criterionScoreSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    score: { type: Number, min: 0, max: 100, required: true },
    weight: { type: Number, min: 0, max: 1, default: 0.2 },
    objectiveEvidence: { type: String, required: true },
    aiRationale: { type: String, required: true },
  },
  { _id: false }
);

const questionBreakdownSchema = new mongoose.Schema(
  {
    question: { type: String, required: true },
    answerExcerpt: { type: String, required: true },
    relevanceScore: { type: Number, min: 0, max: 100, required: true },
    accuracySignal: { type: String, required: true },
    feedback: { type: String, required: true },
  },
  { _id: false }
);

const evaluationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PracticeSession',
      required: true,
      unique: true,
      index: true,
    },
    mode: {
      type: String,
      enum: PRACTICE_MODES,
      required: true,
      index: true,
    },
    overallScore: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
    insufficientData: {
      type: Boolean,
      default: false,
    },
    scoringMethod: {
      type: String,
      enum: ['hybrid_gemini_rubric', 'deterministic_rubric'],
      required: true,
    },
    criteriaScores: [criterionScoreSchema],
    objectiveMetrics: {
      totalUserTurns: { type: Number, default: 0 },
      totalAiQuestions: { type: Number, default: 0 },
      totalWords: { type: Number, default: 0 },
      avgWordsPerTurn: { type: Number, default: 0 },
      avgRelevanceRatio: { type: Number, default: 0 },
      structureSignalsCount: { type: Number, default: 0 },
      resourceConceptCoverage: { type: Number, default: 0 },
      pronunciationSupported: { type: Boolean, default: false },
      avgSpeechWpm: { type: Number, default: null },
      avgSpeechConfidence: { type: Number, default: null },
      voiceMetricsNote: {
        type: String,
        default: 'Speech delivery metrics reflect transcription clarity and pacing only, never psychological or personality traits.',
      },
    },
    subjectiveFeedback: {
      summary: { type: String, required: true },
      strengths: [{ type: String }],
      weaknesses: [{ type: String }],
      detailedCritique: { type: String, required: true },
      improvementTips: [{ type: String }],
      disclaimer: {
        type: String,
        default: 'AI feedback is qualitative guidance derived from your session transcript and should be reviewed alongside objective metrics.',
      },
    },
    questionBreakdown: [questionBreakdownSchema],
    evaluatedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

evaluationSchema.index({ userId: 1, mode: 1, evaluatedAt: -1 });

export const Evaluation = mongoose.model('Evaluation', evaluationSchema);
