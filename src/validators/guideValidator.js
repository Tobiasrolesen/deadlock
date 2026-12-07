import Joi from "joi";

// Kun guidefelter accepteres; null i textSlots betyder, at den pågældende tekst ikke er ændret.
const guideUpdateSchema = Joi.object({
    title: Joi.string().trim().min(1).max(160).required(),
    intro: Joi.string().trim().min(1).max(500).required(),
    textSlots: Joi.array().items(Joi.string().pattern(/\S/).max(10000).allow(null)).min(1).max(2000).required(),
}).required();
//Kun de to guides findes, og billedets nummer skal være et helt tal fra 0
const slugSchema = Joi.string().valid("map", "objectives").required();
const imageIndexSchema = Joi.number().integer().min(0).required();

//Ukendte guides giver 404, ligesom når guiden ikke findes i databasen
export function validateGuideSlug(req, res, next) {
    const { error } = slugSchema.validate(req.params.slug);
    if (error) {
        return res.status(404).json({ message: "Guide not found" });
    }
    next();
}

export function validateImageIndex(req, res, next) {
    const { error } = imageIndexSchema.validate(req.params.index);
    if (error) {
        return res.status(400).json({ message: "A valid image file and image index are required" });
    }
    next();
}

export function validateGuideUpdate(req, res, next) {
    // Brug Joi's rensede værdier videre i controlleren, eller stop med en klientfejl.
    const { error, value } = guideUpdateSchema.validate(req.body);
    if (error) {
        return res.status(400).json({ message: error.details[0].message });
    }
    req.body = value;
    next();
}
