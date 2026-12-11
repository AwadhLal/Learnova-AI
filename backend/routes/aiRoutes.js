import express from 'express';
import {
  askTutorController,
  generateQuizController,
  generateStudyPlanController,
  getMyStudyPlan,
  summarizeLessonController,
  getRecommendationsController,
  adminGenerateContentController,
  healthCheckAIController,
} from '../controllers/aiController.js';
import { protect, optionalProtect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/health-check', healthCheckAIController);
router.post('/tutor', optionalProtect, askTutorController);
router.post('/generate-quiz', optionalProtect, generateQuizController);
router.post('/study-plan', optionalProtect, generateStudyPlanController);
router.get('/study-plan/my', protect, getMyStudyPlan);
router.post('/summarize', optionalProtect, summarizeLessonController);
router.get('/recommendations', protect, getRecommendationsController);

// Admin AI Tool
router.post('/admin-generate', protect, authorize('admin'), adminGenerateContentController);

export default router;
