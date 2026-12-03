import Joi from "joi";

//Steam64-ID er det længste bruger-ID med 17 cifre
const userIdSchema = Joi.string().pattern(/^\d{1,17}$/).required();
const heroIdSchema = Joi.string().pattern(/^\d{1,10}$/).required();
const nameSchema = Joi.string().trim().max(64).required();
//Sortering er valgfri, men skal være en af de kendte
const sortSchema = Joi.string().valid("time_played", "wins", "matches_played", "kills", "deaths");

export function validateUserId(req, res, next) {
    const { error } = userIdSchema.validate(req.params.id);
    if (error) {
        return res.status(400).json({ message: "User ID must be a number with 1-17 digits" });
    }
    next();
}

export function validateHeroId(req, res, next) {
    const { error } = heroIdSchema.validate(req.params.heroId);
    if (error) {
        return res.status(400).json({ message: "Hero ID must be a number with 1-10 digits" });
    }
    next();
}

export function validateName(req, res, next) {
    const { error } = nameSchema.validate(req.params.name);
    if (error) {
        return res.status(400).json({ message: "Player name must be 1-64 characters" });
    }
    next();
}

export function validateSort(req, res, next) {
    const { error } = sortSchema.validate(req.query.sort);
    if (error) {
        return res.status(400).json({ message: "Invalid sort option" });
    }
    next();
}
