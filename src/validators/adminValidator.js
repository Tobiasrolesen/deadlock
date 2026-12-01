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
