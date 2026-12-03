//Login-forsøg: ip -> { count, savedAt }
const attempts = new Map();

//Højst 3 forkerte forsøg på 15 minutter
const MAX_ATTEMPTS = 3;
const LIMIT_TIME = 15 * 60 * 1000;

export function limitLogin(req, res, next) {
    let saved = attempts.get(req.ip);
    if (!saved || Date.now() - saved.savedAt >= LIMIT_TIME) {
        saved = { count: 0, savedAt: Date.now() };
        attempts.set(req.ip, saved);
    }

    if (saved.count >= MAX_ATTEMPTS) {
        return res.status(429).json({ message: "Too many login attempts. Try again later" });
    }

    //Tælles før login tjekkes, så man ikke kan omgå grænsen ved at sende mange forsøg på samme tid
    saved.count++;

    //Kun forkerte logins (401) tæller. Alt andet nulstiller
    res.on("finish", () => {
        if (res.statusCode !== 401) {
            attempts.delete(req.ip);
        }
    });
    next();
}
