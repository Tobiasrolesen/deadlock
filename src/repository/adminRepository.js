import Admin from "../models/admin.js";

//Finder en admin i databasen ud fra brugernavn. Returnerer null hvis den ikke findes
export async function getAdminByUsername(username) {
    return Admin.findOne({ username: username });
}
