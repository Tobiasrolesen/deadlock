import { expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

test('slot filter works with search, including selections made while items load', async () => {
    const source = readFileSync(new URL('../public/public.js', import.meta.url), 'utf8');
    const html = readFileSync(new URL('../public/items.html', import.meta.url), 'utf8');
    expect(html).toContain('for="item-slot"');
    expect(html).toContain('class="items-builds-link" href="/items/builds"');
    expect(html).toContain('type="search" id="item-search"');
    expect(html).toContain('aria-controls="itemList"');
    for (const slot of ['weapon', 'spirit', 'vitality']) {
        expect(html).toContain(`value="${slot}"`);
    }

    function element() {
        return {
            dataset: {}, children: [], listeners: {}, value: '', textContent: '', hidden: false,
            addEventListener(type, handler) { this.listeners[type] = handler; },
            setAttribute() {},
            append(...children) { this.children.push(...children); },
            replaceChildren(...children) { this.children = children; },
            querySelectorAll() { return this.children; },
        };
    }

    const list = element();
    const status = element();
    const search = element();
    const slot = element();
    const dialog = element();
    dialog.showModal = () => {};
    const dialogContent = element();
    const elements = {
        '#itemList': list, '#itemsStatus': status, '#item-search': search,
        '#item-dialog': dialog, '#item-dialog-content': dialogContent,
    };
    const document = {
        querySelector(selector) { return elements[selector] || null; },
        getElementById(id) { return id === 'item-slot' ? slot : null; },
        createElement: element,
    };
    let resolveFetch;
    const fetch = () => new Promise(resolve => { resolveFetch = resolve; });
    const context = {
        document, fetch,
        URL,
        DOMParser: class {
            parseFromString(text) {
                return { querySelectorAll: () => [], body: { textContent: text } };
            }
        },
    };
    runInNewContext(source, context);

    slot.value = 'spirit';
    slot.listeners.change();
    resolveFetch({
        ok: true,
        json: async () => [
            { name: 'Spirit Strike', slot: 'spirit', heroes: [1], shopable: true, image: 'https://example.com/item.png' },
            { name: 'Spirit Shield', slot: 'vitality' },
            { name: 'Weapon Strike', slot: 'weapon' },
        ],
    });
    await new Promise(resolve => setImmediate(resolve));
    expect(list.children.map(card => card.hidden)).toEqual([false, true, true]);
    expect(status.textContent).toBe('1 items');
    list.children[0].children[0].listeners.click();
    const labels = dialogContent.children[2].children
        .filter((_, index) => index % 2 === 0)
        .map(term => term.textContent);
    expect(labels).toEqual(['Item ID', 'Cost', 'Tier', 'Slot', 'Type']);

    search.value = ' STRIKE ';
    search.listeners.input();
    expect(list.children.map(card => card.hidden)).toEqual([false, true, true]);

    slot.value = 'weapon';
    slot.listeners.change();
    expect(list.children.map(card => card.hidden)).toEqual([true, true, false]);
    expect(status.textContent).toBe('1 items');

    slot.value = 'vitality';
    slot.listeners.change();
    expect(list.children.map(card => card.hidden)).toEqual([true, true, true]);
    expect(status.textContent).toBe('0 items');

    slot.value = '';
    slot.listeners.change();
    expect(list.children.map(card => card.hidden)).toEqual([false, true, false]);
    expect(status.textContent).toBe('2 items');

    search.value = '';
    search.listeners.input();
    expect(list.children.map(card => card.hidden)).toEqual([false, false, false]);
    expect(status.textContent).toBe('3 items');

    search.value = 'strike    spirit';
    search.listeners.input();
    expect(list.children.map(card => card.hidden)).toEqual([false, true, true]);
    expect(status.textContent).toBe('1 items');

    search.value = 'nonexistent';
    search.listeners.input();
    expect(list.children.map(card => card.hidden)).toEqual([true, true, true]);
    expect(status.textContent).toBe('0 items');
});
