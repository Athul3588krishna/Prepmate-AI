import { getUserAnalytics } from '../services/analyticsService.js';
import { asyncHandler, sendSuccess } from '../utils/apiResponse.js';

export const getDashboardAnalytics = asyncHandler(async (req, res) => {
  const { mode } = req.query;
  const analytics = await getUserAnalytics(req.user._id, { mode });

  return sendSuccess(res, {
    message: 'Performance analytics retrieved.',
    data: { analytics },
  });
});
