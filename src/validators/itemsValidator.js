import Joi from "joi";

//Bruges til både item-ID og helte-ID, som begge kun må være tal
const idSchema = Joi.string().pattern(/^\d{1,10}$/).required();
const slotTypeSchema = Joi.string().valid("weapon", "spirit", "vitality").required();

export function validateItemId(req, res, next) {
    const { error } = idSchema.validate(req.params.id);
    if (error) {
        return res.status(400).json({ message: "Item ID must be a number with 1-10 digits" });
    }
    next();
}

export function validateHeroId(req, res, next) {
    const { error } = idSchema.validate(req.params.id);
    if (error) {
        return res.status(400).json({ message: "Hero ID must be a number with 1-10 digits" });
    }
    next();
}

export function validateSlotType(req, res, next) {
    const { error } = slotTypeSchema.validate(req.params.slot_type);
    if (error) {
        return res.status(400).json({ message: "Slot must be weapon, spirit or vitality" });
    }
    next();
}
