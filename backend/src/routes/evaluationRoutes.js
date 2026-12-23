import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { validateObjectId } from '../middleware/validate.js';
import { getEvaluationBySession, listEvaluations } from '../controllers/evaluationController.js';

const router = Router();
router.use(protect);

router.get('/', listEvaluations);
router.get('/session/:sessionId', validateObjectId('sessionId'), getEvaluationBySession);

export default router;
