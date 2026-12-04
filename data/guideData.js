import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import Guide from "../src/models/guide.js";

const guideSlugs = ["map", "objectives"];
const dataFile = path.join(path.dirname(fileURLToPath(import.meta.url)), "guides.json");
const mode = process.argv[2];
const mongoUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/deadlock";

function validateGuides(guides) {
    if (!Array.isArray(guides) || guides.length !== guideSlugs.length) {
        throw new Error(`Expected exactly ${guideSlugs.length} guides in ${dataFile}`);
    }

    const seenSlugs = new Set();
    for (const guide of guides) {
        if (!guide || !guideSlugs.includes(guide.slug) || seenSlugs.has(guide.slug)) {
            throw new Error("Guide data must contain one unique map guide and one unique objectives guide");
        }
        if (["title", "intro", "contentHtml"].some(field => typeof guide[field] !== "string")) {
            throw new Error(`Guide "${guide.slug}" is missing title, intro, or contentHtml`);
        }
        seenSlugs.add(guide.slug);
    }
}

async function exportGuides() {
    const guides = await Guide.find(
        { slug: { $in: guideSlugs } },
        { _id: 0, slug: 1, title: 1, intro: 1, contentHtml: 1 }
    ).sort({ slug: 1 }).lean();
    validateGuides(guides);

    await mkdir(path.dirname(dataFile), { recursive: true });
    await writeFile(dataFile, `${JSON.stringify(guides, null, 2)}\n`, "utf8");
    console.log(`Exported ${guides.length} guides to ${dataFile}`);
}

async function importGuides() {
    let guides;
    try {
        guides = JSON.parse(await readFile(dataFile, "utf8"));
    } catch (error) {
        if (error.code === "ENOENT") {
            throw new Error(`Guide data not found at ${dataFile}. Export it first or provide data/guides.json.`);
        }
        throw error;
    }
    validateGuides(guides);

    await Guide.bulkWrite(guides.map(({ slug, title, intro, contentHtml }) => ({
        updateOne: {
            filter: { slug },
            update: { $setOnInsert: { title, intro, contentHtml } },
            upsert: true,
        },
    })));
    console.log(`Imported ${guides.length} guides into the configured MongoDB database`);
}

if (!["export", "import"].includes(mode)) {
    console.error("Usage: node data/guideData.js export | import");
    process.exitCode = 1;
} else {
    try {
        await mongoose.connect(mongoUri);
        if (mode === "export") {
            await exportGuides();
        } else {
            await importGuides();
        }
    } catch (error) {
        console.error(`Guide ${mode} failed:`, error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
}
