import BlockedPlayer from "../models/blockedPlayer.js";

export async function getBlockedPlayer(account_id) {
    return BlockedPlayer.findOne({ account_id: account_id });
}

//Nyeste blokering først. _id sendes ikke med til frontend
export async function getBlockedPlayers() {
    return BlockedPlayer.find({}, "account_id personaname blockedAt -_id").sort({ blockedAt: -1 });
}

//upsert: opretter spilleren hvis den ikke er blokeret, ellers opdateres navnet bare
export async function addBlockedPlayer(account_id, personaname) {
    return BlockedPlayer.updateOne(
        { account_id: account_id },
        { account_id: account_id, personaname: personaname },
        { upsert: true }
    );
}

export async function removeBlockedPlayer(account_id) {
    return BlockedPlayer.deleteOne({ account_id: account_id });
}
