import { Router } from "express";
import * as adminController from "../controllers/adminController.js";
import { requireAdmin } from "../middlewares/requireAdmin.js";
import { limitLogin } from "../middlewares/limitLogin.js";
import { validateLogin, validateBlockPlayer, validateUnblockPlayer } from "../validators/adminValidator.js";

const router = Router();

router.post("/login", validateLogin, limitLogin, adminController.login);

//Routes med requireAdmin kræver at man er logget ind
router.post("/logout", requireAdmin, adminController.logout);
router.get("/me", requireAdmin, adminController.getLoggedInAdmin);

router.get("/blocked", requireAdmin, adminController.getBlockedPlayers);
router.post("/blocked", requireAdmin, validateBlockPlayer, adminController.blockPlayer);
router.delete("/blocked/:id", requireAdmin, validateUnblockPlayer, adminController.unblockPlayer);

export default router;
