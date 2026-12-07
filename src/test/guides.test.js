import { test, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { readFile, unlink } from "node:fs/promises";
import { Script } from "node:vm";
import bcrypt from "bcrypt";
import app from "../app.js";
import Admin from "../models/admin.js";
import Guide from "../models/guide.js";
import {
    getGuideTextSlotCount,
    replaceGuideTextSlots,
} from "../services/guideService.js";

const adminUsername = "guide-editor-test";
const adminPassword = "guide-editor-password";
let originalMapGuide;
let originalObjectivesGuide;
let mapTestGuide;
let uploadedImageUrl;

beforeAll(async () => {
    // Brug en lille guide-fixture, så API-tests er hurtige og uafhængige af guideindholdets størrelse.
    originalMapGuide = await Guide.findOne({ slug: "map" }).lean();
    originalObjectivesGuide = await Guide.findOne({ slug: "objectives" }).lean();
    const guideFixture = {
        title: "Test guide",
        intro: "Test introduction",
        contentHtml: '<section><p>Guide test content</p><img src="/images/map.png" alt="Test map"></section>',
    };
    mapTestGuide = guideFixture;
    await Guide.findOneAndUpdate(
        { slug: "map" },
        { $set: guideFixture },
        { upsert: true, returnDocument: "after" }
    );
    await Guide.findOneAndUpdate(
        { slug: "objectives" },
        { $set: guideFixture },
        { upsert: true, returnDocument: "after" }
    );
    await Admin.deleteOne({ username: adminUsername });
    await Admin.create({
        username: adminUsername,
        passwordHash: await bcrypt.hash(adminPassword, 10),
    });
});

afterAll(async () => {
    // Gendan databaseindhold og fjern testdata, så testene ikke efterlader sideeffekter.
    if (originalMapGuide) {
        await Guide.findOneAndUpdate(
            { slug: "map" },
            { $set: { title: originalMapGuide.title, intro: originalMapGuide.intro, contentHtml: originalMapGuide.contentHtml } }
        );
    } else {
        await Guide.deleteOne({ slug: "map" });
    }
    if (originalObjectivesGuide) {
        await Guide.findOneAndUpdate(
            { slug: "objectives" },
            { $set: { title: originalObjectivesGuide.title, intro: originalObjectivesGuide.intro, contentHtml: originalObjectivesGuide.contentHtml } }
        );
    } else {
        await Guide.deleteOne({ slug: "objectives" });
    }
    if (uploadedImageUrl) {
        await unlink(new URL(`../public${uploadedImageUrl}`, import.meta.url));
    }
    await Admin.deleteOne({ username: adminUsername });
});

test.each(["map", "objectives"])("GET /api/guides/%s returns the saved guide", async slug => {
    const response = await request(app).get(`/api/guides/${slug}`);

    expect(response.status).toBe(200);
    expect(response.body.slug).toBe(slug);
    expect(typeof response.body.title).toBe("string");
    expect(typeof response.body.intro).toBe("string");
    expect(response.body.contentHtml).toContain("<section");
});

test("GET /api/guides/unknown returns 404", async () => {
    const response = await request(app).get("/api/guides/unknown");

    expect(response.status).toBe(404);
});

test("PUT /api/guides/map requires an admin token", async () => {
    const response = await request(app)
        .put("/api/guides/map")
        .send({ title: "Changed title", intro: "Changed intro", textSlots: ["Changed text"] });

    expect(response.status).toBe(401);
});

test("PUT /api/guides/map saves text for an authenticated admin", async () => {
    const login = await request(app)
        .post("/api/admin/login")
        .send({ username: adminUsername, password: adminPassword });
    const textSlots = mapTestGuide.contentHtml
        .split(/(<[^>]*>)/g)
        .filter(part => !part.startsWith("<") && part.trim());
    const slotIndex = textSlots.findIndex(slot => slot.includes("Guide test content"));
    expect(slotIndex).toBe(0);
    const updatedTextSlots = textSlots.map(() => null);
    updatedTextSlots[slotIndex] = textSlots[slotIndex].replace(
        "Guide test content",
        "Updated guide content"
    );
    const updatedHtml = replaceGuideTextSlots(mapTestGuide.contentHtml, updatedTextSlots);

    expect(login.status).toBe(200);
    const invalidSlotsResponse = await request(app)
        .put("/api/guides/map")
        .set("Authorization", `Bearer ${login.body.token}`)
        .send({ title: "Test map guide", intro: "Test intro", textSlots: ["Too many slots", "Extra slot"] });
    expect(invalidSlotsResponse.status).toBe(400);

    const response = await request(app)
        .put("/api/guides/map")
        .set("Authorization", `Bearer ${login.body.token}`)
        .send({ title: "Test map guide", intro: "Test guide intro", textSlots: updatedTextSlots });

    expect(response.status).toBe(200);
    expect(response.body.title).toBe("Test map guide");
    expect(response.body.intro).toBe("Test guide intro");
    expect(response.body.textSlotCount).toBe(getGuideTextSlotCount(updatedHtml));
    const savedGuide = await request(app).get("/api/guides/map");
    expect(savedGuide.body.title).toBe("Test map guide");
    expect(savedGuide.body.intro).toBe("Test guide intro");
    expect(savedGuide.body.contentHtml).toBe(updatedHtml);
});

test("POST /api/guides/map/images/0 uploads an image for an authenticated admin", async () => {
    const login = await request(app)
        .post("/api/admin/login")
        .send({ username: adminUsername, password: adminPassword });
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l9sAAAAASUVORK5CYII=", "base64");
    const response = await request(app)
        .post("/api/guides/map/images/0")
        .set("Authorization", `Bearer ${login.body.token}`)
        .set("Content-Type", "image/png")
        .send(png);

    expect(response.status).toBe(200);
    uploadedImageUrl = response.body.contentHtml.match(/<img\b[^>]*src="([^"]+)"/)[1];
    expect(uploadedImageUrl).toMatch(/^\/images\/guides\/[0-9a-f-]+\.png$/);
    const savedGuide = await request(app).get("/api/guides/map");
    expect(savedGuide.body.contentHtml).toContain(uploadedImageUrl);

    const previousImageUrl = uploadedImageUrl;
    const replacementResponse = await request(app)
        .post("/api/guides/map/images/0")
        .set("Authorization", "Bearer " + login.body.token)
        .set("Content-Type", "image/png")
        .send(png);

    expect(replacementResponse.status).toBe(200);
    uploadedImageUrl = replacementResponse.body.contentHtml.match(/<img\b[^>]*src="([^"]+)"/)[1];
    await expect(readFile(new URL(`../public${previousImageUrl}`, import.meta.url)))
        .rejects.toMatchObject({ code: "ENOENT" });
});

