import { Router } from 'express';
import * as userController from "../controllers/userController.js";
import { checkBlocked } from "../middlewares/checkBlocked.js";

const router = Router();

//Kører på alle routes herunder med :id, så blokerede spillere aldrig vises
router.param("id", checkBlocked);

router.get("/:id", userController.getUserById);
router.get("/search/:name", userController.getUserByName);
router.get("/:id/hero-stats", userController.getHeroStatsByUserId);

router.get("/:id/herolist", userController.getPlayedHeroes);
router.get('/:id/herolist/:heroId', userController.getSpecificHeroOfUser);
router.get('/:id/herolist/:heroId/matches', userController.getHerosMatchesOfUser);

router.get("/:id/matches", userController.getMatchHistoryByUserId);

export default router;
