/* script.js
   Rick and Morty Character Dashboard
   - Random character loader
   - Search by name (first match)
   - Async/Await + try/catch
   - Console logs for important steps
   - Graceful UI error handling
*/
const charStatus = document.getElementById("charStatus");
const charSpecies = document.getElementById("charSpecies");
const charGender = document.getElementById("charGender");
const charLocation = document.getElementById("charLocation");

(() => {
  "use strict";

  // ===== DOM refs =====
  const randomBtn = document.getElementById("randomBtn");
  const searchInput = document.getElementById("searchInput");

  const nameEl = document.querySelector(".character__name");
  const imgEl = document.querySelector(".character__image");
  const statusEl = document.getElementById("charStatus");
  const speciesEl = document.getElementById("charSpecies");
  const genderEl = document.getElementById("charGender");
  const locationEl = document.getElementById("charLocation");

  const liveRegion = document.querySelector(".card__content"); // aria-live="polite" in HTML

  // ===== API =====
  const API_BASE = "https://rickandmortyapi.com/api";

  // ===== UI helpers =====
  const ensureErrorEl = () => {
    let el = document.getElementById("uiError");
    if (!el) {
      el = document.createElement("p");
      el.id = "uiError";
      el.setAttribute("role", "alert");
      el.style.margin = "0";
      el.style.padding = "10px 12px";
      el.style.borderRadius = "12px";
      el.style.border = "1px solid rgba(255,255,255,0.14)";
      el.style.background = "rgba(255, 80, 80, 0.12)";
      el.style.color = "rgba(255,255,255,0.95)";
      el.style.display = "none";

      // Place error message above the character display
      const controls = document.querySelector(".card__controls");
      if (controls && controls.parentNode) {
        controls.insertAdjacentElement("afterend", el);
      } else if (liveRegion) {
        liveRegion.insertAdjacentElement("beforebegin", el);
      } else {
        document.body.appendChild(el);
      }
    }
    return el;
  };

  const showError = (message) => {
    const el = ensureErrorEl();
    el.textContent = message;
    el.style.display = "block";
    console.error("[UI] Error shown:", message);
  };

  const clearError = () => {
    const el = document.getElementById("uiError");
    if (el) el.style.display = "none";
  };

  const setLoading = (isLoading) => {
    if (randomBtn) randomBtn.disabled = isLoading;
    if (searchInput) searchInput.disabled = isLoading;

    if (isLoading) {
      console.log("[UI] Loading state: ON");
      if (nameEl) nameEl.textContent = "Loading...";
      if (imgEl) {
        imgEl.removeAttribute("src");
        imgEl.alt = "Loading character image...";
      }
    } else {
      console.log("[UI] Loading state: OFF");
    }
  };

  const renderCharacter = (character) => {
    console.log("[UI] Rendering character:", character?.id, character?.name);

    clearError();

    if (nameEl) nameEl.textContent = character?.name ?? "Unknown";
    if (imgEl) {
      imgEl.src = character?.image ?? "";
      imgEl.alt = character?.name
        ? `Image of ${character.name}`
        : "Character image";
    }
    if (statusEl) statusEl.textContent = character?.status ?? "-";
  if (speciesEl) speciesEl.textContent = character?.species ?? "-";
  if (genderEl) genderEl.textContent = character?.gender ?? "-";
  if (locationEl) locationEl.textContent = character?.location?.name ?? "-";


    // Announce update for screen readers (aria-live is on .card__content)
    if (liveRegion && character?.name) {
      liveRegion.setAttribute(
        "aria-label",
        `Showing character: ${character.name}`
      );
    }
  };

  // ===== Networking helper =====
  const fetchJson = async (url) => {
    console.log("[API] Request started:", url);

    let res;
    try {
      res = await fetch(url, { method: "GET" });
    } catch (networkErr) {
      console.error("[API] Network error:", networkErr);
      throw new Error("Network error. Please check your connection and try again.");
    }

    console.log("[API] Response received:", res.status, res.statusText);

    if (!res.ok) {
      // Try to parse API error payload (if any), otherwise fallback
      let detail = "";
      try {
        const errData = await res.json();
        detail = errData?.error ? ` (${errData.error})` : "";
      } catch {
        // ignore JSON parse errors
      }
      throw new Error(`Request failed with status ${res.status}${detail}.`);
    }

    return res.json();
  };

  // ===== Feature: Random character =====
  const getRandomCharacter = async () => {
    // Pick an ID in a reasonable range; API currently has many, but avoid extra calls.
    const randomId = Math.floor(Math.random() * 826) + 1;
    const url = `${API_BASE}/character/${randomId}`;

    console.log("[Feature] Random character picked:", randomId);
    return fetchJson(url);
  };

  // ===== Feature: Search by name =====
  const searchCharacterByName = async (name) => {
    const query = encodeURIComponent(name.trim());
    const url = `${API_BASE}/character/?name=${query}`;

    console.log("[Feature] Search started:", name);
    const data = await fetchJson(url);

    const first = data?.results?.[0];
    if (!first) {
      throw new Error("No character found for that name.");
    }

    console.log("[Feature] Search first match:", first.id, first.name);
    return first;
  };

  // ===== Event handlers =====
  const onRandomClick = async () => {
    console.log("[Event] Random button clicked");
    setLoading(true);

    try {
      const character = await getRandomCharacter();
      renderCharacter(character);
    } catch (err) {
      console.error("[Error] Random fetch failed:", err);
      showError(err?.message || "Something went wrong while loading a random character.");
    } finally {
      setLoading(false);
    }
  };

  // Search when user presses Enter in the search input
  const onSearchKeyDown = async (e) => {
    if (e.key !== "Enter") return;

    const term = searchInput?.value ?? "";
    console.log("[Event] Search submitted:", term);

    if (!term.trim()) {
      showError("Please type a character name to search.");
      return;
    }

    setLoading(true);

    try {
      const character = await searchCharacterByName(term);
      renderCharacter(character);
    } catch (err) {
      console.error("[Error] Search failed:", err);
      showError(err?.message || "Something went wrong while searching.");
    } finally {
      setLoading(false);
    }
  };

  // ===== Init =====
  const init = () => {
    console.log("[Init] App initializing...");

    if (!randomBtn || !searchInput || !nameEl || !imgEl) {
      console.warn(
        "[Init] Missing expected elements. Check the HTML IDs/classes:",
        { randomBtn, searchInput, nameEl, imgEl }
      );
    }

    if (randomBtn) randomBtn.addEventListener("click", onRandomClick);
    if (searchInput) searchInput.addEventListener("keydown", onSearchKeyDown);

    // Initial UI state
    renderCharacter({ name: "Character Name", image: "" });

    console.log("[Init] Ready.");
  };

  document.addEventListener("DOMContentLoaded", init);
})();
