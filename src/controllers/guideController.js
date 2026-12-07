import * as guideService from "../services/guideService.js";

// Controlleren oversætter API-kald til servicekald og vælger passende HTTP-statuskoder.
export async function getGuide(req, res) {
    try {
        const guide = await guideService.getGuide(req.params.slug);
        if (!guide) {
            return res.status(404).json({ message: "Guide not found" });
        }
        return res.status(200).json(guide);
    } catch (error) {
        console.error("Could not load guide:", error);
        return res.status(503).json({ message: "Guide is temporarily unavailable" });
    }
}

export async function updateGuide(req, res) {
    try {
        const guide = await guideService.updateGuide(req.params.slug, req.body.title, req.body.intro, req.body.textSlots);
        if (guide === null) {
            return res.status(404).json({ message: "Guide not found" });
        }
        if (guide === false) {
            return res.status(400).json({ message: "Guide text fields do not match the saved guide" });
        }
        return res.status(200).json(guide);
    } catch (error) {
        console.error("Could not save guide changes:", error);
        return res.status(503).json({ message: "Guide changes could not be saved" });
    }
}

export async function updateGuideImage(req, res) {
    const imageIndex = Number(req.params.index);
    // express.raw giver en Buffer; afvis ugyldigt indeks eller forkert request-body før servicekaldet.
    if (!Number.isSafeInteger(imageIndex) || imageIndex < 0 || !Buffer.isBuffer(req.body)) {
        return res.status(400).json({ message: "A valid image file and image index are required" });
    }

    try {
        const guide = await guideService.updateGuideImage(
            req.params.slug,
            imageIndex,
            req.headers["content-type"],
            req.body
        );
        if (guide === null) {
            return res.status(404).json({ message: "Guide image not found" });
        }
        if (guide === false) {
            return res.status(400).json({ message: "Upload a valid PNG, JPEG, WebP, or GIF image" });
        }
        return res.status(200).json(guide);
    } catch (error) {
        console.error("Could not save guide image:", error);
        return res.status(503).json({ message: "Guide image could not be saved" });
    }
}
