import * as adminService from "../services/adminService.js";
import * as blockedService from "../services/blockedService.js";

export async function login(req, res) {
    try {
        const token = await adminService.login(req.body.username, req.body.password);
        if (!token) {
            //Samme besked uanset om brugernavn eller password er forkert
            return res.status(401).json({ message: "Wrong username or password" });
        }
        return res.status(200).json({ token: token });
    } catch (err) {
        console.log(err);
        return res.status(503).json({ message: "Login is temporarily unavailable" });
    }
}

//requireAdmin har allerede tjekket tokenet, så her skal det bare slettes
export function logout(req, res) {
    adminService.logout(req.admin.token);
    return res.status(200).json({ message: "You are logged out" });
}

//Viser hvem der er logget ind. Bruges af frontend til at tjekke om tokenet stadig er gyldigt
export function getLoggedInAdmin(req, res) {
    return res.status(200).json({ username: req.admin.username });
}

// ----- Blokering af spillere -----

export async function getBlockedPlayers(req, res) {
    try {
        const players = await blockedService.getBlockedPlayers();
        return res.status(200).json(players);
    } catch (err) {
        console.log(err);
        return res.status(503).json({ message: "Blocked players are temporarily unavailable" });
    }
}

export async function blockPlayer(req, res) {
    try {
        await blockedService.blockPlayer(req.body.account_id, req.body.personaname);
        return res.status(201).json({ message: "Player blocked" });
    } catch (err) {
        console.log(err);
        return res.status(503).json({ message: "Could not block the player" });
    }
}

export async function unblockPlayer(req, res) {
    try {
        const removed = await blockedService.unblockPlayer(req.params.id);
        if (!removed) {
            return res.status(404).json({ message: "Player is not blocked" });
        }
        return res.status(200).json({ message: "Player unblocked" });
    } catch (err) {
        console.log(err);
        return res.status(503).json({ message: "Could not unblock the player" });
    }
}
