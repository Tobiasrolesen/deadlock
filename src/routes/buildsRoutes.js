import { Router } from 'express';
import * as buildsController from '../controllers/buildsController.js';

const router = Router();

router.get('/heroes', buildsController.getHeroes);
router.get('/:heroId', buildsController.getBuilds);

export default router;
