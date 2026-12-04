import Joi from "joi";

// Kun guidefelter accepteres; null i textSlots betyder, at den pågældende tekst ikke er ændret.
const guideUpdateSchema = Joi.object({
    title: Joi.string().trim().min(1).max(160).required(),
    intro: Joi.string().trim().min(1).max(500).required(),
    textSlots: Joi.array().items(Joi.string().pattern(/\S/).max(10000).allow(null)).min(1).max(2000).required(),
}).required();

export function validateGuideUpdate(req, res, next) {
    // Brug Joi's rensede værdier videre i controlleren, eller stop med en klientfejl.
    const { error, value } = guideUpdateSchema.validate(req.body);
    if (error) {
        return res.status(400).json({ message: error.details[0].message });
    }
    req.body = value;
    next();
}
