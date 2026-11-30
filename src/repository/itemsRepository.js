import axios from "axios";

export function cleanName(name) {
    if (!name) return null;
    return name.replace(/_/g, " ").trim();
}

export function cleanDescription(description) {
    if (!description) return null;
    return description.replace(/_/g, " ").trim();
}

export async function getAllItems() {
    try {
        const response = await axios.get('https://api.deadlock-api.com/v1/assets/items', { timeout: 5000 });
        const items = response.data.filter(item => item.shopable === true).map(item => ({
            id: item.id,
            name: cleanName(item.name),
            slot: item.item_slot_type ?? item.type ?? null,
            type: item.type ?? null,
            heroes: item.heroes ?? null,
            tier: item.item_tier ?? null,
            cost: item.cost ?? null,
            shopable: item.shopable ?? false,
            image: item.shop_image_webp ?? item.shop_image ?? item.image ?? item.image_webp ?? null,
            description: cleanDescription(item.description?.desc),
        }));
        return items;
    } catch (error) {
        console.error('Error fetching items:', error);
        throw error;
    }
}

export async function getItemByHeroId(id) {
    try {
        let data;
        try {
            const response = await axios.get(`https://api.deadlock-api.com/v1/assets/items/by-hero-id/${id}`, { timeout: 5000 });
            data = response.data;
        } catch (error) {
            if (error.response?.status !== 404) throw error;
            const response = await axios.get('https://api.deadlock-api.com/v1/assets/items', { timeout: 5000 });
            data = response.data.filter(item => {
                const heroes = Array.isArray(item.heroes)
                    ? item.heroes
                    : item.heroes?.value;
                return Array.isArray(heroes) && heroes.includes(Number(id));
            });
        }

        const items = data.filter(item => item.shopable === true).map(item => ({
            id: item.id,
            name: cleanName(item.name),
            slot: item.item_slot_type ?? item.type ?? null,
            type: item.type ?? null,
            heroes: item.heroes ?? null,
            tier: item.item_tier ?? null,
            cost: item.cost ?? null,
            shopable: item.shopable ?? false,
            image: item.shop_image_webp ?? item.shop_image ?? item.image ?? item.image_webp ?? null,
            description: cleanDescription(item.description?.desc),
        }));
        return items;
    } catch (error) {
        console.error('Error fetching items by hero ID:', error);
        throw error;
    }
}

export async function getItemBySlotType(slot_type) {
    try {
        let data = [];
        try {
            const response = await axios.get(`https://api.deadlock-api.com/v1/assets/items/by-slot-type/${slot_type}`, { timeout: 5000 });
            data = response.data;
        } catch (error) {
            if (error.response?.status !== 404 && error.response?.status !== 400) throw error;
        }

        const items = data.filter(item => item.shopable === true).map(item => ({
            id: item.id,
            name: cleanName(item.name),
            slot: item.item_slot_type ?? item.type ?? null,
            type: item.type ?? null,
            heroes: item.heroes ?? null,
            tier: item.item_tier ?? null,
            cost: item.cost ?? null,
            shopable: item.shopable ?? false,
            image: item.shop_image_webp ?? item.shop_image ?? item.image ?? item.image_webp ?? null,
            description: cleanDescription(item.description?.desc),
        }));
        return items;
    } catch (error) {
        console.error('Error fetching items by type:', error);
        throw error;
    }
}

export async function getItemByType(type) {
    try {
        const response = await axios.get(`https://api.deadlock-api.com/v1/assets/items/by-type/upgrade`, { timeout: 5000 });
        const data = response.data;

        const items = data.filter(item => item.shopable === true).map(item => ({
            id: item.id,
            name: cleanName(item.name),
            slot: item.item_slot_type ?? item.type ?? null,
            type: item.type ?? null,
            heroes: item.heroes ?? null,
            tier: item.item_tier ?? null,
            cost: item.cost ?? null,
            shopable: item.shopable ?? false,
            image: item.shop_image_webp ?? item.shop_image ?? item.image ?? item.image_webp ?? null,
            description: cleanDescription(item.description?.desc),
        }));
        return items;
    } catch (error) {
        console.error('Error fetching items by type:', error);
        throw error;
    }
}

export async function getItemById(id) {
    try {
        const response = await axios.get(`https://api.deadlock-api.com/v1/assets/items/${id}`, { timeout: 5000 });
        const item = response.data;

        return {
            id: item.id,
            name: cleanName(item.name),
            slot: item.item_slot_type,
            type: item.type ?? null,
            heroes: item.heroes ?? null,
            tier: item.item_tier,
            cost: item.cost ?? null,
            shopable: item.shopable,
            image: item.shop_image_webp ?? item.shop_image ?? item.image ?? item.image_webp ?? null,
            description: cleanDescription(item.description?.desc),
        };
    } catch (error) {
        console.error('Error fetching item by ID:', error);
        throw error;
    }
}