import { beforeEach, expect, test, vi } from 'vitest';
import request from 'supertest';
import axios from 'axios';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import app from '../app.js';
import { getBuilds } from '../repository/buildsRepository.js';

vi.mock('axios', () => ({ default: { get: vi.fn() } }));

beforeEach(() => vi.resetAllMocks());

test('builds page is reachable from items', async () => {
    const items = await request(app).get('/items');
    const builds = await request(app).get('/items/builds');
    expect(items.text).toContain('href="/items/builds"');
    expect(builds.status).toBe(200);
    expect(builds.text).toContain('id="hero-search"');
    expect(builds.text).toContain('id="hero-options"');
    expect(builds.text).toContain('id="build-details"');
});

test('heroes endpoint returns sorted names and ids', async () => {
    axios.get.mockResolvedValue({ data: [
        { id: 2, name: 'Seven', extra: 'ignored' },
        { id: 1, name: 'Infernus' },
    ] });
    const response = await request(app).get('/api/deadlock/builds/heroes');
    expect(response.status).toBe(200);
    expect(response.body).toEqual([{ id: 1, name: 'Infernus' }, { id: 2, name: 'Seven' }]);
    expect(axios.get).toHaveBeenCalledWith(
        'https://api.deadlock-api.com/v1/assets/heroes', { timeout: 5000 }
    );
});

test('builds use the active season, ranked matches and latest season-updated versions', async () => {
    const now = vi.spyOn(Date, 'now').mockReturnValue(2000 * 1000);
    const season = { name: 'Season 2', intervals: [
        { start_timestamp: 1000, end_timestamp: 1500 },
        { start_timestamp: 1500, end_timestamp: 3000 },
    ] };
    const build = { hero_build: { hero_id: 13, hero_build_id: 10, last_updated_timestamp: 1600, name: 'Example' } };
    axios.get.mockResolvedValueOnce({ data: [
        { name: 'Old', intervals: [{ start_timestamp: 100, end_timestamp: 1000 }] }, season,
    ] }).mockResolvedValueOnce({ data: [
        { hero_build_id: 9, matches: 20, wins: 9, players: 5 },
        { hero_build_id: 10, matches: 100, wins: 60, players: 30 },
    ] }).mockResolvedValueOnce({ data: [build] }).mockResolvedValueOnce({ data: [] });
    const response = await request(app).get('/api/deadlock/builds/13');
    now.mockRestore();
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
        season: { name: 'Season 2', start_timestamp: 1000 },
        builds: [{ ...build, ranked_stats: { matches: 100, wins: 60, players: 30 } }],
    });
    expect(axios.get).toHaveBeenCalledWith('https://api.deadlock-api.com/v1/analytics/hero-build-stats/13', {
        timeout: 30000,
        params: { match_mode: 'ranked', min_unix_timestamp: 1000, max_unix_timestamp: 2999, min_matches: 20 },
    });
    expect(axios.get).toHaveBeenCalledWith('https://api.deadlock-api.com/v1/builds', {
        timeout: 5000,
        params: {
            hero_id: 13, build_id: 10, only_latest: true,
            min_unix_timestamp: 1000, limit: 1,
        },
    });
});

test('build detail requests are concurrent in batches and remain ordered by matches', async () => {
    const now = vi.spyOn(Date, 'now').mockReturnValue(2000 * 1000);
    const stats = [
        { hero_build_id: 1, matches: 20, wins: 10, players: 5 },
        { hero_build_id: 2, matches: 100, wins: 60, players: 30 },
        { hero_build_id: 3, matches: 80, wins: 40, players: 20 },
        { hero_build_id: 4, matches: 60, wins: 30, players: 15 },
        { hero_build_id: 5, matches: 40, wins: 20, players: 10 },
    ];
    const detailResolvers = {};
    axios.get.mockImplementation((url, options) => {
        if (url.endsWith('/ranked-seasons')) return Promise.resolve({ data: [{
            name: 'Season 2', intervals: [{ start_timestamp: 1000, end_timestamp: 3000 }],
        }] });
        if (url.includes('/analytics/hero-build-stats/')) return Promise.resolve({ data: stats });
        return new Promise(resolve => { detailResolvers[options.params.build_id] = resolve; });
    });

    const buildsPromise = getBuilds(13);
    await vi.waitFor(() => expect(Object.keys(detailResolvers)).toHaveLength(3));
    expect(Object.keys(detailResolvers).map(Number)).toEqual([2, 3, 4]);
    for (const id of [4, 3, 2]) {
        detailResolvers[id]({ data: [{ hero_build: {
            hero_id: 13, hero_build_id: id, last_updated_timestamp: 1600,
        } }] });
    }

    await vi.waitFor(() => expect(Object.keys(detailResolvers)).toHaveLength(5));
    expect(Object.keys(detailResolvers).map(Number)).toEqual([1, 2, 3, 4, 5]);
    for (const id of [5, 1]) {
        detailResolvers[id]({ data: [{ hero_build: {
            hero_id: 13, hero_build_id: id, last_updated_timestamp: 1600,
        } }] });
    }

    const result = await buildsPromise;
    now.mockRestore();
    expect(result.builds.map(build => build.ranked_stats.matches)).toEqual([100, 80, 60, 40, 20]);
});

