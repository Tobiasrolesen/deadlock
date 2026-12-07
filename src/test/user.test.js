import { test, expect } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { sortPlayedHeroes, getUserById, getUserByName, getHeroStatsByUserId, getMatchHistoryByUserId, isCacheExpired } from '../services/userService.js';
test('GET /api/user/id returns correct id', async t => {
    const id = "76561198200356797"
    const response = await request(app).get(`/api/user/${id}`);
    expect(response.status).toBe(200);
    expect(response.body.account_id).toBe(id)
})

test('GET /api/user/name returns correct name', async t =>{
    const name = "Matelund"
    const response = await request(app).get(`/api/user/search/${name}`);
    expect(response.status).toBe(200);
    expect(response.body.personaname).toBe(name)
})

test('GET /api/user/name returns 404 for none extisting name', async t =>{
    const name = "Nonexistingfalsename123943ksofk"
    const response = await request(app).get(`/api/user/search/${name}`);
    expect(response.status).toBe(404);
    expect(response.body.message).toBe("User Not Found")
})

test('GET /api/user/id/hero-stats returns profiles hero stats', async t => {
    const id = "240091069"
    const response = await request(app).get(`/api/user/${id}/hero-stats`);
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body[0].account_id).toBe(Number(id));
});


// ----- Mest spillede helte -----

//Test for sorteringsmetode virker
test('Sortering af spilletid lokalt', () => {
    const mockHeroes = [
        {
            "name": "Infernus",
            "time_played": 7002
        },
        {
            "name": "Billy",
            "time_played": 2884
        },
        {
            "name": "Rem",
            "time_played": 37642
        }
    ];

    const sorted = sortPlayedHeroes(mockHeroes);
    expect(sorted[0].name).toBe('Rem');
    expect(sorted[1].name).toBe('Infernus');
    expect(sorted[2].name).toBe('Billy');
});

//Sorter efter mest spillede helte
test('Heroliste sorteret efter mest spillede helte', async () => {
    const userId = "240091069"
    const response = await request(app).get(`/api/user/${userId}/herolist`);
    expect(response.status).toBe(200);

    const herolist = response.body;

    expect(Array.isArray(herolist)).toBe(true);

    for(let i = 0; i < herolist.length - 1; i++){
        const current = herolist[i].time_played;
        const next = herolist[i + 1].time_played;

        expect(current).toBeGreaterThanOrEqual(next);
    }
});

//Liste af helte har navne
test('Hentede heroliste har navn', async () => {
    const userId = "240091069"
    const response = await request(app).get(`/api/user/${userId}/herolist`);
    expect(response.status).toBe(200);

    const herolist = response.body;

    expect(Array.isArray(herolist)).toBe(true);
    for(let i = 0; i < herolist.length - 1; i++){
        expect(herolist[i]).toHaveProperty('hero_details.name');
        expect(typeof herolist[i].hero_details.name).toBe('string');
    }
});

// ----- Sorteringsmetoder til spillede helte -----

const userId = "240091069";

const sortTests = [
    {
        name: 'wins',
        sortBy: 'wins',
        property: 'wins'
    },
    {
        name: 'matches',
        sortBy: 'matches_played',
        property: 'matches_played'
    },
    {
        name: 'kills',
        sortBy: 'kills',
        property: 'kills'
    },
    {
        name: 'deaths',
        sortBy: 'deaths',
        property: 'deaths'
    }
];

test.each(sortTests)(
    'Heroliste sorteret efter $name',
    async ({ sortBy, property }) => {

        const response = await request(app)
            .get(`/api/user/${userId}/herolist?sort=${sortBy}`);

        expect(response.status).toBe(200);

        const herolist = response.body;

        expect(Array.isArray(herolist)).toBe(true);

        for (let i = 0; i < herolist.length - 1; i++) {
            const current = Number(herolist[i][property] || 0);
            const next = Number(herolist[i + 1][property] || 0);

            expect(current).toBeGreaterThanOrEqual(next);
        }
    }
);


/// ----- Kamphistorik/stats for specifik helt man har spillet -----
//Hente enkelt helts stats
test('GET stats for specific user', async () => {
    const userId = "240091069";
    const heroId = "31"
    const response = await request(app).get(`/api/user/${userId}/herolist/${heroId}`);
    expect(response.status).toBe(200);

    expect(response.body).toHaveProperty('matches_played');
    expect(response.body).toHaveProperty('wins');
    expect(response.body).toHaveProperty('kills');
    expect(response.body).toHaveProperty('deaths');
    expect(response.body).toHaveProperty('assists');
    expect(response.body).toHaveProperty('accuracy');
});

//En helt spilleren ikke har spillet findes ikke på spillerens liste
test('GET stats for a hero the user has not played returns 404', async () => {
    const response = await request(app).get('/api/user/240091069/herolist/999999');
    expect(response.status).toBe(404);
    expect(response.body.message).toBe("No played hero matches this id");
});

//Hente kamphistorik for enkelt helt
test('GET matchhistory for specific hero', async () => {
    const userId = "240091069";
    const heroId = "31";
    const response = await request(app).get(`/api/user/${userId}/herolist/${heroId}/matches`);
    expect(response.status).toBe(200);
    const matchlist = response.body

    expect(Array.isArray(matchlist)).toBe(true);
    for(let i = 0; i < matchlist.length; i++){
        expect(response.body[i]).toHaveProperty('match_id');
    }
});


/// ----- -----

//matches test
test('GET /api/user/id/matches returns matches associated with id', async t => {
    const id = "240091069"
    const response = await request(app).get(`/api/user/${id}/matches`);
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body[0].account_id).toBe(Number(id));
    expect(response.body[0]).toHaveProperty('start_time');
});

