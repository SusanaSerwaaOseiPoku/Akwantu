import { Router } from 'express';
import {
  listSupportCases,
  createSupportCase,
  updateSupportCaseStatus,
} from '../controllers/supportController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', listSupportCases);
router.post('/', createSupportCase);
router.patch('/:id', updateSupportCaseStatus);

export default router;
