import { Router } from 'express';
import {
  createBooking,
  listBookings,
  getBooking,
  requestCancellation,
  requestModification,
  updateBookingStatus,
  updateDriverAssignment,
} from '../controllers/bookingController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', listBookings);
router.post('/', createBooking);
router.get('/:id', getBooking);
router.patch('/:id/cancel', requestCancellation);
router.post('/:id/modify', requestModification);
router.patch('/:id/status', updateBookingStatus);
router.patch('/:id/driver', updateDriverAssignment);

export default router;
