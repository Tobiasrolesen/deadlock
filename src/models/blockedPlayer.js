import mongoose from "mongoose";

//En blokeret spiller gemmes altid med det korte account-ID (ikke Steam64-ID), se blockedService
const blockedPlayerSchema = new mongoose.Schema({
    account_id: { type: String, required: true, unique: true },
    personaname: { type: String, default: "" }, //Gemmes så admin kan se hvem der er blokeret
    blockedAt: { type: Date, default: Date.now },
});

export default mongoose.model("BlockedPlayer", blockedPlayerSchema);
