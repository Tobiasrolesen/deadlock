//Item-ID må kun være tal
export function validateItemId(req, res, next) {
    if (!/^\d{1,10}$/.test(req.params.id)) {
        return res.status(400).json({ message: "Item ID must be a number with 1-10 digits" });
    }
    next();
}

//Helte-ID må kun være tal
export function validateHeroId(req, res, next) {
    if (!/^\d{1,10}$/.test(req.params.id)) {
        return res.status(400).json({ message: "Hero ID must be a number with 1-10 digits" });
    }
    next();
}

//Slot skal være en af de tre, der findes i spillet
export function validateSlotType(req, res, next) {
    const slotTypes = ["weapon", "spirit", "vitality"];
    if (!slotTypes.includes(req.params.slot_type)) {
        return res.status(400).json({ message: "Slot must be weapon, spirit or vitality" });
    }
    next();
}
