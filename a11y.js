// Accessibility: the floating button and quick menu (bottom left of every page), the full
// settings on accessibility.html, and the keyboard shortcuts.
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
  const SIZES = [["smaller", "Smaller"], ["default", "Default"], ["larger", "Larger"], ["largest", "Largest"]];
  const PAGES = { Digit1: "./", Digit2: "portfolio", Digit3: "mission", Digit4: "services", Digit5: "book" };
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

  // ---------- floating button + quick menu ----------
  // the international accessibility figure, cut out of a solid disc (site.css colours the figure)
  const icon = `<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <circle cx="16" cy="16" r="15" fill="currentColor"/>
      <circle class="fig" cx="16" cy="8.6" r="1.2" fill="none" stroke-width="2.4"/>
      <path class="fig" d="M8.4 12.4 16 14l7.6-1.6M16 14v5.2l-3.4 6.6M16 19.2l3.4 6.6" fill="none" stroke-width="2.4" stroke-linejoin="miter"/>
    </svg>`;
  const wrap = document.createElement("div");
  wrap.className = "a11y";
  wrap.innerHTML = `
    <button class="a11y-btn" type="button" aria-expanded="false" aria-controls="a11y-panel" aria-label="Accessibility options">${icon}</button>
    <div class="a11y-panel a11y-controls" id="a11y-panel" role="dialog" aria-labelledby="a11y-panel-title" hidden>
      <div class="a11y-modal-head">
        <h2 id="a11y-panel-title">Accessibility</h2>
        <button class="a11y-close" type="button" aria-label="Close accessibility options">×</button>
      </div>
      <p class="a11y-label" id="a11y-size-label">Text size</p>
      <div class="a11y-sizes" role="group" aria-labelledby="a11y-size-label">
        ${SIZES.map(([v, l]) => `<button type="button" data-size="${v}" aria-pressed="false">${l}</button>`).join("")}
      </div>
      <ul class="a11y-list">
        ${TOGGLES.map(([k, l]) => `<li><button type="button" role="switch" aria-checked="false" data-toggle="${k}"><span class="a11y-name">${l}</span><span class="a11y-switch" aria-hidden="true"><span class="a11y-state">Off</span><i></i></span></button></li>`).join("")}
      </ul>
      <button class="a11y-reset" type="button">Reset all</button>
      <p class="a11y-panel-foot"><a href="accessibility">All settings, shortcuts and instructions</a></p>
      <p class="visually-hidden a11y-status" role="status" aria-live="polite"></p>
    </div>`;
  document.body.appendChild(wrap);
  const btn = wrap.querySelector(".a11y-btn");
  const panel = wrap.querySelector(".a11y-panel");
  const openPanel = (open) => {
    if (open) closeModal();
    panel.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    if (open) panel.querySelector("[data-size][aria-pressed='true']")?.focus();
  };
  btn.addEventListener("click", () => openPanel(panel.hidden));
  panel.querySelector(".a11y-close").addEventListener("click", () => { openPanel(false); btn.focus(); });
  document.addEventListener("pointerdown", (e) => { if (!panel.hidden && !wrap.contains(e.target)) openPanel(false); });

  // ---------- the switches (quick menu and accessibility.html work the same way) ----------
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
        <li><span><kbd>${alt}</kbd> + <kbd>A</kbd></span><span>Open or close the accessibility menu</span></li>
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
  const openModal = () => { lastFocus = document.activeElement; openPanel(false); modal.hidden = false; modal.querySelector(".a11y-close").focus(); };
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
      else if (!panel.hidden) { e.preventDefault(); openPanel(false); btn.focus(); }
      return;
    }
    if (typing(e.target) || e.ctrlKey || e.metaKey) return;
    // e.code is the physical key, so Option+A on a Mac (which types "å") still works
    if (e.altKey && !e.shiftKey && e.code === "KeyA") { e.preventDefault(); openPanel(panel.hidden); return; }
    if (e.altKey && !e.shiftKey && PAGES[e.code]) { e.preventDefault(); location.href = typeof pageHref === "function" ? pageHref(PAGES[e.code]) : PAGES[e.code]; return; }
    if (!e.altKey && e.key === "?") { e.preventDefault(); modal.hidden ? openModal() : closeModal(); }
  });

  apply();
  sync();
})();
