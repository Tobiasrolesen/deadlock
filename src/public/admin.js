const loginForm = document.querySelector("#admin-login");
const loggedInView = document.querySelector("#admin-logged-in");
const welcomeText = document.querySelector("#admin-welcome");
const logoutButton = document.querySelector("#admin-logout");
const statusMessage = document.querySelector("#admin-status");
const playerSearchForm = document.querySelector("#admin-player-search");
const searchResult = document.querySelector("#admin-search-result");
const searchResultName = document.querySelector("#admin-search-name");
const blockButton = document.querySelector("#admin-block-button");
const blockedList = document.querySelector("#admin-blocked-list");

//Tokenet gemmes i sessionStorage, så det forsvinder når fanen lukkes
const TOKEN_KEY = "deadlock-admin-token";

//Spilleren fra den seneste søgning, som admin kan blokere
let foundPlayer = null;

//Header som alle admin-routes kræver
function authHeader() {
    return { Authorization: `Bearer ${sessionStorage.getItem(TOKEN_KEY)}` };
}

function showStatus(message, type = "") {
    statusMessage.textContent = message;
    statusMessage.className = `status-message${type ? ` is-${type}` : ""}`;
}

//Skifter fra login-formularen til visningen for en admin der er logget ind
function showLoggedIn(username) {
    loginForm.hidden = true;
    loggedInView.hidden = false;
    welcomeText.textContent = `Logged in as ${username}`; //textContent, så brugernavnet aldrig tolkes som HTML
    loadBlockedPlayers();
}

function showLoggedOut() {
    loginForm.reset();
    playerSearchForm.reset();
    loginForm.hidden = false;
    loggedInView.hidden = true;
    searchResult.hidden = true;
    blockedList.replaceChildren();
    foundPlayer = null;
}

// ----- Blokerede spillere -----

//Henter listen over blokerede spillere og viser hver med en "Unblock"-knap
async function loadBlockedPlayers() {
    try {
        const response = await fetch("/api/admin/blocked", { headers: authHeader() });
        if (!response.ok) {
            showStatus("Could not load blocked players.", "error");
            return;
        }
        const players = await response.json();

        blockedList.replaceChildren();
        if (players.length === 0) {
            const empty = document.createElement("li");
            empty.textContent = "No blocked players.";
            blockedList.append(empty);
        }
        players.forEach(player => {
            const item = document.createElement("li");
            item.className = "admin-player-row";

            //Navnet kommer fra Steam og kan være hvad som helst, derfor textContent
            const name = document.createElement("span");
            name.textContent = `${player.personaname || "Unknown"} (${player.account_id})`;

            const unblockButton = document.createElement("button");
            unblockButton.className = "history-button";
            unblockButton.type = "button";
            unblockButton.textContent = "Unblock";
            unblockButton.addEventListener("click", () => unblockPlayer(player.account_id));

            item.append(name, unblockButton);
            blockedList.append(item);
        });
    } catch (err) {
        showStatus("Could not reach the server.", "error");
    }
}

async function unblockPlayer(accountId) {
    try {
        const response = await fetch(`/api/admin/blocked/${encodeURIComponent(accountId)}`, {
            method: "DELETE",
            headers: authHeader(),
        });
        showStatus(response.ok ? "Player unblocked." : "Could not unblock the player.", response.ok ? "success" : "error");
        loadBlockedPlayers();
    } catch (err) {
        showStatus("Could not reach the server.", "error");
    }
}

//Søger på Steam-navn med den samme route som forsiden bruger
playerSearchForm.addEventListener("submit", async event => {
    event.preventDefault();
    searchResult.hidden = true;
    foundPlayer = null;

    try {
        const name = playerSearchForm.player.value.trim();
        const response = await fetch(`/api/user/search/${encodeURIComponent(name)}`);
        if (!response.ok) {
            //503 betyder at Deadlock API'et ikke svarer
            if (response.status === 503) {
                showStatus("Player search is temporarily unavailable.", "error");
                return;
            }
            //403 betyder at spilleren allerede er blokeret
            showStatus(response.status === 403 ? "This player is already blocked." : "No player found.", "error");
            return;
        }
        foundPlayer = await response.json();
        searchResultName.textContent = `${foundPlayer.personaname} (${foundPlayer.account_id})`;
        searchResult.hidden = false;
        showStatus("");
    } catch (err) {
        showStatus("Could not reach the server.", "error");
    }
});

blockButton.addEventListener("click", async () => {
    if (!foundPlayer) {
        return;
    }

    try {
        const response = await fetch("/api/admin/blocked", {
            method: "POST",
            headers: { ...authHeader(), "Content-Type": "application/json" },
            body: JSON.stringify({
                account_id: String(foundPlayer.account_id), //API'et forventer ID'et som tekst
                personaname: foundPlayer.personaname || "",
            }),
        });
        if (!response.ok) {
            showStatus("Could not block the player.", "error");
            return;
        }
        showStatus(`${foundPlayer.personaname} is now blocked.`, "success");
        searchResult.hidden = true;
        playerSearchForm.reset();
        foundPlayer = null;
        loadBlockedPlayers();
    } catch (err) {
        showStatus("Could not reach the server.", "error");
    }
});

//Når siden åbnes, tjekkes det om et gemt token stadig er gyldigt
async function checkLogin() {
    const token = sessionStorage.getItem(TOKEN_KEY);
    if (!token) {
        showLoggedOut();
        return;
    }

    try {
        const response = await fetch("/api/admin/me", {
            headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) {
            sessionStorage.removeItem(TOKEN_KEY); //Tokenet er udløbet eller ugyldigt
            showLoggedOut();
            return;
        }
        const admin = await response.json();
        showLoggedIn(admin.username);
    } catch (err) {
        showLoggedOut();
        showStatus("Could not reach the server.", "error");
    }
}

loginForm.addEventListener("submit", async event => {
    event.preventDefault(); //Formularen sendes med fetch i stedet for som almindelig POST
    const submitButton = loginForm.querySelector("button[type='submit']");
    const username = loginForm.username.value;
    submitButton.disabled = true;
    showStatus("Logging in…");

    try {
        const response = await fetch("/api/admin/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username: username, password: loginForm.password.value }),
        });
        if (!response.ok) {
            //429 betyder for mange forkerte forsøg
            if (response.status === 429) {
                showStatus("Too many login attempts. Try again later.", "error");
                return;
            }
            //503 betyder at serveren/databasen er nede, alt andet er et forkert login
            showStatus(response.status === 503 ? "Login is temporarily unavailable." : "Wrong username or password.", "error");
            return;
        }
        const data = await response.json();
        sessionStorage.setItem(TOKEN_KEY, data.token);
        showStatus("");
        showLoggedIn(username);
    } catch (err) {
        showStatus("Could not reach the server.", "error");
    } finally {
        submitButton.disabled = false;
    }
});

logoutButton.addEventListener("click", async () => {
    const token = sessionStorage.getItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY); //Fjernes i browseren, uanset om serveren svarer

    try {
        await fetch("/api/admin/logout", {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
        });
    } catch (err) {
        //Tokenet er allerede fjernet i browseren og udløber af sig selv på serveren
    }
    showLoggedOut();
    showStatus("You are logged out.", "success");
});

checkLogin();
