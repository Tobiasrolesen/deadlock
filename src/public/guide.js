const guideContainer = document.querySelector("[data-guide-slug]");

if (guideContainer) {
    // Ét fælles script styrer begge sider; slug'en fortæller API'en hvilken guide der skal hentes.
    const guideTitle = document.querySelector("#guide-title");
    const guideIntro = document.querySelector("#guide-intro");
    const guideStatus = document.querySelector("#guide-load-status");
    const guideSlug = guideContainer.dataset.guideSlug;
    const TOKEN_KEY = "deadlock-admin-token";
    let savedGuide = null;
    let editorToolbar = null;
    let originalTextSlots = [];

    function showGuideStatus(message, type = "error") {
        guideStatus.textContent = message;
        guideStatus.classList.toggle("is-error", type === "error");
        guideStatus.classList.toggle("is-success", type === "success");
        guideStatus.hidden = !message;
    }

    function renderGuide(guide) {
        // Brug DOM-tekst for titel/intro; kun indholdsfeltet indeholder den gemte, kendte guide-markup.
        savedGuide = guide;
        originalTextSlots = [];
        guideTitle.textContent = guide.title;
        guideIntro.textContent = guide.intro;
        guideContainer.innerHTML = guide.contentHtml;
    }

    // Gør kun tekstnoder redigerbare, så browseren ikke kan omskrive guidens HTML-struktur.
    function wrapGuideTextSlots() {
        if (guideContainer.querySelector("[data-guide-text-slot]")) {
            return true;
        }

        const walker = document.createTreeWalker(guideContainer, NodeFilter.SHOW_TEXT);
        const textNodes = [];
        while (walker.nextNode()) {
            if (walker.currentNode.nodeValue.trim()) {
                textNodes.push(walker.currentNode);
            }
        }

        textNodes.forEach((textNode, index) => {
            const slot = document.createElement("span");
            slot.dataset.guideTextSlot = String(index);
            slot.textContent = textNode.nodeValue;
            slot.setAttribute("contenteditable", "true");
            slot.setAttribute("spellcheck", "true");
            originalTextSlots.push(textNode.nodeValue);
            textNode.replaceWith(slot);
        });

        if (originalTextSlots.length !== savedGuide.textSlotCount) {
            originalTextSlots = [];
            renderGuide(savedGuide);
            showGuideStatus("This guide's text fields could not be matched safely.");
            return false;
        }
        return true;
    }

    function setEditMode(enabled) {
        if (enabled && !wrapGuideTextSlots()) {
            return;
        }
        guideTitle.contentEditable = String(enabled);
        guideIntro.contentEditable = String(enabled);
        guideContainer.querySelectorAll("img").forEach(image => {
            if (enabled) {
                image.setAttribute("role", "button");
                image.setAttribute("tabindex", "0");
                image.setAttribute("aria-label", `Replace image: ${image.alt || "guide image"}`);
            } else {
                image.removeAttribute("role");
                image.removeAttribute("tabindex");
                image.removeAttribute("aria-label");
            }
        });
        if (!enabled) {
            guideTitle.removeAttribute("contenteditable");
            guideIntro.removeAttribute("contenteditable");
        }
        guideContainer.classList.toggle("is-editing", enabled);
        editorToolbar.querySelector("[data-edit-start]").hidden = enabled;
        editorToolbar.querySelector("[data-edit-save]").hidden = !enabled;
        editorToolbar.querySelector("[data-edit-cancel]").hidden = !enabled;
        showGuideStatus(enabled ? "Edit text directly. Image uploads save immediately; text can be saved or cancelled." : "", "");
    }

    function createEditorToolbar() {
        // Kontrollerne oprettes kun efter serveren har bekræftet admin-tokenet.
        editorToolbar = document.createElement("section");
        editorToolbar.className = "guide-editor-toolbar";
        editorToolbar.setAttribute("aria-label", "Guide text editor");

        const editButton = document.createElement("button");
        editButton.className = "history-button";
        editButton.type = "button";
        editButton.textContent = "Edit guide text";
        editButton.dataset.editStart = "";

        const saveButton = document.createElement("button");
        saveButton.className = "history-button";
        saveButton.type = "button";
        saveButton.textContent = "Save changes";
        saveButton.dataset.editSave = "";
        saveButton.hidden = true;

        const cancelButton = document.createElement("button");
        cancelButton.className = "history-button";
        cancelButton.type = "button";
        cancelButton.textContent = "Cancel";
        cancelButton.dataset.editCancel = "";
        cancelButton.hidden = true;

        editButton.addEventListener("click", () => setEditMode(true));
        cancelButton.addEventListener("click", () => {
            renderGuide(savedGuide);
            setEditMode(false);
        });
        saveButton.addEventListener("click", saveGuide);
        editorToolbar.append(editButton, saveButton, cancelButton);
        guideContainer.before(editorToolbar);
    }

    async function enableAdminEditor() {
        const token = sessionStorage.getItem(TOKEN_KEY);
        if (!token) {
            return;
        }

        try {
            const response = await fetch("/api/admin/me", {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (response.ok) {
                createEditorToolbar();
            } else if (response.status === 401) {
                sessionStorage.removeItem(TOKEN_KEY);
            }
        } catch (error) {
            console.error("Could not check admin login for guide editing:", error);
        }
    }

    async function saveGuide() {
        const saveButton = editorToolbar.querySelector("[data-edit-save]");
        saveButton.disabled = true;
        showGuideStatus("Saving guide changes…", "");

        try {
            const response = await fetch(`/api/guides/${encodeURIComponent(guideSlug)}`, {
                method: "PUT",
                headers: {
                    Authorization: `Bearer ${sessionStorage.getItem(TOKEN_KEY)}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    title: guideTitle.textContent.trim(),
                    intro: guideIntro.textContent.trim(),
                    // Send ændrede tekstnoder i stedet for editorens potentielt omskrevne HTML.
                    textSlots: [...guideContainer.querySelectorAll("[data-guide-text-slot]")]
                        .map((element, index) => element.textContent === originalTextSlots[index]
                            ? null
                            : element.textContent),
                }),
            });
            const result = await response.json();
            if (!response.ok) {
                throw new Error(result.message || "Could not save guide changes.");
            }

            renderGuide(result);
            setEditMode(false);
            showGuideStatus("Guide changes saved.", "success");
        } catch (error) {
            showGuideStatus(error.message);
        } finally {
            saveButton.disabled = false;
        }
    }

    async function uploadGuideImage(image) {
        // Billedets position gør, at serveren kan erstatte den rigtige img i den gemte guide.
        const imageIndex = [...guideContainer.querySelectorAll("img")].indexOf(image);
        if (imageIndex < 0) return;

        const fileInput = document.createElement("input");
        fileInput.type = "file";
        fileInput.accept = "image/png,image/jpeg,image/webp,image/gif";
        fileInput.hidden = true;
        fileInput.addEventListener("change", async () => {
            const file = fileInput.files[0];
            fileInput.remove();
            if (!file) return;

            if (file.size > 5 * 1024 * 1024) {
                showGuideStatus("Image must be 5 MB or smaller.");
                return;
            }

            showGuideStatus("Uploading image…", "");
            try {
                const response = await fetch(
                    `/api/guides/${encodeURIComponent(guideSlug)}/images/${imageIndex}`,
                    {
                        method: "POST",
                        headers: {
                            Authorization: `Bearer ${sessionStorage.getItem(TOKEN_KEY)}`,
                            "Content-Type": file.type,
                        },
                        body: file,
                    }
                );
                const result = await response.json();
                if (!response.ok) {
                    throw new Error(result.message || "Could not upload the image.");
                }

                savedGuide = result;
                const updatedImage = document.createElement("div");
                updatedImage.innerHTML = result.contentHtml;
                const newImage = updatedImage.querySelectorAll("img")[imageIndex];
                if (newImage) image.setAttribute("src", newImage.getAttribute("src"));
                showGuideStatus("Image uploaded and saved. Continue editing text or images.", "success");
            } catch (error) {
                showGuideStatus(error.message);
            }
        }, { once: true });

        document.body.append(fileInput);
        fileInput.click();
    }

    guideContainer.addEventListener("click", event => {
        if (guideContainer.classList.contains("is-editing") && event.target instanceof HTMLImageElement) {
            uploadGuideImage(event.target);
        }
    });
    guideContainer.addEventListener("keydown", event => {
        if (guideContainer.classList.contains("is-editing")
            && event.target instanceof HTMLImageElement
            && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault();
            uploadGuideImage(event.target);
        }
    });

    async function loadGuide() {
        try {
            const response = await fetch(`/api/guides/${encodeURIComponent(guideSlug)}`);
            if (!response.ok) {
                throw new Error(`Guide request failed with status ${response.status}`);
            }

            const guide = await response.json();
            if (typeof guide.title !== "string" || typeof guide.intro !== "string" || typeof guide.contentHtml !== "string") {
                throw new Error("Guide response is missing its title, introduction, or content");
            }

            renderGuide(guide);
            await enableAdminEditor();
        } catch (error) {
            console.error("Could not load the latest guide content:", error);
            showGuideStatus("Could not load the guide. Please try again later.");
        }
    }

    loadGuide();
}
