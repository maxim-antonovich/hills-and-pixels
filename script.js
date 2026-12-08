// Hills & Pixels: the main site's script (the example sites have their own).
// Kept tiny on purpose: it runs nothing while you scroll or move the mouse.
// It sets the footer year, the light/dark switch, the booking form, and the
// changing word in the home page headline (paused when it can't be seen).

// ---------- SITE SETTINGS ----------
// Web3Forms access key for the booking form. It is PUBLIC BY DESIGN: Web3Forms expects it
// to sit in the website's code, and all it can do is deliver form messages to your own inbox.
// It is not a password. To change it, make a new key at web3forms.com and paste it here.
const WEB3FORMS_ACCESS_KEY = "c2568fcd-ce91-485b-be5a-00adbe076d3f";

const root = document.documentElement;
// true when the device asks for less motion, or "Reduce motion" is on in the accessibility menu
const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches || root.classList.contains("a11y-motion");

const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

// ---------- OLD LINKS ----------
// Older links used index.html?go=contact or work.html?tab=design: take them to the right spot
const params = new URLSearchParams(location.search);
const goTo = params.get("tab") === "design" ? "logos" : params.get("go");
const goTarget = goTo && document.getElementById(goTo);
if (goTarget) {
  history.replaceState(null, "", location.pathname + "#" + goTo);
  goTarget.scrollIntoView();
}

// ---------- LIGHT / DARK SWITCH ----------
// It starts on the device's own setting until the visitor uses the switch; after that
// their choice is remembered. boot.js applies it before each page is drawn.
const themeToggle = document.querySelector(".theme-toggle");
if (themeToggle) {
  const sync = () => {
    const light = root.dataset.theme === "light";
    themeToggle.setAttribute("aria-pressed", String(light));
  };
  themeToggle.addEventListener("click", () => {
    if (root.dataset.theme === "light") delete root.dataset.theme;
    else root.dataset.theme = "light";
    try { localStorage.setItem("theme", root.dataset.theme || "dark"); } catch {}
    sync();
  });
  sync();
}

// ---------- BOOKING FORM ----------
const form = document.getElementById("booking");
const formStatus = form?.querySelector(".form-status");
form?.addEventListener("submit", async (e) => {
  e.preventDefault();
  // Every field the visitor filled in is sent as-is (name, email, about, service,
  // budget, availability, links). Add the subject and reply address on top.
  const data = new FormData(form);
  // spam bots tick every box, including the hidden one people never see: pretend it worked
  if (data.get("botcheck")) { form.reset(); formStatus.textContent = "Thanks! I'll reply within 48 hours to set up your call."; return; }
  data.delete("botcheck");
  data.set("access_key", WEB3FORMS_ACCESS_KEY);
  data.set("subject", `New consultation request from ${data.get("name")}`);
  data.set("replyto", data.get("email")); // "Reply" in your inbox goes to the visitor

  formStatus.textContent = "Sending…";
  try {
    const res = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      body: data, // form data, not JSON: this is the format Web3Forms documents for the spam check
      headers: { Accept: "application/json" },
    });
    const result = await res.json();
    if (!res.ok || !result.success) throw new Error(result.message);
    form.reset();
    formStatus.textContent = "Thanks! I'll reply within 48 hours to set up your call.";
  } catch {
    formStatus.textContent = "Something went wrong. Please email me at maxim.antonovich@icloud.com.";
  }
});

// ---------- HOME: THE CHANGING WORD ----------
// Every 3 seconds the first word of the headline fades to the next one, in the next
// of 5 fonts (3 words and 5 fonts, so the pairings keep changing). It sits on its own
// line, so nothing else on the page moves.
const word = document.querySelector(".hero-word");
if (word) {
  const words = ["Websites", "Graphics", "Designs"]; // add "Videos" back here to bring it back
  // EDIT: the fonts are stored in fonts/ and listed at the top of styles.css. size scales a
  // font that looks smaller or bigger than the rest, without changing the line height
  const fonts = [
    { family: '"Space Grotesk"', weight: 700 },                                        // the site's own font
    { family: '"Instrument Serif"', weight: 400, style: "italic", size: 1.12, spacing: "-.01em" }, // elegant, slightly cursive
    { family: '"Fraunces"', weight: 600, style: "italic", spacing: "-.02em", fvs: '"SOFT" 100, "WONK" 1' }, // soft, curly italic
    { family: '"Bricolage Grotesque"', weight: 800, stretch: "75%" },                  // condensed and quirky
    { family: '"Playfair Display"', weight: 700, style: "italic", spacing: "-.015em" }, // high-contrast, editorial
  ];
  const EVERY = 3000; // ms between changes
  let n = 0, onScreen = true;

  const show = (i) => {
    const f = fonts[i % fonts.length];
    const size = f.size || 1;
    word.textContent = words[i % words.length];
    Object.assign(word.style, {
      fontFamily: `${f.family}, var(--sans)`,
      fontWeight: f.weight,
      fontStyle: f.style || "normal",
      fontStretch: f.stretch || "normal",
      fontSize: `${size}em`,
      lineHeight: (1 / size).toFixed(3), // keeps the line the same height
      letterSpacing: f.spacing || "",
      fontVariationSettings: f.fvs || "normal",
    });
  };

  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; }).observe(word);
  setInterval(() => {
    if (!onScreen || document.hidden || reduceMotion()) return;
    n += 1;
    word.classList.add("is-hidden");          // fade out...
    setTimeout(() => { show(n); word.classList.remove("is-hidden"); }, 200); // ...change, fade back in
  }, EVERY);
  // fetch the other fonts once the page has loaded, so each change is instant
  addEventListener("load", () => {
    fonts.forEach((f) => document.fonts?.load(`${f.style || "normal"} ${f.weight} 100px ${f.family}`).catch(() => {}));
  }, { once: true });
}
