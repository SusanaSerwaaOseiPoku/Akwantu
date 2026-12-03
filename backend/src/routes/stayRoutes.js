import { Router } from 'express';
import {
  listStays,
  getStay,
  createStay,
  updateStay,
  deleteStay,
} from '../controllers/stayController.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/', listStays);
router.get('/:id', getStay);
router.post('/', requireAuth, requireAdmin, createStay);
router.patch('/:id', requireAuth, requireAdmin, updateStay);
router.delete('/:id', requireAuth, requireAdmin, deleteStay);

export default router;