test("POST /api/guides/map/images/0 rejects invalid image bytes", async () => {
    const login = await request(app)
        .post("/api/admin/login")
        .send({ username: adminUsername, password: adminPassword });
    const response = await request(app)
        .post("/api/guides/map/images/0")
        .set("Authorization", `Bearer ${login.body.token}`)
        .set("Content-Type", "image/png")
        .send(Buffer.from("not a PNG"));

    expect(response.status).toBe(400);
});

test("POST /api/guides/map/images/0 requires an admin token", async () => {
    const response = await request(app)
        .post("/api/guides/map/images/0")
        .set("Content-Type", "image/png")
        .send(Buffer.from("not a PNG"));

    expect(response.status).toBe(401);
});

test("guide text slots preserve markup and escape user-provided HTML", () => {
    const originalHtml = "<p class=\"copy\">Old text</p><img src=\"/map.png\" alt=\"Map\">";
    const updatedHtml = replaceGuideTextSlots(originalHtml, ["New <script>alert(1)</script>"]);

    expect(updatedHtml).toBe("<p class=\"copy\">New &lt;script&gt;alert(1)&lt;/script&gt;</p><img src=\"/map.png\" alt=\"Map\">");
    expect(replaceGuideTextSlots(originalHtml, [])).toBeNull();
});

test.each(["map.html", "objectives.html"])("%s loads its database-backed guide script", async fileName => {
    const html = await readFile(new URL(`../public/${fileName}`, import.meta.url), "utf8");

    expect(html).toContain('<script src="/guide.js" defer></script>');
    expect(html).toContain('id="guide-title"');
    expect(html).toContain('id="guide-intro"');
    expect(html).toContain('data-guide-slug=');
    expect(html).not.toContain("<section");
});

test("guide editor script parses as a browser script", async () => {
    const source = await readFile(new URL("../public/guide.js", import.meta.url), "utf8");

    expect(() => new Script(source)).not.toThrow();
});
