import * as userService from "../services/userService.js";
import * as blockedService from "../services/blockedService.js";

//gentagen funktion til at hente sine egne helte
async function getYourHeroes(req, res, serviceFunction, errorMessage){
    try {
        const heroList = await serviceFunction(req.params.id);

        return res.status(200).json(heroList);
    } catch (err){
        console.log(err);
        return res.status(503).json({
            message: errorMessage
        });
    }
}

//samme som ovenover men så det gælder for både userId og heroId
async function getSpecificHero(req, res, serviceFunction, errorMessage, ...args){
    try {
        const heroData = await serviceFunction(req.params.id, ...args);

        return res.status(200).json(heroData);
    } catch (err){
        console.log(err);
        //404 når spilleren ikke har spillet helten, ellers er API'et nede
        return res.status(err.status === 404 ? 404 : 503).json({
            message: err.status === 404 ? err.message : errorMessage
        });
    }
}



export async function getUserById(req, res) {
    const user = await userService.getUserById(req.params.id);
    if (!user) {
        return res.status(404).send({
            message: "User Not Found",
        });
    }
    return res.status(200).json(user);
}

export async function getUserByName(req, res){
    const user = await userService.getUserByName(req.params.name);
    if (!user){
        return res.status(404).send({
            message: "User Not Found",
        });
    }
    //Blokerede spillere får en besked om at de er bannet
    if (await blockedService.isBlocked(user.account_id)){
        return res.status(403).json({ message: blockedService.BANNED_MESSAGE });
    }
    return res.status(200).json(user);
}

export async function getHeroStatsByUserId(req, res){
    const user = await userService.getHeroStatsByUserId(req.params.id);
    if (!user){
        return res.status(404).send({
            message: "No stats were found"
        })
    }
    return res.status(200).json(user)
}

export async function getPlayedHeroes(req, res){
    return getYourHeroes(
        req,
        res,
        (id) => userService.getPlayedHeroes(id, req.query.sort),
        "Could not load played heroes"
    );
}


export async function getSpecificHeroOfUser(req, res){
    return getSpecificHero(
        req,
        res,
        userService.getSpecificHeroOfUser,
        "Could not load stats for this hero",
        req.params.heroId
    );
}

export async function getHerosMatchesOfUser(req, res){
    return getSpecificHero(
        req,
        res,
        userService.getHerosMatchesOfUser,
        "Could not load matches for this hero",
        req.params.heroId
    )
}

export async function getMatchHistoryByUserId(req, res){
    const user = await userService.getMatchHistoryByUserId(req.params.id);
    if (!user){
        return res.status(404).send({
            message: "No matches were found"
        })
    }
    return res.status(200).json(user);
}
