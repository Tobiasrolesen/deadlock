const heroSearch = document.getElementById("hero-search");
const heroSelect = document.getElementById("hero-select");
const buildsStatus = document.getElementById("builds-status");
const buildsList = document.getElementById("builds-list");
const buildDetails = document.getElementById("build-details");
const retryButton = document.getElementById("builds-retry");

let heroes = [];
let itemsById = new Map();
let ready = false;
let requestVersion = 0;

async function getJson(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Request failed (${response.status})`);
    return response.json();
}

function option(value, label) {
    const element = document.createElement("option");
    element.value = value;
    element.textContent = label;
    return element;
}

function filterHeroes() {
    const term = heroSearch.value.trim().toLowerCase();
    const matches = heroes.filter(hero => hero.name.toLowerCase().includes(term));
    heroSelect.replaceChildren(
        option("", matches.length ? "Choose a hero" : "No matching heroes"),
        ...matches.map(hero => option(String(hero.id), hero.name))
    );
    requestVersion += 1;
    buildsList.replaceChildren();
    buildDetails.replaceChildren();
    retryButton.hidden = true;
    buildsStatus.textContent = matches.length ? "Choose a hero to see builds." : "No heroes match your search.";
}

function addText(parent, tag, text, className) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    element.textContent = text;
    parent.append(element);
    return element;
}

function createBuildItem(mod) {
    const item = itemsById.get(mod.ability_id);
    const card = document.createElement("div");
    card.className = "build-item";
    if (["weapon", "vitality", "spirit"].includes(item?.slot)) {
        card.className += ` build-item--${item.slot}`;
    }
    if (item?.image) {
        try {
            const url = new URL(item.image);
            if (url.protocol === "https:" || url.protocol === "http:") {
                const image = document.createElement("img");
                image.src = url.href;
                image.alt = "";
                image.loading = "lazy";
                card.append(image);
            }
        } catch (error) {
            console.error("Invalid item image URL:", error);
        }
    }
    addText(card, "strong", item?.name || `Unknown item (${mod.ability_id})`);
    if (item?.cost != null) addText(card, "span", `${item.cost} souls`);
    if (mod.annotation) addText(card, "span", mod.annotation);
    return card;
}

function createBuild(build) {
    const data = build.hero_build;
    const card = document.createElement("article");
    card.className = "build-card";
    addText(card, "h2", data.name);
    if (data.description) addText(card, "p", data.description);
    const metadata = [
        data.version != null ? `Version ${data.version}` : null,
        data.hero_build_id != null ? `Build ID ${data.hero_build_id}` : null,
        data.last_updated_timestamp != null ? `Updated ${formatDate(data.last_updated_timestamp)}` : null,
    ].filter(Boolean);
    if (metadata.length) addText(card, "p", metadata.join(" · "), "build-meta");
    const categories = data.details.mod_categories;
    if (!categories.length) addText(card, "p", "No item sections available for this build.");
    for (const category of categories) {
        const section = document.createElement("section");
        section.className = "build-category";
        addText(section, "h3", category.name);
        if (category.optional) addText(section, "span", "Optional", "build-optional");
        if (category.description) addText(section, "p", category.description);
        const grid = document.createElement("div");
        grid.className = "build-items";
        for (const mod of category.mods || []) grid.append(createBuildItem(mod));
        if (!grid.children.length) addText(section, "p", "No items in this section.");
        section.append(grid);
        card.append(section);
    }
    return card;
}

function formatDate(timestamp) {
    if (!Number.isFinite(timestamp)) return "—";
    const date = new Date(timestamp * 1000);
    if (Number.isNaN(date.getTime())) return "—";
    return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(date);
}

function renderBuilds(builds) {
    const container = document.createElement("div");
    container.className = "builds-table-wrap";
    const table = document.createElement("table");
    table.className = "builds-table";
    const head = document.createElement("thead");
    const header = document.createElement("tr");
    for (const label of ["#", "Build", "Ranked matches", "Players", "Win rate", "Updated"]) {
        const cell = addText(header, "th", label);
        cell.scope = "col";
    }
    head.append(header);
    const body = document.createElement("tbody");
    const buttons = [];
    builds.forEach((build, index) => {
        const row = document.createElement("tr");
        addText(row, "td", String(index + 1), "build-rank");
        const name = document.createElement("td");
        const button = document.createElement("button");
        button.type = "button";
        button.className = "build-select";
        button.textContent = build.hero_build.name;
        button.setAttribute("aria-controls", "build-details");
        button.setAttribute("aria-pressed", index === 0 ? "true" : "false");
        button.addEventListener("click", () => {
            buttons.forEach(other => other.setAttribute("aria-pressed", String(other === button)));
            buildDetails.replaceChildren(createBuild(build));
            //Sender brugeren ned til det valgte build
            buildDetails.scrollIntoView({ behavior: "smooth", block: "start" });
        });
        buttons.push(button);
        name.append(button);
        row.append(name);
        addText(row, "td", build.ranked_stats.matches.toLocaleString("en"));
        addText(row, "td", build.ranked_stats.players.toLocaleString("en"));
        addText(row, "td", `${(100 * build.ranked_stats.wins / build.ranked_stats.matches).toFixed(1)}%`);
        addText(row, "td", formatDate(build.hero_build.last_updated_timestamp));
        body.append(row);
    });
    table.append(head, body);
    container.append(table);
    buildsList.replaceChildren(container);
    buildDetails.replaceChildren(createBuild(builds[0]));
}

async function loadBuilds() {
    const heroId = heroSelect.value;
    const version = ++requestVersion;
    buildsList.replaceChildren();
    buildDetails.replaceChildren();
    retryButton.hidden = true;
    if (!heroId) {
        buildsStatus.textContent = "Choose a hero to see builds.";
        return;
    }
    buildsStatus.textContent = "Loading builds…";
    try {
        const result = await getJson(`/api/deadlock/builds/${encodeURIComponent(heroId)}`);
        if (version !== requestVersion) return;
        if (!result.season || typeof result.season.name !== "string" ||
            !Number.isInteger(result.season.start_timestamp) || !Array.isArray(result.builds) ||
            result.builds.some(build =>
            !build.hero_build || typeof build.hero_build.name !== "string" ||
            !Array.isArray(build.hero_build.details?.mod_categories) ||
            !build.ranked_stats || !Number.isInteger(build.ranked_stats.matches) ||
            build.ranked_stats.matches <= 0 || !Number.isInteger(build.ranked_stats.wins) ||
            !Number.isInteger(build.ranked_stats.players)
        )) throw new Error("Invalid builds response");
        const builds = result.builds;
        if (builds.length) renderBuilds(builds);
        buildsStatus.textContent = builds.length
            ? `${result.season.name} · ${builds.length} ${builds.length === 1 ? "build" : "builds"}, ranked by matches.`
            : `${result.season.name} · No season-updated builds found among this hero's top ranked builds.`;
    } catch (error) {
        if (version !== requestVersion) return;
        console.error("Could not load builds:", error);
        buildsStatus.textContent = "Could not load builds. Please try again.";
        retryButton.hidden = false;
    }
}

async function initialize() {
    ready = false;
    requestVersion += 1;
    heroSearch.disabled = true;
    heroSelect.disabled = true;
    retryButton.hidden = true;
    buildsStatus.textContent = "Loading heroes and items…";
    try {
        const [loadedHeroes, items] = await Promise.all([
            getJson("/api/deadlock/builds/heroes"),
            getJson("/api/deadlock/items"),
        ]);
        if (!Array.isArray(loadedHeroes) || !Array.isArray(items)) throw new Error("Invalid catalog response");
        heroes = loadedHeroes;
        itemsById = new Map(items.map(item => [item.id, item]));
        ready = true;
        heroSearch.disabled = false;
        heroSelect.disabled = false;
        filterHeroes();
    } catch (error) {
        console.error("Could not load heroes or items:", error);
        buildsStatus.textContent = "Could not load heroes or items. Please try again.";
        retryButton.hidden = false;
    }
}

heroSearch.addEventListener("input", filterHeroes);
heroSelect.addEventListener("change", loadBuilds);
retryButton.addEventListener("click", () => ready ? loadBuilds() : initialize());
initialize();
