import { Router } from 'express';
import * as heroesController from '../controllers/heroesController.js';
import { validateHeroId } from '../validators/heroesValidator.js';

const router = Router();

router.get('/heroes', heroesController.getHeroScoreboard);
router.get('/heroes/:id', validateHeroId, heroesController.getHeroById);
router.get('/:id', validateHeroId, heroesController.getHeroById);

export default router;