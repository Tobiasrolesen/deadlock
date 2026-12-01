const loginForm = document.querySelector("#admin-login");
const loggedInView = document.querySelector("#admin-logged-in");
const welcomeText = document.querySelector("#admin-welcome");
const logoutButton = document.querySelector("#admin-logout");
const statusMessage = document.querySelector("#admin-status");

//Tokenet gemmes i sessionStorage, så det forsvinder når fanen lukkes
const TOKEN_KEY = "deadlock-admin-token";

function showStatus(message, type = "") {
    statusMessage.textContent = message;
    statusMessage.className = `status-message${type ? ` is-${type}` : ""}`;
}

//Skifter fra login-formularen til visningen for en admin der er logget ind
function showLoggedIn(username) {
    loginForm.hidden = true;
    loggedInView.hidden = false;
    welcomeText.textContent = `Logged in as ${username}`; //textContent, så brugernavnet aldrig tolkes som HTML
}

function showLoggedOut() {
    loginForm.reset();
    loginForm.hidden = false;
    loggedInView.hidden = true;
}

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
