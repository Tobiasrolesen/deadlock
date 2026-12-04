import Guide from "../models/guide.js";

// Repository-laget holder MongoDB-forespørgsler samlet, så service-laget ikke afhænger af Mongoose.
export async function getGuideBySlug(slug) {
    return Guide.findOne(
        { slug },
        { _id: 0, slug: 1, title: 1, intro: 1, contentHtml: 1 }
    ).lean();
}

// Gem titel, introduktion og opdateret HTML i én databaseoperation.
export async function updateGuideBySlug(slug, title, intro, contentHtml) {
    return Guide.findOneAndUpdate(
        { slug },
        { $set: { title, intro, contentHtml } },
        { returnDocument: "after", runValidators: true, projection: { _id: 0, slug: 1, title: 1, intro: 1, contentHtml: 1 } }
    ).lean();
}

// Billed-upload ændrer kun billedstien i HTML'en; resten af guidefelterne røres ikke.
export async function updateGuideContentBySlug(slug, contentHtml) {
    return Guide.findOneAndUpdate(
        { slug },
        { $set: { contentHtml } },
        { returnDocument: "after", runValidators: true, projection: { _id: 0, slug: 1, title: 1, intro: 1, contentHtml: 1 } }
    ).lean();
}
