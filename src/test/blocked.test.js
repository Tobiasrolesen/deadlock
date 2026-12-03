import { test, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import app from '../app.js';
import Admin from '../models/admin.js';
import BlockedPlayer from '../models/blockedPlayer.js';

//Kræver at MongoDB kører lokalt.
//Bruger sin egen admin og spiller, så testen ikke går i vejen for de andre testfiler (de kører samtidig)
const username = "blockadmin";
const password = "blockpassword123";
const playerName = "Zorro";
const accountId = "232896335";
const steam64Id = "76561198193162063"; //Samme spiller som accountId, bare i Steam64-format
let token = "";

beforeAll(async () => {
    await Admin.deleteOne({ username: username });
    await Admin.create({ username: username, passwordHash: await bcrypt.hash(password, 10) });
    await BlockedPlayer.deleteOne({ account_id: accountId });

    const login = await request(app).post('/api/admin/login').send({ username, password });
    token = login.body.token;
});

afterAll(async () => {
    await Admin.deleteOne({ username: username });
    await BlockedPlayer.deleteOne({ account_id: accountId });
});

// ----- Kun admin har adgang -----

test('GET /api/admin/blocked afviser uden token', async () => {
    const response = await request(app).get('/api/admin/blocked');
    expect(response.status).toBe(401);
});

test('POST /api/admin/blocked afviser uden token', async () => {
    const response = await request(app).post('/api/admin/blocked').send({ account_id: accountId });
    expect(response.status).toBe(401);
});

test('POST /api/admin/blocked afviser ID der ikke er tal', async () => {
    const response = await request(app).post('/api/admin/blocked')
        .set('Authorization', `Bearer ${token}`)
        .send({ account_id: "ikke-et-tal" });
    expect(response.status).toBe(400);
});

// ----- Blokering og fjernelse af blokering -----
//Testene herunder bygger videre på hinanden og kører i rækkefølge

test('Admin kan blokere en spiller med Steam64-ID', async () => {
    const response = await request(app).post('/api/admin/blocked')
        .set('Authorization', `Bearer ${token}`)
        .send({ account_id: steam64Id, personaname: playerName });
    expect(response.status).toBe(201);

    //Gemmes med det korte account-ID
    const list = await request(app).get('/api/admin/blocked').set('Authorization', `Bearer ${token}`);
    expect(list.status).toBe(200);
    expect(list.body.some(player => player.account_id === accountId)).toBe(true);
});

const bannedMessage = "This player is banned. Contact an administrator if you believe this is a mistake.";

test('Blokeret spiller vises ikke med hverken account-ID eller Steam64-ID', async () => {
    const byAccountId = await request(app).get(`/api/user/${accountId}`);
    const bySteam64Id = await request(app).get(`/api/user/${steam64Id}`);
    const matches = await request(app).get(`/api/user/${accountId}/matches`);

    expect(byAccountId.status).toBe(403);
    expect(bySteam64Id.status).toBe(403);
    expect(matches.status).toBe(403);
    expect(byAccountId.body.message).toBe(bannedMessage);
});

test('Blokeret spiller viser ban-besked når man søger på navn', async () => {
    const response = await request(app).get(`/api/user/search/${playerName}`);
    expect(response.status).toBe(403);
    expect(response.body.message).toBe(bannedMessage);
});

test('Admin kan fjerne blokeringen igen', async () => {
    const response = await request(app).delete(`/api/admin/blocked/${accountId}`)
        .set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(200);

    const search = await request(app).get(`/api/user/search/${playerName}`);
    expect(search.status).toBe(200);
    expect(String(search.body.account_id)).toBe(accountId);
});

test('DELETE /api/admin/blocked/:id giver 404 hvis spilleren ikke er blokeret', async () => {
    const response = await request(app).delete(`/api/admin/blocked/${accountId}`)
        .set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(404);
});

test('DELETE /api/admin/blocked/:id afviser ID der ikke er tal', async () => {
    const response = await request(app).delete('/api/admin/blocked/abc')
        .set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(400);
    expect(response.body.message).toBe("User ID must be a number with 1-17 digits");
});
