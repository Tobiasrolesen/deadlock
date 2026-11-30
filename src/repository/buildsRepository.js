import axios from 'axios';

export async function getHeroes() {
    const response = await axios.get('https://api.deadlock-api.com/v1/assets/heroes', { timeout: 5000 });
    if (!Array.isArray(response.data)) throw new Error('Invalid heroes response');
    return response.data
        .filter(hero => Number.isInteger(hero.id) && typeof hero.name === 'string')
        .map(hero => ({ id: hero.id, name: hero.name }))
        .sort((a, b) => a.name.localeCompare(b.name));
}

export async function getBuilds(heroId) {
    const seasonsResponse = await axios.get('https://api.deadlock-api.com/v1/assets/ranked-seasons', {
        timeout: 5000,
    });
    if (!Array.isArray(seasonsResponse.data)) throw new Error('Invalid ranked seasons response');
    const now = Math.floor(Date.now() / 1000);
    const active = seasonsResponse.data.flatMap(season =>
        (Array.isArray(season.intervals) ? season.intervals : [])
            .filter(interval => Number.isInteger(interval.start_timestamp) &&
                Number.isInteger(interval.end_timestamp) &&
                interval.start_timestamp <= now && now < interval.end_timestamp)
            .map(interval => ({ season, interval }))
    );
    if (active.length !== 1 || typeof active[0].season.name !== 'string') {
        throw new Error('Could not determine the current ranked season');
    }
    const { season, interval } = active[0];
    const seasonStart = Math.min(...season.intervals
        .filter(entry => Number.isInteger(entry.start_timestamp) && entry.start_timestamp <= now)
        .map(entry => entry.start_timestamp));

    const statsResponse = await axios.get(`https://api.deadlock-api.com/v1/analytics/hero-build-stats/${heroId}`, {
        params: {
            match_mode: 'ranked',
            min_unix_timestamp: seasonStart,
            max_unix_timestamp: interval.end_timestamp - 1,
            min_matches: 20,
        },
        timeout: 30000,
    });
    if (!Array.isArray(statsResponse.data)) throw new Error('Invalid build statistics response');
    const stats = statsResponse.data;
    if (stats.some(entry => !Number.isSafeInteger(entry.hero_build_id) ||
        !Number.isInteger(entry.matches) || entry.matches < 20 ||
        !Number.isInteger(entry.wins) || entry.wins < 0 || entry.wins > entry.matches ||
        !Number.isInteger(entry.players) || entry.players < 0)) {
        throw new Error('Invalid build statistics');
    }

    const builds = [];
    const rankedEntries = [...stats].sort((a, b) => b.matches - a.matches).slice(0, 10);
    for (let index = 0; index < rankedEntries.length; index += 3) {
        const batch = await Promise.all(rankedEntries.slice(index, index + 3).map(async entry => {
            const response = await axios.get('https://api.deadlock-api.com/v1/builds', {
                params: {
                    hero_id: heroId,
                    build_id: entry.hero_build_id,
                    only_latest: true,
                    min_unix_timestamp: seasonStart,
                    limit: 1,
                },
                timeout: 5000,
            });
            if (!Array.isArray(response.data)) throw new Error('Invalid builds response');
            if (!response.data.length) return null;
            const build = response.data[0];
            if (build.hero_build?.hero_build_id !== entry.hero_build_id ||
                build.hero_build?.hero_id !== heroId ||
                !Number.isInteger(build.hero_build.last_updated_timestamp) ||
                build.hero_build.last_updated_timestamp < seasonStart) {
                throw new Error('Invalid build details');
            }
            return { ...build, ranked_stats: {
                matches: entry.matches,
                wins: entry.wins,
                players: entry.players,
            } };
        }));
        builds.push(...batch.filter(Boolean));
    }
    return { season: { name: season.name, start_timestamp: seasonStart }, builds };
}
