import * as adminService from "../services/adminService.js";
import { loginSchema } from "../validators/adminValidator.js";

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
