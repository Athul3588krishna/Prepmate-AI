import mongoose from 'mongoose';
import { PRACTICE_MODES } from './PracticeSession.js';

const knowledgeGapSchema = new mongoose.Schema(
  {
    mode: { type: String, enum: PRACTICE_MODES, required: true },
    criterion: { type: String, required: true },
    criterionLabel: { type: String, required: true },
    currentAvgScore: { type: Number, min: 0, max: 100, required: true },
    targetScore: { type: Number, min: 0, max: 100, default: 80 },
    severity: { type: String, enum: ['high', 'medium', 'low'], required: true },
    description: { type: String, required: true },
  },
  { _id: false }
);

const recommendedTopicSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    mode: { type: String, enum: PRACTICE_MODES, required: true },
    priority: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
    reason: { type: String, required: true },
    relatedResourceIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Resource' }],
  },
  { _id: false }
);

const suggestedResourceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    type: { type: String, default: 'guide' },
    description: { type: String, required: true },
    urlOrRef: { type: String, default: '' },
    isUserResource: { type: Boolean, default: false },
  },
  { _id: false }
);

const practicePlanItemSchema = new mongoose.Schema(
  {
    stepNumber: { type: Number, required: true },
    title: { type: String, required: true },
    mode: { type: String, enum: PRACTICE_MODES, required: true },
    difficulty: { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'intermediate' },
    targetDurationMin: { type: Number, default: 15 },
    goal: { type: String, required: true },
    status: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
    completedAt: { type: Date, default: null },
  },
  { _id: true }
);

const learningPlanSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    generatedFromEvaluationIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Evaluation' }],
    knowledgeGaps: [knowledgeGapSchema],
    recommendedTopics: [recommendedTopicSchema],
    suggestedResources: [suggestedResourceSchema],
    practicePlan: [practicePlanItemSchema],
    baselineScore: { type: Number, default: null },
    currentScore: { type: Number, default: null },
    improvementDelta: { type: Number, default: 0 },
  },
  { timestamps: true }
);

learningPlanSchema.index({ userId: 1, createdAt: -1 });

export const LearningPlan = mongoose.model('LearningPlan', learningPlanSchema);
