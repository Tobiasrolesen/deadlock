import {Router} from 'express';
const router = Router();

import * as itemsController from '../controllers/itemsController.js'
import { validateItemId, validateHeroId, validateSlotType } from '../validators/itemsValidator.js';

router.get('/', itemsController.getAllItems);
router.get('/hero/:id', validateHeroId, itemsController.getItemByHeroId);
router.get('/slot/:slot_type', validateSlotType, itemsController.getItemBySlotType); //can be weapon, spirit or vitality.
router.get('/type/upgrade', itemsController.getItemByType); //can be ability, weapon or upgrade.
router.get('/:id', validateItemId, itemsController.getItemById);

export default router;