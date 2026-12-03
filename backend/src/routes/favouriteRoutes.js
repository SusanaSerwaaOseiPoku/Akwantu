import { Router } from 'express';
import {
  listFavourites,
  addFavourite,
  removeFavourite,
} from '../controllers/favouriteController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', listFavourites);
router.post('/', addFavourite);
router.delete('/:kind/:itemId', removeFavourite);

export default router;
