import { Router } from 'express';
import * as buildsController from '../controllers/buildsController.js';
import { validateHeroId } from '../validators/buildsValidator.js';

const router = Router();

router.get('/heroes', buildsController.getHeroes);
router.get('/:heroId', validateHeroId, buildsController.getBuilds);

export default router;
