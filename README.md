# Afterhours

Afterhours er en hjemmeside til spillet Deadlock. Her kan man søge på en spiller via Steam-navn eller Steam-ID og se statistik, kamphistorik og mest spillede heroes. Siden har også oversigter over items, builds, patch notes og guides til kortet og objectives.

Projektet er lavet med Extreme Programming (XP) på 3. semester af datamatikeruddannelsen.

Spillerdata hentes fra det gratis [Deadlock API](https://api.deadlock-api.com). Guides og admin-login gemmes i MongoDB.

## Krav

- [Node.js](https://nodejs.org) version 20 eller nyere
- [MongoDB Community Server](https://www.mongodb.com/try/download/community), der kører lokalt på port 27017
- (Valgfrit) [Postman](https://www.postman.com) til manuel test af API'et
- (Valgfrit) [mongosh](https://www.mongodb.com/try/download/shell) til at oprette en admin

## Installation

1. Hent projektet:

   ```sh
   git clone https://github.com/Tobiasrolesen/deadlock.git
   cd deadlock
   ```

2. Installer pakkerne:

   ```sh
   npm install
   ```

3. Sørg for, at MongoDB kører. Programmet forbinder til `mongodb://127.0.0.1:27017/deadlock`.
   Brug miljøvariablen `MONGODB_URI`, hvis I bruger en anden database.

4. Læg guides ind i databasen. Det skal kun gøres én gang:

   ```sh
   node data/guideData.js import
   ```

   Kommandoen opretter de guides fra `data/guides.json`, der mangler, og overskriver ikke ændringer, som en admin har lavet.

## Start hjemmesiden

```sh
npm start
```

Åbn derefter <http://localhost:3000> i browseren.

Serveren starter ikke, hvis den ikke kan få forbindelse til MongoDB inden for 5 sekunder.

## Opret en admin

Der er ingen side til at oprette admins. Det er et bevidst valg, så det ikke er muligt udefra. En admin oprettes direkte i databasen:

1. Lav en hash af adgangskoden (skift `MIN-ADGANGSKODE` ud med din egen):

   ```sh
   node -e "import('bcrypt').then(b => b.default.hash('MIN-ADGANGSKODE', 10)).then(console.log)"
   ```

2. Indsæt admin i databasen med mongosh (sæt hashen fra trin 1 ind):

   ```sh
   mongosh deadlock --eval 'db.admins.insertOne({ username: "admin", passwordHash: "<HASH-FRA-TRIN-1>" })'
   ```

3. Log ind på <http://localhost:3000/admin>.

Adgangskoden gemmes kun som en bcrypt-hash. Login spærres midlertidigt efter for mange forkerte forsøg.

## Test

Automatiske tests (Vitest og supertest):

```sh
npm test
```

MongoDB skal køre, mens testene kører. Testene bruger deres egen database (`deadlock-test`), så de ikke ændrer de rigtige data.

Manuelle tests: Importér `src/postman/Deadlock.postman_collection.json` i Postman, og kør hele collectionen eller enkelte requests, mens serveren kører.

## Mappestruktur

```
server.js          Starter serveren på port 3000
data/              Guides (guides.json) og script til import i MongoDB
src/
  app.js           Opsætning af Express, database og routes
  routes/          Endpoints – sender videre til controllers
  controllers/     Håndterer HTTP-forespørgsler
  services/        Forretningslogik og cache (5 minutter)
  repository/      Henter data fra Deadlock API og MongoDB
  models/          Databasemodeller (admin, guide, blokeret spiller)
  validators/      Validering af input
  middlewares/     Fejlhåndtering, admin-adgang, login-begrænsning, blokerede spillere
  public/          HTML, CSS, JavaScript og billeder
  postman/         Postman-collection til manuelle tests
  test/            Automatiske tests
```

## API-endpoints (udvalg)

| Metode | Endpoint | Beskrivelse |
|---|---|---|
| GET | `/api/user/search/:name` | Søg på Steam-navn |
| GET | `/api/user/:id` | Spillerprofil |
| GET | `/api/user/:id/matches` | Kamphistorik |
| GET | `/api/user/:id/herolist` | Spillede heroes (kan sorteres) |
| GET | `/api/deadlock/patchnotes` | Patch notes |
| GET | `/api/deadlock/items` | Items |
| GET | `/api/deadlock/builds/:heroId` | Anbefalede builds til en hero |
| GET | `/api/guides/:slug` | Guide fra databasen (`map` eller `objectives`) |
| PUT | `/api/guides/:slug` | Ret en guide (kun admin) |
| POST | `/api/admin/login` | Admin-login |
| POST | `/api/admin/blocked` | Bloker en spiller (kun admin) |

## Gruppen

Henriette Beathe Lundin Larsen, Oliver Krogh Ellegaard, Sofie Eleonora Jørgensen, Mathias Danergaard Lund og Tobias Radoor Ørum Olesen.
