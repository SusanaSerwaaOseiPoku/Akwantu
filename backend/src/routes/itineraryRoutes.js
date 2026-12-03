import { Router } from 'express';
import {
  listItinerary,
  addItineraryItem,
  updateItineraryItem,
  saveAllDrafts,
  deleteItineraryItem,
  clearItinerary,
} from '../controllers/itineraryController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', listItinerary);
router.post('/', addItineraryItem);
router.patch('/save-all', saveAllDrafts);
router.patch('/:id', updateItineraryItem);
router.delete('/:id', deleteItineraryItem);
router.delete('/', clearItinerary);

export default router;
