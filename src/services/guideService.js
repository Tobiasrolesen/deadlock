import { mkdir, unlink, writeFile } from "node:fs/promises";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as guideRepository from "../repository/guideRepository.js";

const publicDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../public");
const guideImageDirectory = path.join(publicDirectory, "images", "guides");
// MIME-typen kontrolleres mod filens signatur, så et forkert filnavn ikke kan omgå valideringen.
const allowedImageTypes = {
    "image/png": { extension: "png", signature: buffer => buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) },
    "image/jpeg": { extension: "jpg", signature: buffer => buffer.length > 2 && buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255 },
    "image/webp": { extension: "webp", signature: buffer => buffer.length >= 12 && buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP" },
    "image/gif": { extension: "gif", signature: buffer => ["GIF87a", "GIF89a"].includes(buffer.toString("ascii", 0, 6)) },
};
const guideSlugs = new Set(["map", "objectives"]);

export async function getGuide(slug) {
    if (!guideSlugs.has(slug)) {
        return null;
    }

    const guide = await guideRepository.getGuideBySlug(slug);
    // Frontenden bruger antallet til at kontrollere, at dens redigerbare tekstfelter passer til HTML'en.
    return guide ? { ...guide, textSlotCount: getGuideTextSlotCount(guide.contentHtml) } : null;
}

// Del HTML ved tags, så tekst kan redigeres uden at acceptere ny markup fra browseren.
const htmlParts = /(<[^>]*>)/g;

function isEditableText(text) {
    return text.trim().length > 0;
}

export function getGuideTextSlotCount(html) {
    // Kun tekst med synligt indhold bliver et redigerbart felt; whitespace bevares i HTML'en.
    return html.split(htmlParts).filter(part => !part.startsWith("<") && isEditableText(part)).length;
}

function escapeHtmlText(text) {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Sæt kun tekst ind i de eksisterende tekstnoder; markup og attributter kommer fra databasen.
export function replaceGuideTextSlots(originalHtml, textSlots) {
    if (!Array.isArray(textSlots) || getGuideTextSlotCount(originalHtml) !== textSlots.length) {
        return null;
    }

    let slotIndex = 0;
    const updatedHtml = originalHtml.split(htmlParts).map(part => {
        if (part.startsWith("<") || !isEditableText(part)) {
            return part;
        }
        const text = textSlots[slotIndex++];
        return text === null ? part : escapeHtmlText(text);
    }).join("");

    return slotIndex === textSlots.length ? updatedHtml : null;
}

function addTextSlotCount(guide) {
    return guide ? { ...guide, textSlotCount: getGuideTextSlotCount(guide.contentHtml) } : null;
}

function isUploadedGuideImage(url) {
    return /^\/images\/guides\/[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\.(?:png|jpg|webp|gif)$/i.test(url);
}

export async function updateGuide(slug, title, intro, textSlots) {
    if (!guideSlugs.has(slug)) {
        return null;
    }

    const existingGuide = await guideRepository.getGuideBySlug(slug);
    if (!existingGuide) {
        return null;
    }

    // Antallet af felter skal passe præcist, ellers kan felter blive forskudt eller markup påvirket.
    const contentHtml = replaceGuideTextSlots(existingGuide.contentHtml, textSlots);
    if (contentHtml === null) {
        return false;
    }

    return addTextSlotCount(await guideRepository.updateGuideBySlug(slug, title.trim(), intro.trim(), contentHtml));
}

export async function updateGuideImage(slug, imageIndex, contentType, imageBuffer) {
    if (!guideSlugs.has(slug)) {
        return null;
    }

    const imageType = allowedImageTypes[contentType?.toLowerCase()];
    if (!imageType || !Buffer.isBuffer(imageBuffer) || !imageType.signature(imageBuffer)) {
        return false;
    }

    const guide = await guideRepository.getGuideBySlug(slug);
    if (!guide) {
        return null;
    }

    let currentIndex = 0;
    let foundImage = false;
    let previousImageUrl;
    const newImageUrl = `/images/guides/${crypto.randomUUID()}.${imageType.extension}`;
    // Indeks følger billedernes rækkefølge i guideindholdet, som også bruges af guidesidens billedklik.
    const updatedHtml = guide.contentHtml.replace(/<img\b[^>]*>/gi, imageTag => {
        if (currentIndex++ !== imageIndex) {
            return imageTag;
        }
        foundImage = true;
        const source = imageTag.match(/\bsrc=(?:"([^"]*)"|'([^']*)')/i);
        previousImageUrl = source?.[1] ?? source?.[2];
        return imageTag.replace(/\bsrc=(?:"[^"]*"|'[^']*')/i, `src="${newImageUrl}"`);
    });

    if (!foundImage || updatedHtml === guide.contentHtml) {
        return null;
    }

    const filePath = path.join(publicDirectory, newImageUrl.slice(1));

    // Filnavnet er servergenereret; databasen gemmer kun den offentlige sti til billedet.
    await mkdir(guideImageDirectory, { recursive: true });
    await writeFile(filePath, imageBuffer, { flag: "wx" });
    let updatedGuide;
    try {
        updatedGuide = await guideRepository.updateGuideContentBySlug(slug, updatedHtml);
    } catch (error) {
        // Fjern den nye fil, hvis databaseopdateringen fejler, så der ikke efterlades en ubrugt upload.
        await unlink(filePath);
        throw error;
    }

    if (previousImageUrl && isUploadedGuideImage(previousImageUrl)) {
        try {
            const currentGuides = await Promise.all(
                [...guideSlugs].map(guideSlug => guideRepository.getGuideBySlug(guideSlug))
            );
            if (!currentGuides.some(currentGuide => currentGuide?.contentHtml.includes(previousImageUrl))) {
                await unlink(path.join(publicDirectory, previousImageUrl.slice(1)));
            }
        } catch (error) {
            if (error.code !== "ENOENT") {
                console.error("Could not remove superseded guide image:", error);
            }
        }
    }

    return addTextSlotCount(updatedGuide);
}
