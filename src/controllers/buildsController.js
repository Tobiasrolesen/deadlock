import * as buildsService from '../services/buildsService.js';

export async function getHeroes(req, res) {
    try {
        return res.json(await buildsService.getHeroes());
    } catch (error) {
        console.error('Could not load build heroes:', error);
        return res.status(503).json({ message: 'Heroes are temporarily unavailable' });
    }
}

export async function getBuilds(req, res) {
    const heroId = req.params.heroId;
    if (!/^\d+$/.test(heroId) || !Number.isSafeInteger(Number(heroId)) || Number(heroId) > 4294967295) {
        return res.status(400).json({ message: 'Hero ID must be a valid numeric ID' });
    }

    try {
        return res.json(await buildsService.getBuilds(Number(heroId)));
    } catch (error) {
        console.error('Could not load builds:', error);
        return res.status(503).json({ message: 'Builds are temporarily unavailable' });
    }
}
