import { Router } from 'express';
import {
  listTransportProviders,
  getTransportProvider,
  createTransportProvider,
  updateTransportProvider,
  deleteTransportProvider,
} from '../controllers/providerController.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/', listTransportProviders);
router.get('/:id', getTransportProvider);
router.post('/', requireAuth, requireAdmin, createTransportProvider);
router.patch('/:id', requireAuth, requireAdmin, updateTransportProvider);
router.delete('/:id', requireAuth, requireAdmin, deleteTransportProvider);

export default router;
