import { test, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import app from '../app.js';
import Admin from '../models/admin.js';

//Kræver at MongoDB kører lokalt. Der oprettes en test-admin som slettes igen bagefter
const username = "testadmin";
const password = "testpassword123";

beforeAll(async () => {
    await Admin.deleteOne({ username: username });
    await Admin.create({ username: username, passwordHash: await bcrypt.hash(password, 10) });
});

afterAll(async () => {
    await Admin.deleteOne({ username: username });
});

// ----- Login -----

test('POST /api/admin/login returnerer et token ved korrekt login', async () => {
    const response = await request(app).post('/api/admin/login').send({ username, password });
    expect(response.status).toBe(200);
    expect(typeof response.body.token).toBe('string');
});

test('POST /api/admin/login afviser forkert password', async () => {
    const response = await request(app).post('/api/admin/login').send({ username, password: "wrongpassword" });
    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Wrong username or password");
});

//Samme besked som ved forkert password, så man ikke kan gætte brugernavne
test('POST /api/admin/login afviser ukendt brugernavn med samme besked', async () => {
    const response = await request(app).post('/api/admin/login').send({ username: "findesikke", password });
    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Wrong username or password");
});

test('POST /api/admin/login afviser tom body', async () => {
    const response = await request(app).post('/api/admin/login');
    expect(response.status).toBe(400);
});

//NoSQL-injection: et objekt i stedet for en string skal afvises af Joi
test('POST /api/admin/login afviser objekt som brugernavn', async () => {
    const response = await request(app).post('/api/admin/login').send({ username: { "$gt": "" }, password });
    expect(response.status).toBe(400);
});

// ----- Beskyttede routes -----

test('GET /api/admin/me afviser uden token', async () => {
    const response = await request(app).get('/api/admin/me');
    expect(response.status).toBe(401);
});

test('GET /api/admin/me afviser et falsk token', async () => {
    const response = await request(app).get('/api/admin/me').set('Authorization', 'Bearer falsktoken');
    expect(response.status).toBe(401);
});

test('GET /api/admin/me viser admin når man er logget ind', async () => {
    const login = await request(app).post('/api/admin/login').send({ username, password });
    const response = await request(app).get('/api/admin/me').set('Authorization', `Bearer ${login.body.token}`);
    expect(response.status).toBe(200);
    expect(response.body.username).toBe(username);
});

// ----- Logout -----

test('POST /api/admin/logout gør tokenet ugyldigt', async () => {
    const login = await request(app).post('/api/admin/login').send({ username, password });
    const token = login.body.token;

    const logout = await request(app).post('/api/admin/logout').set('Authorization', `Bearer ${token}`);
    expect(logout.status).toBe(200);

    const response = await request(app).get('/api/admin/me').set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(401);
});

// ----- Begrænsning af login-forsøg -----

test('Korrekt login nulstiller antallet af forkerte forsøg', async () => {
    for (let i = 0; i < 2; i++) {
        await request(app).post('/api/admin/login').send({ username, password: "wrongpassword" });
    }
    const login = await request(app).post('/api/admin/login').send({ username, password });
    expect(login.status).toBe(200);

    const response = await request(app).post('/api/admin/login').send({ username, password: "wrongpassword" });
    expect(response.status).toBe(401);
});
