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
    try {
        return res.json(await buildsService.getBuilds(Number(heroId)));
    } catch (error) {
        console.error('Could not load builds:', error);
        return res.status(503).json({ message: 'Builds are temporarily unavailable' });
    }
}
