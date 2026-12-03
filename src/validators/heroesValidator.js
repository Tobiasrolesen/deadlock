//Helte-ID må kun være tal
export function validateHeroId(req, res, next) {
    if (!/^\d{1,10}$/.test(req.params.id)) {
        return res.status(400).json({ message: "Hero ID must be a number with 1-10 digits" });
    }
    next();
}
