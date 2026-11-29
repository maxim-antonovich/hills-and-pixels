// EDIT: your email — used as a fallback if the form service isn't set up yet
const MY_EMAIL = "maxim.antonovich@icloud.com";

document.getElementById("year").textContent = new Date().getFullYear();

// Always open at the top on load/refresh, even if the URL ends in #work etc.
// The exception: links from other pages use ?go=section (e.g. ?go=contact)
const goTo = new URLSearchParams(location.search).get("go");
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
if (location.hash || goTo) history.replaceState(null, "", location.pathname + (goTo ? "" : location.search));
window.scrollTo(0, 0);
window.addEventListener("load", () => {
  const target = goTo && document.getElementById(goTo);
  if (target) target.scrollIntoView(); else window.scrollTo(0, 0);
});

// Portfolio tabs: show the 3 cards for the chosen category
const viewMore = document.querySelector(".view-more");
const showCategory = (btn, animate) => {
  document.querySelectorAll(".filter").forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
  const f = btn.dataset.filter;
  viewMore.href = btn.dataset.more || "#";
  let i = 0;
  document.querySelectorAll(".grid .card").forEach((card) => {
    card.hidden = !card.dataset.type.split(" ").includes(f);
    if (!animate) return;
    card.classList.remove("pop", "reveal");
    if (!card.hidden) {
      void card.offsetWidth; // restart the animation
      card.style.setProperty("--d", `${i++ * 0.07}s`);
      card.classList.add("pop");
    }
  });
  // replay the little entrance on the "View more" link too
  if (animate) { viewMore.classList.remove("pop"); void viewMore.offsetWidth; viewMore.classList.add("pop"); }
};
if (viewMore) { // home page only; the work page has its own tabs (work.js)
  document.querySelectorAll(".filter").forEach((btn) => {
    btn.addEventListener("click", () => showCategory(btn, true));
  });
  showCategory(document.querySelector(".filter.active"), false);
}

// Booking form
const form = document.getElementById("booking");
const status = form?.querySelector(".form-status");

form?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = new FormData(form);

  // Not connected to Formspree yet → open the visitor's email app instead
  if (form.action.includes("YOUR_FORM_ID")) {
    const body = [...data.entries()].map(([k, v]) => `${k}: ${v}`).join("\n");
    window.location.href =
      `mailto:${MY_EMAIL}?subject=${encodeURIComponent("Website call request — " + data.get("name"))}` +
      `&body=${encodeURIComponent(body)}`;
    return;
  }

  status.textContent = "Sending…";
  try {
    const res = await fetch(form.action, {
      method: "POST",
      body: data,
      headers: { Accept: "application/json" },
    });
    if (!res.ok) throw new Error();
    form.reset();
    status.textContent = "Thanks! I'll email you within 48 hours to book your call.";
  } catch {
    status.textContent = `Something went wrong — please email me directly at ${MY_EMAIL}.`;
  }
});

// ---------- MOTION ----------
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Scroll reveal, with a slight stagger inside each group
const groups = [
  ".section h2", ".section-head .filters", ".grid .card", ".split > div",
  ".timeline li", ".steps .step", ".services-intro", ".service", ".services-cta",
  ".contact-intro > *", ".form > *",
];
const observer = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) {
      const el = e.target;
      el.classList.add("in");
      observer.unobserve(el);
      // once revealed, drop the reveal classes so hover transitions aren't overridden
      setTimeout(() => el.classList.remove("reveal", "in"), 1600);
    }
  });
}, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

if (!reduceMotion) {
  groups.forEach((sel) => {
    document.querySelectorAll(sel).forEach((el, i) => {
      el.classList.add("reveal");
      el.style.setProperty("--d", `${Math.min(i, 6) * 0.08}s`);
      observer.observe(el);
    });
  });
}

// Compact nav on scroll
const nav = document.querySelector(".nav");
let ticking = false;
window.addEventListener("scroll", () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    nav.classList.toggle("scrolled", scrollY > 20);
    ticking = false;
  });
}, { passive: true });

