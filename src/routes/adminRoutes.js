import { Router } from "express";
import * as adminController from "../controllers/adminController.js";
import { requireAdmin } from "../middlewares/requireAdmin.js";

const router = Router();

router.post("/login", adminController.login);

//Routes med requireAdmin kræver at man er logget ind
router.post("/logout", requireAdmin, adminController.logout);
router.get("/me", requireAdmin, adminController.getLoggedInAdmin);

router.get("/blocked", requireAdmin, adminController.getBlockedPlayers);
router.post("/blocked", requireAdmin, adminController.blockPlayer);
router.delete("/blocked/:id", requireAdmin, adminController.unblockPlayer);

export default router;
