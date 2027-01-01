/* =========================
   SPYDR POPUP MANAGER
   Bedrock introduction appears before the continuation poll.
========================= */

(() => {
    "use strict";

    const BEDROCK_POPUP = "/assets/static/popup7.html";
    const BEDROCK_SEEN_KEY = "spydr-bedrock-choice-seen-v1";
    const BEDROCK_URL = "https://classlink.webcreationstudios.org";
    const POLL_POPUP = "/assets/static/popup-poll.html";
    const POLL_SCRIPT = "/js/poll-popup.js";
    const POLL_COMPLETED_KEY = "spydr-continuation-poll-completed-v1";

    const POPUPS = [
        "/assets/static/popup6.html",
        "/assets/static/popup2.html",
        "/assets/static/popup3.html",
        "/assets/static/popup5.html"
    ];

    const SUPABASE_STORAGE_KEY = "sb-bxsiniqhswmiokqshcgi-auth-token";
    const GUEST_ID_KEY = "spydr-popup-guest-id";
    const STORAGE_PREFIX = "spydr-popup-weekly-bedrock-catalog-20261208:";

    function getWeekKey() {
        const now = new Date();
        const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const day = monday.getDay();
        monday.setDate(monday.getDate() - ((day + 6) % 7));
        return `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, "0")}-${String(monday.getDate()).padStart(2, "0")}`;
    }

    function getUserId() {
        try {
            const rawSession = localStorage.getItem(SUPABASE_STORAGE_KEY);
            if (rawSession) {
                const session = JSON.parse(rawSession);
                const userId = session?.user?.id || session?.currentSession?.user?.id;
                if (userId) return `user-${userId}`;
            }
        } catch (error) {
            console.warn("Spydr: Could not read the signed-in popup identity.", error);
        }

        let guestId = localStorage.getItem(GUEST_ID_KEY);
        if (!guestId) {
            guestId = typeof crypto !== "undefined" && crypto.randomUUID
                ? crypto.randomUUID()
                : `guest-${Date.now()}-${Math.random().toString(36).slice(2)}`;
            localStorage.setItem(GUEST_ID_KEY, guestId);
        }
        return `guest-${guestId}`;
    }

    function getWeeklyState(userId) {
        const key = STORAGE_PREFIX + userId;
        const week = getWeekKey();
        try {
            const saved = JSON.parse(localStorage.getItem(key) || "null");
            if (saved && saved.week === week && Number.isInteger(saved.count)) {
                return { key, week, count: Math.max(0, Math.min(POPUPS.length, saved.count)) };
            }
        } catch (error) {
            console.warn("Spydr: Resetting invalid popup history.", error);
        }
        return { key, week, count: 0 };
    }

    function loadScript(src, module = false) {
        return new Promise((resolve, reject) => {
            const script = document.createElement("script");
            if (module) script.type = "module";
            script.src = src;
            script.onload = resolve;
            script.onerror = () => reject(new Error(`Failed to load ${src}`));
            document.body.appendChild(script);
        });
    }

    async function loadBedrockIntro() {
        if (localStorage.getItem(BEDROCK_SEEN_KEY) === "true") return "already-seen";

        const response = await fetch(BEDROCK_POPUP, { cache: "no-cache" });
        if (!response.ok) throw new Error(`Bedrock popup request failed: ${response.status}`);

        const container = document.createElement("div");
        container.id = "spydr-bedrock-popup-container";
        container.innerHTML = await response.text();
        document.body.appendChild(container);

        const overlay = document.getElementById("spydr-bedrock-popup-overlay");
        const goButton = document.getElementById("spydr-bedrock-go");
        const stayButton = document.getElementById("spydr-bedrock-stay");
        if (!overlay || !goButton || !stayButton) {
            throw new Error("Bedrock popup markup is incomplete.");
        }

        return await new Promise(resolve => {
            const finish = choice => {
                localStorage.setItem(BEDROCK_SEEN_KEY, "true");
                overlay.hidden = true;
                document.body.style.overflow = "";
                resolve(choice);
            };

            goButton.addEventListener("click", () => {
                localStorage.setItem(BEDROCK_SEEN_KEY, "true");
                window.location.assign(BEDROCK_URL);
            });

            stayButton.addEventListener("click", () => finish("stay"));
            overlay.hidden = false;
            document.body.style.overflow = "hidden";
            goButton.focus();
        });
    }

    async function loadPoll() {
        const response = await fetch(POLL_POPUP, { cache: "no-cache" });
        if (!response.ok) throw new Error(`Poll popup request failed: ${response.status}`);

        const container = document.createElement("div");
        container.id = "spydr-poll-popup-container";
        container.innerHTML = await response.text();
        document.body.appendChild(container);

        await loadScript(POLL_SCRIPT, true);
        if (!window.SpydrPollPopup) {
            throw new Error("Poll controller did not initialize.");
        }

        window.SpydrPollPopup.init();
        return true;
    }

    async function launch() {
        try {
            await loadBedrockIntro();

            if (localStorage.getItem(POLL_COMPLETED_KEY) !== "true") {
                return await loadPoll();
            }

            const userId = getUserId();
            const state = getWeeklyState(userId);
            if (state.count >= POPUPS.length) return false;

            const popupPath = POPUPS[state.count];
            const response = await fetch(popupPath, { cache: "no-cache" });
            if (!response.ok) throw new Error(`Popup request failed: ${response.status}`);

            const container = document.createElement("div");
            container.id = "spydr-popup-container";
            container.innerHTML = await response.text();
            document.body.appendChild(container);

            if (!window.SpydrPopup) await loadScript("/js/disc.js");
            if (!window.SpydrPopup) throw new Error("Popup dismissal controller did not initialize.");

            localStorage.setItem(state.key, JSON.stringify({
                week: state.week,
                count: state.count + 1
            }));

            window.SpydrPopup.init();
            window.SpydrPopup.show();
            return true;
        } catch (error) {
            console.error("Spydr: Could not launch popup.", error);
            return false;
        }
    }

    window.SpydrPopupManager = { launch };
})();
