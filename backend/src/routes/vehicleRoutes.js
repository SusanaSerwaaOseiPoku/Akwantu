import { Router } from 'express';
import {
  listVehicles,
  getVehicle,
  createVehicle,
  updateVehicle,
  deleteVehicle,
} from '../controllers/vehicleController.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/', listVehicles);
router.get('/:id', getVehicle);
router.post('/', requireAuth, requireAdmin, createVehicle);
router.patch('/:id', requireAuth, requireAdmin, updateVehicle);
router.delete('/:id', requireAuth, requireAdmin, deleteVehicle);

export default router;
