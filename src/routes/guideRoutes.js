import express from "express";
import { Router } from "express";
import * as guideController from "../controllers/guideController.js";
import { requireAdmin } from "../middlewares/requireAdmin.js";
import { validateGuideUpdate, validateGuideSlug, validateImageIndex } from "../validators/guideValidator.js";

const router = Router();

// Alle besøgende må læse guider, men ændringer kræver først admin-token og derefter inputvalidering.
router.get("/:slug", validateGuideSlug, guideController.getGuide);
router.put("/:slug", requireAdmin, validateGuideSlug, validateGuideUpdate, guideController.updateGuide);
// Billeddata sendes som rå bytes, så uploaden ikke kræver en ekstra multipart-pakke.
router.post(
    "/:slug/images/:index",
    requireAdmin,
    validateGuideSlug,
    validateImageIndex,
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
