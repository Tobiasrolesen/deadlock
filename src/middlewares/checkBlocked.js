import * as blockedService from "../services/blockedService.js";

//Bruges med router.param("id") i userRoutes, så alle routes med :id tjekkes, før data hentes (og før cachen)
export async function checkBlocked(req, res, next, id) {
    if (await blockedService.isBlocked(id)) {
        //403: spilleren findes, men må ikke vises
        return res.status(403).json({ message: blockedService.BANNED_MESSAGE });
    }
    next();
}