// Portfolio hover panel: copy each card's title, subtitle and link into it,
// above the longer description written in the HTML
document.querySelectorAll(".grid .card").forEach((card) => {
  const desc = card.querySelector(".card-desc");
  if (!desc) return;
  const title = document.createElement("span");
  title.className = "desc-title";
  title.textContent = card.querySelector(".card-body h3")?.textContent || "";
  const meta = document.createElement("span");
  meta.className = "desc-meta";
  meta.textContent = card.querySelector(".card-body p")?.textContent || "";
  desc.prepend(title, meta);
  const link = card.querySelector(".card-body .card-link");
  if (link) {
    const copy = link.cloneNode(true);
    copy.className = "desc-link";
    desc.append(document.createElement("br"), copy);
  }
});

// Background gradient: drifts sideways and turns a little as you scroll
const bgGrad = document.querySelector(".bg-grad");
if (bgGrad && !reduceMotion) {
  let cur = 0, target = 0, gRaf = null;
  const draw = () => {
    gRaf = null;
    cur += (target - cur) * 0.08; // eased, so it lags softly behind the scroll
    if (Math.abs(target - cur) < 0.0005) cur = target; else gRaf = requestAnimationFrame(draw);
    const x = Math.sin(cur * Math.PI * 2) * 5; // % side to side, there and back
    const y = cur * -8;                        // % upward over the whole page
    const r = cur * 12;                        // degrees of turn
    bgGrad.style.transform = `translate3d(${x.toFixed(2)}%, ${y.toFixed(2)}%, 0) rotate(${r.toFixed(2)}deg)`;
  };
  const update = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    target = max > 0 ? Math.min(scrollY / max, 1) : 0;
    if (!gRaf) gRaf = requestAnimationFrame(draw);
  };
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
}

// Tiles (portfolio cards, steps, services): the liquid-glass highlight follows
// the cursor, and the faint red/cyan fringe around the box's edge (chromatic
// aberration) leans toward it, a little stronger near the edges
const finePointer = matchMedia("(hover: hover)").matches;
const CA_MIN = 0.6, CA_MAX = 1.4; // px of colour split at the centre / at the edge
const clampHalf = (v) => Math.max(-0.5, Math.min(0.5, v));
const aberration = (x, y) => {  // x, y: -0.5 … 0.5 from the tile's centre
  const d = Math.min(Math.hypot(x, y) * 2, 1);
  const a = d < 0.04 ? 0 : Math.atan2(y, x);
  const m = CA_MIN + (CA_MAX - CA_MIN) * d;
  return [Math.cos(a) * m, Math.sin(a) * m];
};
const setGlass = (el, x, y) => {
  el.style.setProperty("--mx", `${((clampHalf(x) + 0.5) * 100).toFixed(1)}%`);
  el.style.setProperty("--my", `${((clampHalf(y) + 0.5) * 100).toFixed(1)}%`);
};

if (finePointer) {
  document.querySelectorAll(".step, .service").forEach((tile) => {
    tile.addEventListener("pointermove", (e) => {
      const r = tile.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      const [cx, cy] = aberration(clampHalf(x), clampHalf(y));
      setGlass(tile, x, y);
      tile.style.setProperty("--cax", `${cx.toFixed(2)}px`);
      tile.style.setProperty("--cay", `${cy.toFixed(2)}px`);
    });
  });
}

