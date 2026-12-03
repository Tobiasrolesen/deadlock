import { Router } from 'express';
import * as userController from "../controllers/userController.js";
import { checkBlocked } from "../middlewares/checkBlocked.js";
import { validateUserId, validateHeroId, validateName, validateSort } from "../validators/userValidator.js";

const router = Router();

//Kører på alle routes herunder med :id, så blokerede spillere aldrig vises
router.param("id", checkBlocked);

router.get("/:id", validateUserId, userController.getUserById);
router.get("/search/:name", validateName, userController.getUserByName);
router.get("/:id/hero-stats", validateUserId, userController.getHeroStatsByUserId);

router.get("/:id/herolist", validateUserId, validateSort, userController.getPlayedHeroes);
router.get('/:id/herolist/:heroId', validateUserId, validateHeroId, userController.getSpecificHeroOfUser);
router.get('/:id/herolist/:heroId/matches', validateUserId, validateHeroId, userController.getHerosMatchesOfUser);

router.get("/:id/matches", validateUserId, userController.getMatchHistoryByUserId);

export default router;
