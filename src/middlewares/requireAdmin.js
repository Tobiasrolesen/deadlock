import * as adminService from "../services/adminService.js";

//Beskytter admin-routes. Kræver headeren "Authorization: Bearer <token>" med et gyldigt token
export function requireAdmin(req, res, next) {
    const token = (req.headers.authorization || "").replace("Bearer ", "");
    const username = adminService.getAdminByToken(token);

    if (!username) {
        return res.status(401).json({ message: "Du skal være logget ind som admin" });
    }

    //Gemmes på requesten, så controlleren ved hvem der er logget ind
    req.admin = { username: username, token: token };
    next();
}
