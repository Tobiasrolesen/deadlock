import { afterEach, expect, test, vi } from 'vitest';
import axios from 'axios';
import express from 'express';
import request from 'supertest';
import itemsRoutes from '../routes/itemsRoutes.js';

const app = express();
app.use('/api/deadlock/items', itemsRoutes);

const purchasableItem = {
    id: 1,
    name: 'Extended_Magazine',
    item_slot_type: 'weapon',
    type: 'upgrade',
    heroes: [1],
    item_tier: 1,
    cost: 800,
    shopable: true,
    shop_image: 'item.png',
    description: { desc: 'More_ammo' },
};
const nonPurchasableItem = { ...purchasableItem, id: 2, shopable: false };
const missingShopableItem = { ...purchasableItem, id: 3, shopable: undefined };
const upstreamItems = [purchasableItem, nonPurchasableItem, missingShopableItem];

afterEach(() => vi.restoreAllMocks());

test.each([
    ['/api/deadlock/items', 'https://api.deadlock-api.com/v1/assets/items'],
    ['/api/deadlock/items/hero/1', 'https://api.deadlock-api.com/v1/assets/items/by-hero-id/1'],
    ['/api/deadlock/items/slot/weapon', 'https://api.deadlock-api.com/v1/assets/items/by-slot-type/weapon'],
    ['/api/deadlock/items/type/upgrade', 'https://api.deadlock-api.com/v1/assets/items/by-type/upgrade'],
])('returns only purchasable items from %s', async (path, upstreamUrl) => {
    const get = vi.spyOn(axios, 'get').mockResolvedValue({ data: upstreamItems });

    const response = await request(app).get(path);

    expect(response.status).toBe(200);
    expect(get).toHaveBeenCalledWith(upstreamUrl, { timeout: 5000 });
    expect(response.body).toEqual([{
        id: 1,
        name: 'Extended Magazine',
        slot: 'weapon',
        type: 'upgrade',
        heroes: [1],
        tier: 1,
        cost: 800,
        shopable: true,
        image: 'item.png',
        description: 'More ammo',
    }]);
});

test('filters purchasable items when the hero endpoint falls back to all items', async () => {
    const get = vi.spyOn(axios, 'get')
        .mockRejectedValueOnce({ response: { status: 404 } })
        .mockResolvedValueOnce({
            data: [...upstreamItems, { ...purchasableItem, id: 4, heroes: [2] }],
        });

    const response = await request(app).get('/api/deadlock/items/hero/1');

    expect(response.status).toBe(200);
    expect(response.body.map(item => item.id)).toEqual([1]);
    expect(get).toHaveBeenNthCalledWith(
        2, 'https://api.deadlock-api.com/v1/assets/items', { timeout: 5000 },
    );
});

test('allows direct lookup of a non-purchasable item', async () => {
    vi.spyOn(axios, 'get').mockResolvedValue({ data: nonPurchasableItem });

    const response = await request(app).get('/api/deadlock/items/2');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: 2, shopable: false });
});