// Portfolio: focus the hovered card, blur the rest, and let it drift + tilt
// slowly toward the cursor (mouse/trackpad only)
const grid = document.querySelector(".grid");
if (grid && !reduceMotion && finePointer) {
  const MOVE = 6;   // max px the card drifts toward the cursor
  const TILT = 5;   // max degrees of perspective tilt
  const EASE = 0.06; // lower = slower, more delayed follow
  const state = new Map();
  let raf = null, unfocusTimer = null;

  const tick = () => {
    raf = null;
    let moving = false;
    state.forEach(({ cur, tgt }, card) => {
      for (const k in cur) {
        const d = tgt[k] - cur[k];
        if (Math.abs(d) > 0.01) { cur[k] += d * EASE; moving = true; } else cur[k] = tgt[k];
      }
      card.style.setProperty("--tx", `${cur.tx}px`);
      card.style.setProperty("--ty", `${cur.ty}px`);
      card.style.setProperty("--rx", `${cur.rx}deg`);
      card.style.setProperty("--ry", `${cur.ry}deg`);
      card.style.setProperty("--cax", `${cur.cx.toFixed(2)}px`);
      card.style.setProperty("--cay", `${cur.cy.toFixed(2)}px`);
    });
    if (moving) raf = requestAnimationFrame(tick);
  };
  const run = () => { if (!raf) raf = requestAnimationFrame(tick); };

  document.querySelectorAll(".grid .card").forEach((card) => {
    const rest = () => ({ tx: 0, ty: 0, rx: 0, ry: 0, cx: CA_MIN, cy: 0 });
    const s = { cur: rest(), tgt: rest() };
    state.set(card, s);

    card.addEventListener("pointerenter", () => {
      clearTimeout(unfocusTimer);
      card.classList.add("active");
      grid.classList.add("focusing");
    });
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;  // -0.5 … 0.5
      const y = (e.clientY - r.top) / r.height - 0.5;
      s.tgt.tx = x * MOVE * 2;
      s.tgt.ty = y * MOVE * 2;
      s.tgt.rx = -y * TILT * 2;
      s.tgt.ry = x * TILT * 2;
      [s.tgt.cx, s.tgt.cy] = aberration(clampHalf(x), clampHalf(y));
      setGlass(card, x, y);
      run();
    });
    card.addEventListener("pointerleave", () => {
      card.classList.remove("active");
      Object.assign(s.tgt, rest());
      run();
      // short delay so moving between cards doesn't flash everything sharp
      unfocusTimer = setTimeout(() => grid.classList.remove("focusing"), 120);
    });
  });
}

// Buttons: when the cursor comes near, they swell like a bubble and stretch a
// few px toward it. They never move or tilt: they only scale left/right and
// up/down, then wobble gently back when it leaves (mouse/trackpad only)
if (!reduceMotion && matchMedia("(hover: hover) and (pointer: fine)").matches) {
  const RANGE = 30;    // px around a button where it starts reaching for the cursor
  const GROW = 0.035;  // how much it swells while the cursor is on it
  const REACH_X = 5;   // px it stretches toward the cursor, left or right
  const REACH_Y = 3;   // px it stretches toward the cursor, up or down
  const SPRING = 0.18, DAMP = 0.7; // lower damping = more wobble

  const magnets = [...document.querySelectorAll(".btn, .nav-cta, .filter, .view-more, .theme-toggle")].map((el) => {
    el.classList.add("magnetic");
    // sx/sy: current scale, vx/vy: its speed, ox/oy: the side it stretches from (%)
    const m = { el, sx: 1, sy: 1, vx: 0, vy: 0, ox: 50, oy: 50, down: false };
    el.addEventListener("pointerdown", () => { m.down = true; kick(); });
    return m;
  });
  let px = -1e5, py = -1e5, raf = null;
  const clamp1 = (v) => Math.max(-1, Math.min(1, v));

  const frame = () => {
    raf = null;
    let busy = false;
    for (const m of magnets) {
      const r = m.el.getBoundingClientRect();
      if (!r.width) continue; // hidden
      const w = m.el.offsetWidth, h = m.el.offsetHeight;
      // undo our own scaling to find where the button really sits
      const left = r.left - (m.ox / 100) * w * (1 - m.sx);
      const top = r.top - (m.oy / 100) * h * (1 - m.sy);
      const dx = px - (left + w / 2), dy = py - (top + h / 2);
      const gap = Math.hypot(Math.max(Math.abs(dx) - w / 2, 0), Math.max(Math.abs(dy) - h / 2, 0));
      const f = Math.max(0, 1 - gap / RANGE); // 1 on the button → 0 at the edge of the range
      const nx = clamp1(dx / (w / 2)), ny = clamp1(dy / (h / 2)); // which side the cursor is on

      const base = m.down ? 0.96 : 1 + GROW * (gap === 0 ? 1 : f * 0.4);
      const tsx = base + (REACH_X * Math.abs(nx) * f) / w;
      const tsy = base + (REACH_Y * Math.abs(ny) * f) / h;
      // anchor the far side, so the near side reaches out toward the cursor
      const tox = 50 - nx * 50 * f, toy = 50 - ny * 50 * f;

      m.vx = (m.vx + (tsx - m.sx) * SPRING) * DAMP; m.sx += m.vx;
      m.vy = (m.vy + (tsy - m.sy) * SPRING) * DAMP; m.sy += m.vy;
      m.ox += (tox - m.ox) * 0.2;
      m.oy += (toy - m.oy) * 0.2;

      const still = Math.abs(tsx - m.sx) < 0.0005 && Math.abs(tsy - m.sy) < 0.0005 &&
                    Math.abs(m.vx) < 0.0005 && Math.abs(m.vy) < 0.0005 &&
                    Math.abs(tox - m.ox) < 0.1 && Math.abs(toy - m.oy) < 0.1;
      if (still) { m.sx = tsx; m.sy = tsy; m.ox = tox; m.oy = toy; m.vx = m.vy = 0; } else busy = true;

      if (m.sx === 1 && m.sy === 1) { m.el.style.transform = "none"; continue; }
      m.el.style.transformOrigin = `${m.ox.toFixed(1)}% ${m.oy.toFixed(1)}%`;
      m.el.style.transform = `scale(${m.sx.toFixed(4)}, ${m.sy.toFixed(4)})`;
    }
    if (busy) raf = requestAnimationFrame(frame);
  };
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  window.addEventListener("pointermove", (e) => { px = e.clientX; py = e.clientY; kick(); }, { passive: true });
  window.addEventListener("scroll", kick, { passive: true });
  window.addEventListener("pointerup", () => { magnets.forEach((m) => (m.down = false)); kick(); });
  window.addEventListener("pointercancel", () => { magnets.forEach((m) => (m.down = false)); kick(); });
  document.documentElement.addEventListener("pointerleave", () => { px = py = -1e5; kick(); });
}

