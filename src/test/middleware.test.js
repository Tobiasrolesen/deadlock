import { test, expect } from 'vitest';
import request from 'supertest';
import app from '../app.js';

//Ugyldig JSON skal give en fejlbesked som JSON og ikke en HTML-side
test('Invalid JSON returns 400 with a message', async () => {
    const response = await request(app)
        .post('/api/admin/login')
        .set('Content-Type', 'application/json')
        .send('{"username":');
    expect(response.status).toBe(400);
    expect(response.body.message).toBeDefined();
});

test('Unknown API route returns 404 with a message', async () => {
    const response = await request(app).get('/api/banana');
    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Route not found");
});

//Fejl fra Deadlock API'et skal sendes videre til errorHandler
test('Unknown item returns 404 with a message', async () => {
    const response = await request(app).get('/api/deadlock/items/1');
    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Request failed with status code 404");
});

//Efter 3 forkerte forsøg afvises login, også selvom der prøves igen
test('Login is blocked after 3 wrong attempts', async () => {
    const wrongLogin = { username: "findesikke", password: "wrongpassword" };
    for (let i = 0; i < 3; i++) {
        const response = await request(app).post('/api/admin/login').send(wrongLogin);
        expect(response.status).toBe(401);
    }
    const response = await request(app).post('/api/admin/login').send(wrongLogin);
    expect(response.status).toBe(429);
    expect(response.body.message).toBe("Too many login attempts. Try again later");
});