test('GET /api/user/id/matches returns 404 for no matches found', async t => {
    const id = "76561199095680219"
    const response = await request(app).get(`/api/user/${id}/matches`);
    expect(response.status).toBe(404);
    expect(response.body.message).toBe("No matches were found");
});

//En ny søgning bruger genbrugt data
test('New search on the player uses saved data', async () => {
    const id = "76561198149336497"
    const first = await getUserById(id);
    const second = await getUserById(id);
    expect(second).toBe(first);
});

//Forskellige spillere gemmes hver for sig
test('Different players are saved differently', async () => {
    const id1 = "76561198200356797"
    const id2 = "240091069"
    const user1 = await getUserById(id1);
    const user2 = await getUserById(id2);
    expect(user1.account_id).toBe(id1);
    expect(user2.account_id).toBe(id2);
})

//Gemt data returneres korrekt gennem API'et
test('GET /api/user/id returns same data with search', async () => {
    const id = "76561198200356797"
    const first = await request(app).get(`/api/user/${id}`);
    const second = await request(app).get(`/api/user/${id}`);
    expect(second.status).toBe(200);
    expect(second.body).toEqual(first.body);
})

//Søgning på samme navn genbruger gemt data
test('New search on the same name uses saved data', async () => {
    const name = "Matelund"
    const first = await getUserByName(name);
    const second = await getUserByName(name);
    expect(second).toBe(first);
});

//Hero stats for samme spiller genbruges
test('Hero stats for the same player uses saved data', async () => {
    const id = "240091069"
    const first = await getHeroStatsByUserId(id);
    const second = await getHeroStatsByUserId(id);
    expect(second).toBe(first);
});

//Match history for samme spiller genbruges
test('Match history for the same player uses saved data', async () => {
    const id = "240091069"
    const first = await getMatchHistoryByUserId(id);
    const second = await getMatchHistoryByUserId(id);
    expect(second).toBe(first);
});

//To søgninger på samme tid deler samme data
test('Two searches at the same time share the same data', async () => {
    const id = "76561198200356797"
    const [first, second] = await Promise.all([
        getHeroStatsByUserId(id),
        getHeroStatsByUserId(id)
    ]);
    expect(first).toBeTruthy();
    expect(second).toBe(first);
});

// ----- Opdatering af gemte spillerdata -----

//Data der lige er gemt er ikke udløbet
test('Newly saved data is not expired', () => {
    const now = Date.now();
    expect(isCacheExpired(now, now)).toBe(false);
});

//Data der er under 5 minutter gammel er ikke udløbet
test('Data saved 4 minutes ago is not expired', () => {
    const now = Date.now();
    const savedAt = now - 299000;
    expect(isCacheExpired(savedAt, now)).toBe(false);
});

//Data der er præcis 5 minutter gammel er udløbet
test('Data saved 5 minutes ago is expired', () => {
    const now = Date.now();
    const savedAt = now - 300000;
    expect(isCacheExpired(savedAt, now)).toBe(true);
});

//Data der er over 5 minutter sekunder gammel er udløbet
test('Data saved 6 minutes ago is expired', () => {
    const now = Date.now();
    const savedAt = now - 360000;
    expect(isCacheExpired(savedAt, now)).toBe(true);
});

// ----- Timeout på kald til API'et -----

//Søgning på en spiller afbrydes efter 5000 ms hvis API'et ikke svarer
test('GET /api/user/id times out after 5000 ms', async () => {
    const id = "76561199095680219" //Spiller der ikke er søgt på før, så svaret ikke kommer fra cachen
    const start = Date.now();
    await request(app).get(`/api/user/${id}`);
    expect(Date.now() - start).toBeLessThan(5500); //5000 ms timeout + lidt tid til resten af kaldet
}, 10000);

// ----- Validering af input -----

test('GET /api/user/id returns 400 for invalid id', async () => {
    const response = await request(app).get('/api/user/abc');
    expect(response.status).toBe(400);
    expect(response.body.message).toBe("User ID must be a number with 1-17 digits");
});

test('GET /api/user/id/herolist/heroId returns 400 for invalid hero id', async () => {
    const response = await request(app).get('/api/user/240091069/herolist/abc');
    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Hero ID must be a number with 1-10 digits");
});

test('GET /api/user/search/name returns 400 for empty name', async () => {
    const response = await request(app).get('/api/user/search/%20');
    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Player name must be 1-64 characters");
});

test('GET /api/user/id/herolist returns 400 for invalid sort', async () => {
    const response = await request(app).get('/api/user/240091069/herolist?sort=banana');
    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Invalid sort option");
});



//API'et svarer 400 på et ID der ikke kan findes. Det skal stadig give "User Not Found"
test('GET /api/user/id returns 404 for none existing id', async () => {
    const response = await request(app).get('/api/user/99999999999999999');
    expect(response.status).toBe(404);
    expect(response.body.message).toBe("User Not Found");
});

//API'et svarer 400 på et ID der ikke kan findes. Brugeren må ikke se API'ets egen fejlbesked
test('GET /api/user/id/hero-stats returns 404 for none existing id', async () => {
    const response = await request(app).get('/api/user/99999999999999999/hero-stats');
    expect(response.status).toBe(404);
    expect(response.body.message).toBe("No stats were found");
});

//Kampe mod bots må ikke tælles med, ellers passer antallet ikke med spillerens stats
test('Match history only has unranked and ranked matches', async () => {
    const matches = await getMatchHistoryByUserId("240091069");
    matches.forEach(match => {
        expect([1, 4]).toContain(match.match_mode);
    });
});