// Hero: every 3s flip the first word to the next discipline, in the next of
// 5 related fonts. 4 words and 5 fonts, so the pairings keep changing.
const flip = document.querySelector(".flip");
if (flip && !reduceMotion) {
  const word = flip.querySelector(".flip-word");
  const words = ["Websites", "Artwork", "Videos", "Designs"];
  // EDIT: the fonts are loaded in index.html. size scales a font that looks
  // smaller or bigger than the rest, without changing the line height
  const fonts = [
    { family: '"Space Grotesk"', weight: 700 },                                        // the site's own font
    { family: '"Instrument Serif"', weight: 400, style: "italic", size: 1.12, spacing: "-.01em" }, // elegant, slightly cursive
    { family: '"Fraunces"', weight: 600, style: "italic", spacing: "-.02em",
      fvs: '"SOFT" 100, "WONK" 1' },                                                   // soft, curly italic
    { family: '"Bricolage Grotesque"', weight: 800, stretch: "75%" },                  // condensed and quirky
    { family: '"Playfair Display"', weight: 700, style: "italic", spacing: "-.015em" }, // high-contrast, editorial
  ];
  let w = 0, fi = 0;

  const setFont = (f) => {
    const size = f.size || 1;
    word.style.fontFamily = `${f.family}, var(--sans)`;
    word.style.fontWeight = f.weight;
    word.style.fontStyle = f.style || "normal";
    word.style.fontStretch = f.stretch || "normal";
    word.style.fontSize = `${size}em`;
    word.style.lineHeight = (1 / size).toFixed(3); // keeps the line the same height
    word.style.letterSpacing = f.spacing || "";
    word.style.fontVariationSettings = f.fvs || "normal";
    word.style.setProperty("--slant", f.style === "italic" ? ".05em" : "0em"); // room for the slant
  };

  // keep the rest of the line sliding smoothly as the word changes length.
  // Measures the space the word takes up in the line (its padding is cancelled
  // out by its negative margins, see .flip-word in styles.css)
  const fit = () => {
    const cs = getComputedStyle(word);
    const width = word.offsetWidth + parseFloat(cs.marginLeft) + parseFloat(cs.marginRight);
    flip.style.width = `${width}px`;
  };
  document.fonts.ready.then(fit);
  document.fonts.addEventListener("loadingdone", fit);
  window.addEventListener("resize", fit);
  // fetch all five fonts up front, so the first swap to each isn't blank or jumpy
  fonts.forEach((f) => document.fonts.load(`${f.style || "normal"} ${f.weight} 100px ${f.family}`).catch(() => {}));

  // The old and new words overlap: the old one rolls up and blurs away while
  // the new one rolls in from below and sharpens. The blur plus a slight
  // vertical stretch reads as motion blur. Meanwhile the width eases (CSS) so
  // "that" glides to fit, and the line below never moves.
  const BLUR = "10px";
  setInterval(() => {
    const leaving = word.cloneNode(true);
    leaving.classList.add("leaving");
    flip.appendChild(leaving);
    leaving.animate(
      [
        { transform: "none", opacity: 1, filter: "blur(0px)" },
        { transform: "translateY(-45%) rotateX(75deg) scaleY(1.2)", opacity: 0, filter: `blur(${BLUR})` },
      ],
      { duration: 550, easing: "cubic-bezier(.55, 0, .8, .4)", fill: "forwards" }
    ).finished.then(() => leaving.remove());

    w = (w + 1) % words.length;
    fi = (fi + 1) % fonts.length;
    word.textContent = words[w];
    setFont(fonts[fi]);
    fit();
    word.animate(
      [
        { transform: "translateY(45%) rotateX(-75deg) scaleY(1.2)", opacity: 0, filter: `blur(${BLUR})` },
        { transform: "none", opacity: 1, filter: "blur(0px)" },
      ],
      { duration: 750, delay: 120, easing: "cubic-bezier(.2, .8, .2, 1)", fill: "backwards" }
    );
  }, 3000);
}

