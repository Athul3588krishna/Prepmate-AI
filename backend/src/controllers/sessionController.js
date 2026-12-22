import { PracticeSession } from '../models/PracticeSession.js';
import { Resource } from '../models/Resource.js';
import { Evaluation } from '../models/Evaluation.js';
import { generateOpeningPrompt, generateFollowUpReply } from '../ai/conversationEngine.js';
import { evaluateSession } from '../ai/evaluationEngine.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';

export const createSession = asyncHandler(async (req, res) => {
  const { mode, title, topic, difficulty, interactionMode, resourceIds = [], config = {} } = req.body;

  // Strictly verify ownership of all attached resources
  let resources = [];
  if (resourceIds.length > 0) {
    resources = await Resource.find({
      _id: { $in: resourceIds },
      userId: req.user._id,
    });
    if (resources.length !== resourceIds.length) {
      throw new AppError('One or more attached resources do not belong to your account.', 403, 'FORBIDDEN_RESOURCE');
    }
  }

  const presentationRes = resources.find((r) => r.type === 'presentation' && r.slides?.length > 0);
  const sessionConfig = {
    interviewType: config.interviewType || 'mixed',
    targetRole: config.targetRole || req.user.targetRole || 'Software Engineer',
    currentSlide: 1,
    totalSlides: presentationRes ? presentationRes.slides.length : config.totalSlides || 1,
    gdParticipants:
      mode === 'group_discussion' ? ['Aarav (Analytical)', 'Meera (Practical)'] : [],
  };

  const session = new PracticeSession({
    userId: req.user._id,
    mode,
    title,
    topic: topic || title,
    difficulty: difficulty || req.user.preferredDifficulty || 'intermediate',
    interactionMode: interactionMode || 'text',
    resourceIds: resources.map((r) => r._id),
    status: 'active',
    config: sessionConfig,
    messages: [],
  });

  const openingMessage = await generateOpeningPrompt(session, resources);
  session.messages.push({
    sender: 'ai',
    speakerName: mode === 'group_discussion' ? 'GD Moderator & Panel' : 'PrepMate AI',
    content: openingMessage,
    inputType: 'text',
    slideNumber: mode === 'presentation' ? 1 : undefined,
  });

  await session.save();

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Practice session started.',
    data: { session },
  });
});

export const sendMessage = asyncHandler(async (req, res) => {
  const { content, inputType = 'text', voiceMetrics, slideNumber } = req.body;

  const session = await PracticeSession.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!session) {
    throw new AppError('Practice session not found.', 404, 'SESSION_NOT_FOUND');
  }
  if (session.status !== 'active') {
    throw new AppError('Cannot send messages to a completed session.', 400, 'SESSION_CLOSED');
  }

  const resources = session.resourceIds?.length
    ? await Resource.find({ _id: { $in: session.resourceIds }, userId: req.user._id })
    : [];

  if (typeof slideNumber === 'number' && session.mode === 'presentation') {
    session.config.currentSlide = Math.max(1, Math.min(session.config.totalSlides || 1, slideNumber));
  }

  const userMsg = {
    sender: 'user',
    speakerName: req.user.name,
    content: content.trim(),
    inputType,
    ...(voiceMetrics ? { voiceMetrics } : {}),
    slideNumber: session.mode === 'presentation' ? session.config.currentSlide : undefined,
    timestamp: new Date(),
  };

  session.messages.push(userMsg);

  const aiText = await generateFollowUpReply(session, content.trim(), resources);
  const aiMsg = {
    sender: 'ai',
    speakerName: session.mode === 'group_discussion' ? 'GD Panel' : 'PrepMate AI',
    content: aiText,
    inputType: 'text',
    slideNumber: session.mode === 'presentation' ? session.config.currentSlide : undefined,
    timestamp: new Date(),
  };

  session.messages.push(aiMsg);
  await session.save();

  return sendSuccess(res, {
    message: 'Message processed.',
    data: {
      userMessage: session.messages[session.messages.length - 2],
      aiMessage: session.messages[session.messages.length - 1],
      config: session.config,
    },
  });
});

export const completeAndEvaluateSession = asyncHandler(async (req, res) => {
  const session = await PracticeSession.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!session) {
    throw new AppError('Practice session not found.', 404, 'SESSION_NOT_FOUND');
  }

  const resources = session.resourceIds?.length
    ? await Resource.find({ _id: { $in: session.resourceIds }, userId: req.user._id })
    : [];

  const endedAt = session.endedAt || new Date();
  const durationSeconds = Math.max(
    1,
    Math.round((endedAt.getTime() - new Date(session.startedAt).getTime()) / 1000)
  );

  session.endedAt = endedAt;
  session.durationSeconds = durationSeconds;

  const evalPayload = await evaluateSession(session, resources);

  const evaluation = await Evaluation.findOneAndUpdate(
    { sessionId: session._id, userId: req.user._id },
    {
      ...evalPayload,
      userId: req.user._id,
      sessionId: session._id,
      evaluatedAt: new Date(),
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  session.status = 'evaluated';
  session.evaluationId = evaluation._id;
  await session.save();

  return sendSuccess(res, {
    message: evalPayload.insufficientData
      ? 'Session completed with insufficient response data for scoring.'
      : 'Session completed and evaluated successfully.',
    data: {
      session,
      evaluation,
    },
  });
});

/**
 * Practice History with search, mode/status/date/score filtering, and pagination.
 */
export const listPracticeHistory = asyncHandler(async (req, res) => {
  const {
    mode,
    status,
    q,
    from,
    to,
    minScore,
    maxScore,
    page = '1',
    limit = '12',
  } = req.query;

  const filter = { userId: req.user._id };
  if (mode) filter.mode = mode;
  if (status) filter.status = status;

  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(from);
    if (to) filter.createdAt.$lte = new Date(to);
  }

  if (q && String(q).trim()) {
    const regex = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: regex }, { topic: regex }];
  }

  // Score filtering via Evaluation join
  if (minScore !== undefined || maxScore !== undefined) {
    const evalFilter = { userId: req.user._id, insufficientData: false, overallScore: { $ne: null } };
    if (minScore !== undefined) evalFilter.overallScore.$gte = Number(minScore);
    if (maxScore !== undefined) evalFilter.overallScore.$lte = Number(maxScore);
    const matchingEvals = await Evaluation.find(evalFilter).select('sessionId').lean();
    filter._id = { $in: matchingEvals.map((e) => e.sessionId) };
  }

  const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [sessions, total] = await Promise.all([
    PracticeSession.find(filter)
      .select('-messages')
      .populate('evaluationId', 'overallScore insufficientData scoringMethod evaluatedAt criteriaScores')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    PracticeSession.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Practice history retrieved.',
    data: { sessions },
    meta: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
});

export const getSessionDetails = asyncHandler(async (req, res) => {
  const session = await PracticeSession.findOne({
    _id: req.params.id,
    userId: req.user._id,
  })
    .populate('resourceIds', 'title type originalFileName slides')
    .populate('evaluationId')
    .lean();

  if (!session) {
    throw new AppError('Practice session not found or access denied.', 404, 'SESSION_NOT_FOUND');
  }

  return sendSuccess(res, {
    message: 'Session details retrieved.',
    data: { session },
  });
});
