import * as blockedService from "../services/blockedService.js";

//Bruges med router.param("id") i userRoutes, så alle routes med :id tjekkes, før data hentes (og før cachen)
export async function checkBlocked(req, res, next, id) {
    if (await blockedService.isBlocked(id)) {
        //Samme svar som hvis spilleren ikke findes, så man ikke kan se at spilleren er blokeret
        return res.status(404).json({ message: "User Not Found" });
    }
    next();
}
