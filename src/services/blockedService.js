import * as blockedRepository from "../repository/blockedRepository.js";

//Beskeden der vises når man søger på en blokeret spiller
export const BANNED_MESSAGE = "This player is banned. Contact an administrator if you believe this is a mistake.";

//Steam64-ID = account-ID + dette tal. Det er BigInt (n), fordi Steam64-ID'er er for store til almindelige tal
const STEAM64_OFFSET = 76561197960265728n;

//API'et godtager både Steam64-ID og det korte account-ID for samme spiller.
//Derfor omregnes alt til account-ID, så en blokering ikke kan omgås med det andet format
export function toAccountId(id) {
    const number = BigInt(id);
    return String(number >= STEAM64_OFFSET ? number - STEAM64_OFFSET : number);
}

//Tjekker om en spiller er blokeret. Kun cifre giver mening som ID, alt andet er ikke blokeret
export async function isBlocked(id) {
    if (!/^\d+$/.test(String(id))) {
        return false;
    }
    try {
        const blocked = await blockedRepository.getBlockedPlayer(toAccountId(id));
        return Boolean(blocked);
    } catch (err) {
        //Er databasen nede, vises spilleren hellere end at hele spillersøgningen går ned
        console.log(err);
        return false;
    }
}

export async function getBlockedPlayers() {
    return blockedRepository.getBlockedPlayers();
}

export async function blockPlayer(id, personaname) {
    return blockedRepository.addBlockedPlayer(toAccountId(id), personaname);
}

//Returnerer true hvis spilleren var blokeret og nu er fjernet, ellers false
export async function unblockPlayer(id) {
    const result = await blockedRepository.removeBlockedPlayer(toAccountId(id));
    return result.deletedCount > 0;
}
