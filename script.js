// Hills & Pixels: the main site's script (the example sites have their own).
// Kept small on purpose: nothing runs while you scroll, and the only thing that
// follows the mouse is a button you're pointing at. It sets the footer year, the
// light/dark switch, the booking form, the random piece of work and the changing
// word on the home page (the word pauses when it can't be seen), and the bubbly buttons.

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

// ---------- HOME: A RANDOM PIECE OF WORK ----------
// Every visit shows a different website or logo next to the headline, picked from
// the copies in <template id="hero-picks"> in index.html (no extra downloads).
const heroPick = document.querySelector(".hero-pick .work-card");
const heroPool = document.getElementById("hero-picks");
if (heroPick && heroPool) {
  const pieces = heroPool.content.querySelectorAll(".work-card");
  if (pieces.length) {
    const piece = document.importNode(pieces[Math.floor(Math.random() * pieces.length)], true);
    piece.querySelector("img")?.setAttribute("fetchpriority", "high");
    heroPick.replaceWith(piece);
  }
}

// ---------- BUBBLY BUTTONS ----------
// With a mouse, a button swells a little and stretches toward the cursor, then wobbles
// back when the cursor leaves (the wobble is a CSS transition in styles.css). Each
// button only does anything while the cursor is on it, so the rest of the page is
// never touched.
if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
  const GROW = 0.04;            // how much it swells
  const REACH_X = 6, REACH_Y = 3; // px it stretches toward the cursor
  document.querySelectorAll(".btn, .theme-toggle").forEach((el) => {
    let box = null, frame = 0, last = null;
    const draw = () => {
      frame = 0;
      if (!box || !last) return;
      const nx = Math.max(-1, Math.min(1, ((last.clientX - box.left) / box.width) * 2 - 1)); // -1 left … 1 right
      const ny = Math.max(-1, Math.min(1, ((last.clientY - box.top) / box.height) * 2 - 1)); // -1 top … 1 bottom
      const sx = 1 + GROW + (REACH_X * Math.abs(nx)) / box.width;
      const sy = 1 + GROW + (REACH_Y * Math.abs(ny)) / box.height;
      el.style.transformOrigin = `${(50 - nx * 50).toFixed(1)}% ${(50 - ny * 50).toFixed(1)}%`; // the far side stays put
      el.style.transform = `scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
    };
    el.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse" || reduceMotion()) return;
      box = el.getBoundingClientRect(); // measured once, before it grows
      el.classList.add("is-bubbling");
    });
    el.addEventListener("pointermove", (e) => {
      if (!box) return;
      last = e;
      if (!frame) frame = requestAnimationFrame(draw); // at most once per frame
    });
    el.addEventListener("pointerleave", () => {
      if (!box) return;
      box = null; last = null;
      cancelAnimationFrame(frame); frame = 0;
      el.classList.remove("is-bubbling");
      el.style.transform = ""; // the CSS transition wobbles it back
    });
  });
}

// ---------- HOME: THE CHANGING WORD ----------
// Every 3 seconds the first word of the headline swings to the next one, in the next
// of 5 fonts (3 words and 5 fonts, so the pairings keep changing): the old word rolls
// up and away while the new one swings in from below. It sits on its own line, so
// nothing else on the page moves, and only transform and opacity are animated.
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

  const swing = () => {
    // tidy up anything left from the last change
    word.parentNode.querySelectorAll(".hero-word.leaving").forEach((el) => el.remove());
    word.getAnimations().forEach((a) => a.cancel());
    // the old word: a copy laid over the top that rolls up and fades away
    const leaving = word.cloneNode(true);
    leaving.classList.add("leaving");
    leaving.setAttribute("aria-hidden", "true");
    word.after(leaving);
    leaving.animate(
      [{ transform: "none", opacity: 1 }, { transform: "translateY(-45%) rotateX(75deg) scaleY(1.2)", opacity: 0 }],
      { duration: 550, easing: "cubic-bezier(.55, 0, .8, .4)", fill: "forwards" }
    );
    setTimeout(() => leaving.remove(), 600); // a timer, so a background tab can't leave it behind
    // the new word swings in from below
    n += 1;
    show(n);
    word.animate(
      [{ transform: "translateY(45%) rotateX(-75deg) scaleY(1.2)", opacity: 0 }, { transform: "none", opacity: 1 }],
      { duration: 750, delay: 120, easing: "cubic-bezier(.2, .8, .2, 1)", fill: "backwards" }
    );
  };

  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; }).observe(word);
  setInterval(() => { if (onScreen && !document.hidden && !reduceMotion()) swing(); }, EVERY);
  // fetch the other fonts once the page has loaded, so each change is instant
  addEventListener("load", () => {
    fonts.forEach((f) => document.fonts?.load(`${f.style || "normal"} ${f.weight} 100px ${f.family}`).catch(() => {}));
  }, { once: true });
}
