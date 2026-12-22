import { LearningPlan } from '../models/LearningPlan.js';
import { generateLearningRecommendations } from '../services/recommendationService.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';

export const getLatestRecommendations = asyncHandler(async (req, res) => {
  let plan = await LearningPlan.findOne({ userId: req.user._id }).sort({ createdAt: -1 }).lean();

  if (!plan) {
    plan = await generateLearningRecommendations(req.user._id);
  }

  return sendSuccess(res, {
    message: 'Personalized learning recommendations retrieved.',
    data: { plan },
  });
});

export const regenerateRecommendations = asyncHandler(async (req, res) => {
  const plan = await generateLearningRecommendations(req.user._id);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Personalized learning plan generated.',
    data: { plan },
  });
});

export const updatePlanStepStatus = asyncHandler(async (req, res) => {
  const { planId, stepId } = req.params;
  const { status } = req.body;

  const plan = await LearningPlan.findOne({ _id: planId, userId: req.user._id });
  if (!plan) {
    throw new AppError('Learning plan not found.', 404, 'PLAN_NOT_FOUND');
  }

  const step = plan.practicePlan.id(stepId);
  if (!step) {
    throw new AppError('Practice plan step not found.', 404, 'STEP_NOT_FOUND');
  }

  step.status = status;
  step.completedAt = status === 'completed' ? new Date() : null;
  await plan.save();

  return sendSuccess(res, {
    message: 'Practice plan step updated.',
    data: { plan },
  });
});