test('no active season fails explicitly without requesting build statistics', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    axios.get.mockResolvedValue({ data: [{ name: 'Old', intervals: [{ start_timestamp: 1, end_timestamp: 2 }] }] });
    const response = await request(app).get('/api/deadlock/builds/13');
    expect(response.status).toBe(503);
    expect(axios.get).toHaveBeenCalledTimes(1);
    log.mockRestore();
});

test('invalid ids and upstream failures return explicit errors', async () => {
    expect((await request(app).get('/api/deadlock/builds/nope')).status).toBe(400);
    expect((await request(app).get('/api/deadlock/builds/4294967296')).status).toBe(400);
    expect(axios.get).not.toHaveBeenCalled();
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    axios.get.mockRejectedValue(new Error('unavailable'));
    const response = await request(app).get('/api/deadlock/builds/1');
    expect(response.status).toBe(503);
    expect(response.body.message).toBe('Builds are temporarily unavailable');
    log.mockRestore();
});

test('hero search, build items, empty results, errors and stale responses', async () => {
    const source = readFileSync(new URL('../public/builds.js', import.meta.url), 'utf8');
    function element() {
        return {
            children: [], listeners: {}, attributes: {}, value: '', textContent: '', hidden: false,
            addEventListener(type, handler) { this.listeners[type] = handler; },
            setAttribute(name, value) { this.attributes[name] = value; },
            removeAttribute(name) { delete this.attributes[name]; },
            append(...children) { this.children.push(...children); },
            replaceChildren(...children) { this.children = children; this.value = children[0]?.value || ''; },
            scrollIntoView() { this.scrolled = true; },
        };
    }
    const elements = Object.fromEntries(
        ['hero-search', 'hero-options', 'builds-status', 'builds-list', 'build-details', 'builds-retry']
            .map(id => [id, element()])
    );
    const document = { getElementById: id => elements[id], createElement: element };
    let resolveBuild;
    let fail = false;
    const fetch = vi.fn(async url => {
        if (url.endsWith('/heroes')) return { ok: true, json: async () => [
            { id: 1, name: 'Infernus' }, { id: 2, name: 'Seven' },
            { id: 3, name: 'Abrams' }, { id: 4, name: 'Sable' },
        ] };
        if (url.endsWith('/items')) return { ok: true, json: async () => [
            { id: 10, name: 'Ammo', cost: 500, slot: 'weapon', image: 'https://example.com/item.png' },
        ] };
        if (url.endsWith('/1')) return new Promise(resolve => { resolveBuild = resolve; });
        if (fail) return { ok: false, status: 503 };
        return { ok: true, json: async () => ({ season: { name: 'Season 2', start_timestamp: 1000 }, builds: [] }) };
    });
    const log = { error: vi.fn() };
    runInNewContext(source, { document, fetch, URL, console: log });
    const flush = () => new Promise(resolve => setImmediate(resolve));
    await flush();
    const search = elements['hero-search'];
    const options = elements['hero-options'];
    const status = elements['builds-status'];
    const list = elements['builds-list'];
    search.value = 'ab';
    search.listeners.input();
    expect(options.children.map(child => child.textContent)).toEqual(['Abrams', 'Sable']);
    expect(options.hidden).toBe(false);
    search.value = 'inFER';
    search.listeners.input();
    expect(options.children.map(child => child.textContent)).toEqual(['Infernus']);
    const loading = search.listeners.keydown({ key: 'Enter', preventDefault() {} });
    resolveBuild({ ok: true, json: async () => ({ season: { name: 'Season 2', start_timestamp: 1000 }, builds: [{
        ranked_stats: { matches: 100, wins: 55, players: 12 },
        hero_build: { name: 'Starter', description: 'Guide', version: 3, hero_build_id: 20,
            last_updated_timestamp: 1700000000, details: { mod_categories: [
            { name: 'Early', mods: [{ ability_id: 10 }, { ability_id: 99 }] },
        ] } },
    }, {
        ranked_stats: { matches: 40, wins: 20, players: 4 },
        hero_build: { name: 'Second', details: { mod_categories: [] } },
    }] }) });
    await loading;
    const table = list.children[0].children[0];
    const rows = table.children[1].children;
    expect(rows).toHaveLength(2);
    expect(rows[0].children[2].textContent).toBe('100');
    expect(rows[0].children[3].textContent).toBe('12');
    expect(rows[0].children[4].textContent).toBe('55.0%');
    expect(rows[0].children[5].textContent).toBe('Nov 14, 2023');
    expect(rows[0].children[1].children[0].attributes['aria-pressed']).toBe('true');
    const details = elements['build-details'];
    const card = details.children[0];
    expect(card.children[0].textContent).toBe('Starter');
    const itemCards = card.children[3].children[1].children;
    expect(itemCards[0].children.map(child => child.textContent)).toEqual(['', 'Ammo', '500 souls']);
    expect(itemCards[0].className).toContain('build-item--weapon');
    expect(itemCards[1].children[0].textContent).toBe('Unknown item (99)');
    expect(status.textContent).toContain('Season 2');
    expect(status.textContent).toContain('ranked by matches');
    rows[1].children[1].children[0].listeners.click();
    expect(details.children[0].children[0].textContent).toBe('Second');
    expect(details.scrolled).toBe(true);
    expect(rows[1].children[1].children[0].attributes['aria-pressed']).toBe('true');
    expect(rows[0].children[1].children[0].attributes['aria-pressed']).toBe('false');

    search.value = 'Infernus';
    search.listeners.input();
    const stale = search.listeners.keydown({ key: 'Enter', preventDefault() {} });
    search.value = 'Seven';
    search.listeners.input();
    await search.listeners.keydown({ key: 'Enter', preventDefault() {} });
    resolveBuild({ ok: true, json: async () => ({ season: { name: 'Old', start_timestamp: 1 }, builds: [] }) });
    await stale;
    expect(list.children).toHaveLength(0);
    expect(details.children).toHaveLength(0);
    expect(status.textContent).toContain('No season-updated builds found');

    fail = true;
    await search.listeners.keydown({ key: 'Enter', preventDefault() {} });
    expect(status.textContent).toBe('Could not load builds. Please try again.');
    expect(elements['builds-retry'].hidden).toBe(false);
    search.value = 'missing';
    search.listeners.input();
    expect(status.textContent).toBe('No heroes match your search.');
});

