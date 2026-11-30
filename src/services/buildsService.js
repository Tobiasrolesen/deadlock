import * as buildsRepository from '../repository/buildsRepository.js';

export async function getHeroes() {
    return buildsRepository.getHeroes();
}

export async function getBuilds(heroId) {
    return buildsRepository.getBuilds(heroId);
}
