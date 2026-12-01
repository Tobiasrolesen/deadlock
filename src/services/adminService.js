import bcrypt from "bcrypt";
import crypto from "node:crypto";
import * as adminRepository from "../repository/adminRepository.js";

//Aktive logins: token -> { username, savedAt }
//Ligger i hukommelsen, så alle admins logges ud når serveren genstarter
const tokens = new Map();

//Et login er gyldigt i 1 time
const TOKEN_TIME = 60 * 60 * 1000;

//Bruges når brugernavnet ikke findes. Så køres bcrypt.compare altid, svaret tager
//lige lang tid og man kan ikke gætte hvilke brugernavne der findes ud fra svartiden
const DUMMY_HASH = "$2b$10$fR8cjLa9dh6U8PBy5/q5s.izF0X4SvhS42TpnUx7S0oAS1zVW0oNa";

//Tjekker brugernavn og password. Returnerer et nyt token ved korrekt login, ellers null
export async function login(username, password) {
    const admin = await adminRepository.getAdminByUsername(username);

    //bcrypt hasher det indtastede password og sammenligner med hashen fra databasen
    const passwordMatches = await bcrypt.compare(password, admin ? admin.passwordHash : DUMMY_HASH);
    if (!admin || !passwordMatches) {
        return null;
    }

    //Tilfældigt token der ikke kan gættes
    const token = crypto.randomBytes(32).toString("hex");
    tokens.set(token, { username: admin.username, savedAt: Date.now() });
    return token;
}

export function logout(token) {
    tokens.delete(token);
}

//Returnerer brugernavnet hvis tokenet er gyldigt, ellers null. Udløbne tokens slettes
export function getAdminByToken(token) {
    const saved = tokens.get(token);
    if (!saved) {
        return null;
    }
    if (Date.now() - saved.savedAt >= TOKEN_TIME) {
        tokens.delete(token);
        return null;
    }
    return saved.username;
}
