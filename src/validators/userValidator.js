//Bruger-ID må kun være tal. Steam64-ID er det længste med 17 cifre
export function validateUserId(req, res, next) {
    if (!/^\d{1,17}$/.test(req.params.id)) {
        return res.status(400).json({ message: "User ID must be a number with 1-17 digits" });
    }
    next();
}

//Helte-ID må kun være tal
export function validateHeroId(req, res, next) {
    if (!/^\d{1,10}$/.test(req.params.heroId)) {
        return res.status(400).json({ message: "Hero ID must be a number with 1-10 digits" });
    }
    next();
}

//Spillernavn må ikke være tomt eller for langt
export function validateName(req, res, next) {
    const name = req.params.name.trim();
    if (!name || name.length > 64) {
        return res.status(400).json({ message: "Player name must be 1-64 characters" });
    }
    next();
}

//Sortering er valgfri, men skal være en af de kendte
export function validateSort(req, res, next) {
    const sortOptions = ["time_played", "wins", "matches_played", "kills", "deaths"];
    if (req.query.sort && !sortOptions.includes(req.query.sort)) {
        return res.status(400).json({ message: "Invalid sort option" });
    }
    next();
}
