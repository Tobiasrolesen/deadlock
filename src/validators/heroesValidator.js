import Joi from "joi";

const heroIdSchema = Joi.string().pattern(/^\d{1,10}$/).required();

//Helte-ID må kun være tal
export function validateHeroId(req, res, next) {
    const { error } = heroIdSchema.validate(req.params.id);
    if (error) {
        return res.status(400).json({ message: "Hero ID must be a number with 1-10 digits" });
    }
    next();
}
