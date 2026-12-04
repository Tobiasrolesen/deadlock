import express from "express";
import { Router } from "express";
import * as guideController from "../controllers/guideController.js";
import { requireAdmin } from "../middlewares/requireAdmin.js";
import { validateGuideUpdate } from "../validators/guideValidator.js";

const router = Router();

// Alle besøgende må læse guider, men ændringer kræver først admin-token og derefter inputvalidering.
router.get("/:slug", guideController.getGuide);
router.put("/:slug", requireAdmin, validateGuideUpdate, guideController.updateGuide);
// Billeddata sendes som rå bytes, så uploaden ikke kræver en ekstra multipart-pakke.
router.post(
    "/:slug/images/:index",
    requireAdmin,
    express.raw({ type: ["image/png", "image/jpeg", "image/webp", "image/gif"], limit: "5mb" }),
    (error, req, res, next) => {
        if (error.type === "entity.too.large") {
            return res.status(413).json({ message: "Image must be 5 MB or smaller" });
        }
        return next(error);
    },
    guideController.updateGuideImage
);

export default router;
