import Joi from "joi";

//Begge felter skal være strings, så man ikke kan sende fx {"$gt": ""} ind som brugernavn (NoSQL-injection)
//.required() på objektet, ellers bliver en tom body (undefined) godkendt
export const loginSchema = Joi.object({
    username: Joi.string().min(3).max(30).required(),
    password: Joi.string().min(8).max(72).required(), //bcrypt bruger kun de første 72 bytes
}).required();

//account_id må kun være cifre - både Steam64-ID (17 cifre) og det korte account-ID godtages
export const blockSchema = Joi.object({
    account_id: Joi.string().pattern(/^\d{1,17}$/).required(),
    personaname: Joi.string().max(64).allow("").default(""),
}).required();

//Tjekker brugernavn og password, før der logges ind
export function validateLogin(req, res, next) {
    const { error } = loginSchema.validate(req.body);
    if (error) {
        return res.status(400).json({ message: error.details[0].message });
    }
    next();
}

//Tjekker spilleren der skal blokeres
export function validateBlockPlayer(req, res, next) {
    const { error, value } = blockSchema.validate(req.body);
    if (error) {
        return res.status(400).json({ message: error.details[0].message });
    }
    req.body = value; //Joi sætter personaname til "" hvis det mangler
    next();
}

//Tjekker ID'et på spilleren der skal fjernes fra blokering
export function validateUnblockPlayer(req, res, next) {
    const { error } = blockSchema.extract("account_id").validate(req.params.id);
    if (error) {
        return res.status(400).json({ message: "User ID must be a number with 1-17 digits" });
    }
    next();
}
