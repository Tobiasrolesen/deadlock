import mongoose from "mongoose";

// En guide identificeres af sin URL-slug; indholdet gemmes samlet, så layout og billeder følger guiden.
const guideSchema = new mongoose.Schema({
    slug: { type: String, required: true, unique: true, enum: ["map", "objectives"] },
    title: { type: String, required: true },
    intro: { type: String, required: true },
    contentHtml: { type: String, required: true },
}, { timestamps: true });

export default mongoose.model("Guide", guideSchema);