// Ripple on button click
document.querySelectorAll(".btn, .nav-cta").forEach((btn) => {
  btn.addEventListener("pointerdown", (e) => {
    if (reduceMotion) return;
    const r = btn.getBoundingClientRect();
    const dot = document.createElement("span");
    dot.className = "ripple";
    dot.style.left = `${e.clientX - r.left}px`;
    dot.style.top = `${e.clientY - r.top}px`;
    btn.appendChild(dot);
    dot.addEventListener("animationend", () => dot.remove());
  });
});

// Light / dark switch. Dark is the default; the choice is remembered, and the
// <script> in index.html's <head> applies it before the page paints.
const themeToggle = document.querySelector(".theme-toggle");
if (themeToggle) {
  const root = document.documentElement;
  const sync = () => themeToggle.setAttribute("aria-pressed", String(root.dataset.theme === "light"));
  themeToggle.addEventListener("click", () => {
    const apply = () => {
      if (root.dataset.theme === "light") delete root.dataset.theme;
      else root.dataset.theme = "light";
      try { localStorage.setItem("theme", root.dataset.theme || "dark"); } catch {}
      sync();
    };
    // soft cross-fade between themes where the browser supports it
    if (document.startViewTransition && !reduceMotion) document.startViewTransition(apply);
    else apply();
  });
  sync();
}

// "Hover to view more" over the portfolio: appears for a few seconds the first
// time the cards scroll into view, and leaves as soon as someone hovers a card
const hint = document.querySelector(".hover-hint");
if (hint && grid) {
  const SHOW_FOR = 3500; // ms
  if (!matchMedia("(hover: hover)").matches) hint.querySelector(".hint-text").textContent = "Tap to view more";
  let done = false, timer = null;
  const hide = () => { done = true; clearTimeout(timer); hint.classList.remove("show"); };
  const seen = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    seen.disconnect();
    // short wait so the cards have finished sliding in first
    setTimeout(() => {
      if (done) return;
      hint.classList.add("show");
      timer = setTimeout(hide, SHOW_FOR);
    }, 700);
  }, { threshold: 0.5 });
  seen.observe(grid);
  grid.querySelectorAll(".card").forEach((card) => card.addEventListener("pointerenter", hide));
}

// Page transitions: fade the current page out before opening another one
// (the fade-in on arrival is in styles.css)
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[href]");
  if (!a || reduceMotion || e.defaultPrevented || e.button !== 0) return;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === "_blank" || a.hasAttribute("download")) return;
  const url = new URL(a.href, location.href);
  // only links to a different page of this site
  if (url.protocol !== location.protocol || url.host !== location.host) return;
  if (!url.pathname.endsWith(".html") || url.pathname === location.pathname) return;
  e.preventDefault();
  document.body.classList.add("page-leaving");
  setTimeout(() => { location.href = url.href; }, 320);
});
// coming back with the browser's Back button: make the page visible again
window.addEventListener("pageshow", () => {
  document.body.classList.remove("page-leaving");
});
