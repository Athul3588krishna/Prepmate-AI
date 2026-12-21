import mongoose from 'mongoose';

export const PRACTICE_MODES = [
  'interview',
  'presentation',
  'viva',
  'group_discussion',
  'communication',
];

const voiceMetricsSchema = new mongoose.Schema(
  {
    durationSec: { type: Number, min: 0 },
    wordCount: { type: Number, min: 0 },
    wpm: { type: Number, min: 0 },
    confidence: { type: Number, min: 0, max: 1 },
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    sender: {
      type: String,
      enum: ['user', 'ai', 'system'],
      required: true,
    },
    speakerName: { type: String, default: 'PrepMate AI' },
    content: { type: String, required: true },
    inputType: {
      type: String,
      enum: ['text', 'voice'],
      default: 'text',
    },
    voiceMetrics: { type: voiceMetricsSchema, default: undefined },
    slideNumber: { type: Number, default: undefined },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: true }
);

const practiceSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    mode: {
      type: String,
      enum: PRACTICE_MODES,
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180,
    },
    topic: {
      type: String,
      trim: true,
      maxlength: 240,
      default: '',
    },
    difficulty: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'intermediate',
    },
    interactionMode: {
      type: String,
      enum: ['text', 'voice', 'mixed'],
      default: 'text',
    },
    resourceIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Resource',
      },
    ],
    status: {
      type: String,
      enum: ['active', 'completed', 'evaluated'],
      default: 'active',
      index: true,
    },
    config: {
      interviewType: { type: String, enum: ['hr', 'technical', 'mixed'], default: 'mixed' },
      targetRole: { type: String, default: '' },
      currentSlide: { type: Number, default: 1 },
      totalSlides: { type: Number, default: 1 },
      gdParticipants: [{ type: String }],
    },
    messages: [messageSchema],
    startedAt: { type: Date, default: Date.now },
    endedAt: { type: Date, default: null },
    durationSeconds: { type: Number, default: 0 },
    evaluationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Evaluation',
      default: null,
    },
  },
  { timestamps: true }
);

practiceSessionSchema.index({ userId: 1, mode: 1, createdAt: -1 });
practiceSessionSchema.index({ title: 'text', topic: 'text' });

export const PracticeSession = mongoose.model('PracticeSession', practiceSessionSchema);
