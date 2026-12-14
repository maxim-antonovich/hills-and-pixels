// Accessibility: the settings on accessibility.html (linked in every page's footer) and the
// keyboard shortcuts, which work on every page.
// The visitor's choices are saved in their own browser (localStorage) and applied on every
// page before it's drawn (boot.js). Nothing is ever sent anywhere.
(() => {
  const root = document.documentElement;
  const KEY = "a11y";
  const TOGGLES = [
    ["contrast", "High contrast"],
    ["motion", "Reduce motion"],
    ["dyslexic", "Dyslexia-friendly font"],
    ["links", "Highlight links"],
    ["cursor", "Bigger cursor"],
  ];
  const PAGES = { Digit1: "./", Digit2: "portfolio", Digit3: "mission", Digit4: "services", Digit5: "book", KeyA: "accessibility" };
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const alt = isMac ? "Option" : "Alt";

  // On a Mac the key is called Option, so show that name wherever shortcuts are listed
  if (isMac) document.querySelectorAll("kbd.alt").forEach((k) => (k.textContent = "Option"));

  // ---------- saved settings ----------
  let prefs = {};
  try { prefs = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (e) {} };
  const apply = () => {
    if (prefs.text && prefs.text !== "default") root.dataset.text = prefs.text; else delete root.dataset.text;
    TOGGLES.forEach(([k]) => root.classList.toggle("a11y-" + k, !!prefs[k]));
  };

  // ---------- the switches (accessibility.html) ----------
  const sync = () => {
    document.querySelectorAll(".a11y-controls [data-size]").forEach((b) => b.setAttribute("aria-pressed", String((prefs.text || "default") === b.dataset.size)));
    document.querySelectorAll(".a11y-controls [data-toggle]").forEach((b) => {
      const on = !!prefs[b.dataset.toggle];
      b.setAttribute("aria-checked", String(on));
      b.querySelector(".a11y-state").textContent = on ? "On" : "Off";
    });
  };
  document.querySelectorAll(".a11y-controls").forEach((box) => box.addEventListener("click", (e) => {
    const size = e.target.closest("[data-size]");
    const toggle = e.target.closest("[data-toggle]");
    let msg = "";
    if (size) { prefs.text = size.dataset.size; msg = `Text size: ${size.textContent.trim()}.`; }
    else if (toggle) {
      const k = toggle.dataset.toggle;
      prefs[k] = !prefs[k];
      msg = `${toggle.querySelector(".a11y-name").textContent} turned ${prefs[k] ? "on" : "off"}.`;
    }
    else if (e.target.closest(".a11y-reset")) { prefs = {}; msg = "All settings are back to normal."; }
    else return;
    apply(); sync(); save();
    const status = box.querySelector(".a11y-status") || document.querySelector(".a11y-status");
    if (status) status.textContent = msg; // read out by screen readers
  }));

  // ---------- "?" pop-up with every shortcut ----------
  const modal = document.createElement("div");
  modal.className = "a11y-modal";
  modal.hidden = true;
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-labelledby", "a11y-keys-title");
  modal.innerHTML = `
    <div class="a11y-modal-box">
      <div class="a11y-modal-head">
        <h2 id="a11y-keys-title">Keyboard shortcuts</h2>
        <button class="a11y-close" type="button" aria-label="Close keyboard shortcuts">×</button>
      </div>
      <ul class="a11y-shortcuts">
        <li><span><kbd>${alt}</kbd> + <kbd>A</kbd></span><span>Accessibility settings</span></li>
        <li><span><kbd>${alt}</kbd> + <kbd>1</kbd></span><span>Home</span></li>
        <li><span><kbd>${alt}</kbd> + <kbd>2</kbd></span><span>Portfolio</span></li>
        <li><span><kbd>${alt}</kbd> + <kbd>3</kbd></span><span>About me</span></li>
        <li><span><kbd>${alt}</kbd> + <kbd>4</kbd></span><span>Services</span></li>
        <li><span><kbd>${alt}</kbd> + <kbd>5</kbd></span><span>Book a call</span></li>
        <li><span><kbd>?</kbd></span><span>Show this list</span></li>
        <li><span><kbd>Esc</kbd></span><span>Close any menu or pop-up</span></li>
      </ul>
      <p class="a11y-modal-more"><a href="accessibility">All accessibility settings</a></p>
    </div>`;
  document.body.appendChild(modal);
  let lastFocus = null;
  const openModal = () => { lastFocus = document.activeElement; modal.hidden = false; modal.querySelector(".a11y-close").focus(); };
  function closeModal() { if (modal.hidden) return; modal.hidden = true; lastFocus?.focus?.(); }
  modal.querySelector(".a11y-close").addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
  modal.addEventListener("keydown", (e) => {
    // keep Tab inside the pop-up while it's open
    if (e.key !== "Tab") return;
    const items = [...modal.querySelectorAll("button, a")];
    const i = items.indexOf(document.activeElement);
    e.preventDefault();
    items[(i + (e.shiftKey ? -1 : 1) + items.length) % items.length].focus();
  });

  // ---------- keyboard shortcuts ----------
  const typing = (el) => el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!modal.hidden) { e.preventDefault(); closeModal(); }
      return;
    }
    if (typing(e.target) || e.ctrlKey || e.metaKey) return;
    // e.code is the physical key, so Option+A on a Mac (which types "å") still works
    if (e.altKey && !e.shiftKey && PAGES[e.code]) { e.preventDefault(); location.href = typeof pageHref === "function" ? pageHref(PAGES[e.code]) : PAGES[e.code]; return; }
    if (!e.altKey && e.key === "?") { e.preventDefault(); modal.hidden ? openModal() : closeModal(); }
  });

  apply();
  sync();
})();
