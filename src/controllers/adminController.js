import * as adminService from "../services/adminService.js";
import * as blockedService from "../services/blockedService.js";
import { loginSchema, blockSchema } from "../validators/adminValidator.js";

export async function login(req, res) {
    //Body valideres med Joi før vi rører databasen
    const { error, value } = loginSchema.validate(req.body);
    if (error) {
        return res.status(400).json({ message: error.details[0].message });
    }

    try {
        const token = await adminService.login(value.username, value.password);
        if (!token) {
            //Samme besked uanset om brugernavn eller password er forkert
            return res.status(401).json({ message: "Forkert brugernavn eller password" });
        }
        return res.status(200).json({ token: token });
    } catch (err) {
        console.log(err);
        return res.status(503).json({ message: "Login er midlertidigt utilgængeligt" });
    }
}

//requireAdmin har allerede tjekket tokenet, så her skal det bare slettes
export function logout(req, res) {
    adminService.logout(req.admin.token);
    return res.status(200).json({ message: "Du er logget ud" });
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
        return res.status(503).json({ message: "Blokerede spillere er midlertidigt utilgængelige" });
    }
}

export async function blockPlayer(req, res) {
    const { error, value } = blockSchema.validate(req.body);
    if (error) {
        return res.status(400).json({ message: error.details[0].message });
    }

    try {
        await blockedService.blockPlayer(value.account_id, value.personaname);
        return res.status(201).json({ message: "Spilleren er blokeret" });
    } catch (err) {
        console.log(err);
        return res.status(503).json({ message: "Spilleren kunne ikke blokeres lige nu" });
    }
}

export async function unblockPlayer(req, res) {
    if (!/^\d{1,17}$/.test(req.params.id)) {
        return res.status(400).json({ message: "ID må kun indeholde tal" });
    }

    try {
        const removed = await blockedService.unblockPlayer(req.params.id);
        if (!removed) {
            return res.status(404).json({ message: "Spilleren er ikke blokeret" });
        }
        return res.status(200).json({ message: "Blokeringen er fjernet" });
    } catch (err) {
        console.log(err);
        return res.status(503).json({ message: "Blokeringen kunne ikke fjernes lige nu" });
    }
}
