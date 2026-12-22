import { Evaluation } from '../models/Evaluation.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';

export const getEvaluationBySession = asyncHandler(async (req, res) => {
  const evaluation = await Evaluation.findOne({
    sessionId: req.params.sessionId,
    userId: req.user._id,
  }).lean();

  if (!evaluation) {
    throw new AppError('Evaluation report not found for this session.', 404, 'EVALUATION_NOT_FOUND');
  }

  return sendSuccess(res, {
    message: 'Evaluation report retrieved.',
    data: { evaluation },
  });
});

export const listEvaluations = asyncHandler(async (req, res) => {
  const filter = { userId: req.user._id };
  if (req.query.mode) {
    filter.mode = req.query.mode;
  }

  const evaluations = await Evaluation.find(filter)
    .populate('sessionId', 'title topic mode difficulty createdAt durationSeconds')
    .sort({ evaluatedAt: -1 })
    .limit(30)
    .lean();

  return sendSuccess(res, {
    message: 'Evaluations retrieved.',
    data: { evaluations },
  });
});
