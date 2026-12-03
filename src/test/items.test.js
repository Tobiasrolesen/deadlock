import { expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';

test('Get items from the deadlock-api', async () =>{
    const response = await request(app).get('/api/deadlock/items');
    expect(response.status).toBe(200);
    expect(response.body[0]).toBeDefined();
    expect(response.body.length).toBeGreaterThan(0);
});

test('Get only the necessary data', async () => {
    const response = await request(app).get('/api/deadlock/items');

    expect(response.status).toBe(200);
    expect(response.body[0]).toHaveProperty('id');
    expect(response.body[0]).toHaveProperty('name');
    expect(response.body[0]).toHaveProperty('slot');
    expect(response.body[0]).toHaveProperty('tier');
    expect(response.body[0]).toHaveProperty('cost');
    expect(response.body[0]).toHaveProperty('shopable');
    expect(response.body[0]).toHaveProperty('image');
    expect(response.body[0]).toHaveProperty('description');
});

test('Get items By slot_type', async () =>{
    const response = await request(app).get('/api/deadlock/items/slot/weapon');
    const items = response.body;
    expect(response.status).toBe(200);
    expect(Array.isArray(items)).toBe(true);
    expect(items.length).toBeGreaterThan(0);

    items.forEach((item) => {
        expect(item).toHaveProperty('slot', 'weapon');
    });
});

test('Get items by type', async () =>{
    const response = await request(app).get('/api/deadlock/items/type/upgrade');
    const items = response.body;
    expect(response.status).toBe(200);
    expect(Array.isArray(items)).toBe(true);
    expect(items.length).toBeGreaterThan(0);

    items.forEach((item) => {
        expect(item).toHaveProperty('type', 'upgrade');
    });
});

test('Get items by id', async () => {
    const response = await request(app).get('/api/deadlock/items/2521299219');
    const item = response.body;
    expect(response.status).toBe(200);
    expect(item).toBeInstanceOf(Object);
    expect(item).toHaveProperty('id', 2521299219);
});

// ----- Validering af input -----

test('GET /api/deadlock/items/id returns 400 for invalid id', async () => {
    const response = await request(app).get('/api/deadlock/items/abc');
    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Item ID must be a number with 1-10 digits");
});

test('GET /api/deadlock/items/hero/id returns 400 for invalid hero id', async () => {
    const response = await request(app).get('/api/deadlock/items/hero/abc');
    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Hero ID must be a number with 1-10 digits");
});

test('GET /api/deadlock/items/slot/slot_type returns 400 for invalid slot', async () => {
    const response = await request(app).get('/api/deadlock/items/slot/banana');
    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Slot must be weapon, spirit or vitality");
});