test('catalog loading failure can be retried', async () => {
    const source = readFileSync(new URL('../public/builds.js', import.meta.url), 'utf8');
    function element() {
        return {
            children: [], listeners: {}, attributes: {}, value: '', textContent: '', hidden: false,
            addEventListener(type, handler) { this.listeners[type] = handler; },
            setAttribute(name, value) { this.attributes[name] = value; },
            removeAttribute(name) { delete this.attributes[name]; },
            append(...children) { this.children.push(...children); },
            replaceChildren(...children) { this.children = children; },
        };
    }
    const elements = Object.fromEntries(
        ['hero-search', 'hero-options', 'builds-status', 'builds-list', 'build-details', 'builds-retry']
            .map(id => [id, element()])
    );
    let available = false;
    const fetch = async url => available
        ? { ok: true, json: async () => url.endsWith('/heroes') ? [{ id: 1, name: 'Infernus' }] : [] }
        : { ok: false, status: 503 };
    runInNewContext(source, {
        document: { getElementById: id => elements[id], createElement: element },
        fetch, URL, console: { error() {} },
    });
    await new Promise(resolve => setImmediate(resolve));
    expect(elements['builds-status'].textContent).toBe('Could not load heroes or items. Please try again.');
    expect(elements['hero-search'].disabled).toBe(true);
    available = true;
    await elements['builds-retry'].listeners.click();
    expect(elements['hero-search'].disabled).toBe(false);
    expect(elements['builds-status'].textContent).toBe('Choose a hero to see builds.');
});
