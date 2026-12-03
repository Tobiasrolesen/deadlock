import Joi from "joi";

//4294967295 er det højeste ID, API'et godtager
const heroIdSchema = Joi.number().integer().min(0).max(4294967295).required();

export function validateHeroId(req, res, next) {
    const { error } = heroIdSchema.validate(req.params.heroId);
    if (error) {
        return res.status(400).json({ message: "Hero ID must be a valid numeric ID" });
    }
    next();
}
