// ---------- SITE SETTINGS ----------
// Web3Forms access key for the booking form. It is PUBLIC BY DESIGN: Web3Forms expects it
// to sit in the website's code, and all it can do is deliver form messages to your own inbox.
// It is not a password. To change it, make a new key at web3forms.com and paste it here.
const WEB3FORMS_ACCESS_KEY = "c2568fcd-ce91-485b-be5a-00adbe076d3f";

document.getElementById("year").textContent = new Date().getFullYear();

// Always start fresh on load/refresh, even if the URL ends in #work etc.
// The exception: links from other pages use ?go=section (e.g. ?go=contact)
const params = new URLSearchParams(location.search);
const goTo = params.get("go");
params.delete("go"); // keep anything else, like ?tab=web for the Portfolio page
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
if (location.hash || goTo) history.replaceState(null, "", location.pathname + (params.toString() ? `?${params}` : ""));

// Each page remembers how far the reader had scrolled. Going Back returns them to
// that spot instead of the top (a normal visit or a refresh still starts at the top).
const pageKey = "scroll:" + location.pathname + location.search;
const cameBack = performance.getEntriesByType?.("navigation")[0]?.type === "back_forward";
let savedY = NaN;
try { savedY = Number(sessionStorage.getItem(pageKey)); } catch (e) {}
// The homepage opens a little way down, so the whole first screen of text is in view.
// Change HOME_START to open higher or lower. Other pages open at the very top.
const HOME_START = 100;
const startY = () => {
  const first = document.querySelector(".hero .eyebrow"); // only the homepage has this
  if (!first) return 0;
  // never so far that the first line slides under the top bar (it's taller on phones)
  const room = first.getBoundingClientRect().top + scrollY - document.querySelector(".nav").offsetHeight - 16;
  return Math.round(Math.max(0, Math.min(HOME_START, room)));
};
const openAtStart = () => window.scrollTo({ top: startY(), behavior: "instant" });
const returning = cameBack && Number.isFinite(savedY) && savedY > startY() && !goTo;
if (!returning) openAtStart();
addEventListener("pagehide", () => {
  try { sessionStorage.setItem(pageKey, String(scrollY)); } catch (e) {}
});
// The page can still be growing as pictures and the featured cards load, so keep
// nudging it to the saved spot until it's reached, or until the reader scrolls themselves
const restoreScroll = (y) => {
  let tries = 0, done = false;
  const stop = () => { done = true; };
  ["wheel", "touchstart", "keydown", "mousedown"].forEach((t) => addEventListener(t, stop, { once: true, passive: true }));
  const step = () => {
    if (done || tries++ > 15) return;
    window.scrollTo({ top: y, behavior: "instant" });
    if (Math.abs(scrollY - y) > 2) setTimeout(step, 100);
  };
  step();
};
window.addEventListener("load", () => {
  const target = goTo && document.getElementById(goTo);
  if (target) target.scrollIntoView();
  else if (returning) restoreScroll(savedY);
  else openAtStart();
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

  // Clicking a card's picture opens the matching page: websites go to Examples,
  // videos and design open that tab of the Portfolio. It uses the same
  // address as each tab's "View more" link (data-more on the tab buttons)
  const moreFor = {};
  document.querySelectorAll(".filter[data-filter]").forEach((b) => (moreFor[b.dataset.filter] = b.dataset.more));
  const names = { video: "videos", design: "design work" };
  document.querySelectorAll(".grid .card").forEach((card) => {
    const type = card.dataset.type.split(" ").find((t) => t !== "fav");
    const media = card.querySelector(":scope > .thumb, :scope > img");
    if (!moreFor[type] || !media) return;
    const link = document.createElement("a");
    link.className = "card-media";
    link.href = moreFor[type];
    link.setAttribute("aria-label", type === "web" ? "See all website examples" : `See more ${names[type] || "work"} in my portfolio`);
    media.replaceWith(link);
    link.append(media);
  });
}

// The home page reads work.html once, for both the featured stack and Selected work.
// Browsers won't let a page read other files when it's opened straight from your
// computer, so this only works once the site is online.
let workPage = null;
const getWorkPage = () => {
  if (!workPage) {
    workPage = location.protocol === "file:" ? Promise.resolve(null) :
      fetch("work.html")
        .then((res) => (res.ok ? res.text() : null))
        .then((html) => (html ? new DOMParser().parseFromString(html, "text/html") : null))
        .catch(() => null);
  }
  return workPage;
};

// Selected work: a new random set on every load, taken from the Work page like the
// featured stack. Each tab gets 3 pieces, and Favourites shows two websites and a logo.
// The cards written in index.html stay if the Work page can't be read (for
// example when the file is opened straight from your computer).
const shuffleSelectedWork = async () => {
  const doc = await getWorkPage();
  if (!doc) return;

  const tilesFor = (topic, poolId) => [
    ...doc.querySelectorAll(`.mosaic[data-topic="${topic}"] .tile`),
    ...(doc.getElementById(poolId)?.content.querySelectorAll(".tile") || []),
  ];
  const kinds = {
    web: { tiles: tilesFor("web"), picture: ".ex-preview" },
    design: { tiles: tilesFor("design", "logo-pool"), picture: "img", link: ["work.html?tab=design&go=work", "See all logos"] },
  };
  const text = (t, sel) => t.querySelector(sel)?.textContent.trim() || "";

  Object.entries(kinds).forEach(([type, kind]) => {
    const cards = [...document.querySelectorAll(".grid .card")].filter((c) => c.dataset.type.split(" ").includes(type));
    const pool = kind.tiles.filter((t) => t.querySelector(`.tile-media ${kind.picture}`));
    if (pool.length < cards.length) return;
    for (let i = pool.length - 1; i > 0; i--) {
      const k = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[k]] = [pool[k], pool[i]];
    }
    cards.forEach((card, i) => {
      const tile = pool[i];
      const picture = document.importNode(tile.querySelector(`.tile-media ${kind.picture}`), true);
      let media = picture;
      if (type === "web") picture.classList.add("thumb");
      if (type === "design") {
        picture.className = "logo-img";
        picture.style.setProperty("--logo-bg", tile.style.getPropertyValue("--logo-bg"));
      }
      card.querySelector(".card-media > *, :scope > .thumb, :scope > img").replaceWith(media);

      const [href, label] = kind.link ||
        [tile.querySelector(".desc-link").getAttribute("href"), "View example"];
      const desc = card.querySelector(".card-desc");
      desc.firstChild.textContent = `${text(tile, ".tile-more p")} `;
      const button = desc.querySelector(".desc-btn") || desc.appendChild(Object.assign(document.createElement("a"), { className: "desc-btn" }));
      button.setAttribute("href", href);
      button.textContent = label;

      const body = card.querySelector(".card-body");
      body.querySelector("h3").textContent = text(tile, ".tile-label h3");
      body.querySelector("p").textContent = text(tile, ".tile-meta");
      const link = body.querySelector(".card-link") || body.appendChild(Object.assign(document.createElement("a"), { className: "card-link" }));
      link.setAttribute("href", href);
      link.textContent = `${label} →`;

      const favourite = i === 0 || (type === "web" && i === 1); // two websites and a logo
      card.dataset.type = favourite ? `${type} fav` : type;
    });
  });
  // show the right cards for whichever tab is open by now
  showCategory(document.querySelector(".filter.active"), false);
};
if (viewMore) shuffleSelectedWork();

// Booking form
const form = document.getElementById("booking");
const status = form?.querySelector(".form-status");

form?.addEventListener("submit", async (e) => {
  e.preventDefault();

  // Every field the visitor filled in is sent as-is (name, email, about, service,
  // budget, availability, links). Add the subject and reply address on top.
  const data = new FormData(form);
  // spam bots tick every box, including the hidden one people never see: pretend it worked
  if (data.get("botcheck")) { form.reset(); status.textContent = "Thanks! I'll reply within 48 hours to set up your call."; return; }
  data.delete("botcheck");
  data.set("access_key", WEB3FORMS_ACCESS_KEY);
  data.set("subject", `New consultation request from ${data.get("name")}`);
  data.set("replyto", data.get("email")); // "Reply" in your inbox goes to the visitor

  // the button stays off until the message has gone, so a double click can't send it twice
  const sendBtn = form.querySelector('button[type="submit"]');
  sendBtn.disabled = true;
  status.textContent = "Sending…";
  try {
    const res = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      body: data, // form data, not JSON: this is the format Web3Forms documents for the spam check
      headers: { Accept: "application/json" },
    });
    const result = await res.json();
    if (!res.ok || !result.success) throw new Error(result.message);
    form.reset();
    status.textContent = "Thanks! I'll reply within 48 hours to set up your call.";
  } catch {
    status.textContent = "Something went wrong. Please email me at maxim.antonovich@icloud.com.";
  } finally {
    sendBtn.disabled = false;
  }
});

// ---------- MOTION ----------
// true when the device asks for less motion, or the visitor turns on "Reduce motion" in the
// accessibility menu. Read live, so the menu switch applies straight away.
const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
Object.defineProperty(globalThis, "reduceMotion", {
  get: () => motionQuery.matches || document.documentElement.classList.contains("a11y-motion"),
  configurable: true,
});

// Tiles (portfolio cards, steps, services): the liquid-glass highlight follows
// the cursor
const finePointer = matchMedia("(hover: hover)").matches;
const clampHalf = (v) => Math.max(-0.5, Math.min(0.5, v));
// run a mouse-move handler at most once per drawn frame
const onFrame = (fn) => {
  let raf = 0, last = null;
  return (e) => { last = e; if (!raf) raf = requestAnimationFrame(() => { raf = 0; fn(last); }); };
};
const setGlass = (el, x, y) => {
  el.style.setProperty("--mx", `${((clampHalf(x) + 0.5) * 100).toFixed(1)}%`);
  el.style.setProperty("--my", `${((clampHalf(y) + 0.5) * 100).toFixed(1)}%`);
};

if (finePointer) {
  document.querySelectorAll(".step, .service").forEach((tile) => {
    tile.addEventListener("pointermove", onFrame((e) => {
      const r = tile.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      setGlass(tile, x, y);
    }));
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
      card.style.transform = !cur.tx && !cur.ty && !cur.rx && !cur.ry ? "" :
        `perspective(900px) translate(${cur.tx.toFixed(2)}px, ${cur.ty.toFixed(2)}px) ` +
        `rotateX(${cur.rx.toFixed(2)}deg) rotateY(${cur.ry.toFixed(2)}deg)`;
    });
    if (moving) raf = requestAnimationFrame(tick);
  };
  const run = () => { if (!raf) raf = requestAnimationFrame(tick); };

  document.querySelectorAll(".grid .card").forEach((card) => {
    const rest = () => ({ tx: 0, ty: 0, rx: 0, ry: 0 });
    const s = { cur: rest(), tgt: rest() };
    state.set(card, s);

    card.addEventListener("pointerenter", () => {
      clearTimeout(unfocusTimer);
      card.classList.add("active");
      grid.classList.add("focusing");
    });
    card.addEventListener("pointermove", onFrame((e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;  // -0.5 … 0.5
      const y = (e.clientY - r.top) / r.height - 0.5;
      s.tgt.tx = x * MOVE * 2;
      s.tgt.ty = y * MOVE * 2;
      s.tgt.rx = -y * TILT * 2;
      s.tgt.ry = x * TILT * 2;
      setGlass(card, x, y);
      run();
    }));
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

  const magnets = [...document.querySelectorAll(".btn, .nav-cta, .nav-home, .filter, .view-more, .theme-toggle, .stack-arrow")].map((el) => {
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
    // read every button's position first, then move them, so the browser
    // doesn't have to redo the layout between each one
    const rects = magnets.map((m) => m.el.getBoundingClientRect());
    const sizes = magnets.map((m) => [m.el.offsetWidth, m.el.offsetHeight]);
    magnets.forEach((m, i) => {
      const r = rects[i];
      if (!r.width) return; // hidden
      // far away and already at rest: nothing to do
      if (m.sx === 1 && m.sy === 1 && !m.vx && !m.vy && !m.down &&
          (px < r.left - RANGE || px > r.right + RANGE || py < r.top - RANGE || py > r.bottom + RANGE)) return;
      const [w, h] = sizes[i];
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

      const t = m.sx === 1 && m.sy === 1 ? "none" : `scale(${m.sx.toFixed(4)}, ${m.sy.toFixed(4)})`;
      const o = `${m.ox.toFixed(1)}% ${m.oy.toFixed(1)}%`;
      if (t !== m.t) { m.el.style.transform = t; m.t = t; }
      if (t !== "none" && o !== m.o) { m.el.style.transformOrigin = o; m.o = o; }
    });
    if (busy) raf = requestAnimationFrame(frame);
  };
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  window.addEventListener("pointermove", (e) => { px = e.clientX; py = e.clientY; kick(); }, { passive: true });
  // scrolling slides buttons under a still cursor (no need when the cursor is off the page)
  window.addEventListener("scroll", () => { if (px > -1e4) kick(); }, { passive: true });
  window.addEventListener("pointerup", () => { magnets.forEach((m) => (m.down = false)); kick(); });
  window.addEventListener("pointercancel", () => { magnets.forEach((m) => (m.down = false)); kick(); });
  document.documentElement.addEventListener("pointerleave", () => { px = py = -1e5; kick(); });
}

// Hero: the rotating word changes every 3s, but only while the top of the page is
// on screen and the tab is open, so nothing runs that nobody can see
const HERO_EVERY = 3000; // ms
const heroTicker = (fn) => {
  let timer = null, onScreen = true;
  const sync = () => {
    const run = onScreen && !document.hidden;
    if (run && !timer) timer = setInterval(fn, HERO_EVERY);
    else if (!run && timer) { clearInterval(timer); timer = null; }
  };
  document.addEventListener("visibilitychange", sync);
  const hero = document.querySelector(".hero");
  if (hero) new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; sync(); }).observe(hero);
  sync();
};

// Hero: every 3s flip the first word to the next discipline, in the next of
// 5 related fonts. 3 words and 5 fonts, so the pairings keep changing.
const flip = document.querySelector(".flip");
if (flip && !reduceMotion) {
  const word = flip.querySelector(".flip-word");
  const words = ["Websites", "Graphics", "Designs"]; // add "Videos" back here to bring it back
  // EDIT: the fonts come from Google Fonts (see below). size scales a font that looks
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
  // The four fonts the word changes into come from Google Fonts, cut down to only the
  // letters in the words above (they update by themselves if the words change). The
  // stylesheet is added from here rather than the page's <head>, so it never holds up
  // the first paint: the first change is 3 seconds away. Once it arrives, all four
  // fonts are fetched straight away, so the first swap to each isn't blank or jumpy.
  const letters = [...new Set(words.join(""))].join("");
  const googleFonts = document.createElement("link");
  googleFonts.rel = "stylesheet";
  googleFonts.href = "https://fonts.googleapis.com/css2" +
    "?family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75,800" +
    "&family=Fraunces:ital,opsz,wght,SOFT,WONK@1,9..144,600,100,1" +
    "&family=Instrument+Serif:ital@1" +
    "&family=Playfair+Display:ital,wght@1,700" +
    `&display=swap&text=${encodeURIComponent(letters)}`;
  googleFonts.addEventListener("load", () => fonts.slice(1).forEach((f) =>
    document.fonts.load(`${f.style || "normal"} ${f.weight} 100px ${f.family}`, letters).catch(() => {})));
  document.head.append(googleFonts);

  // The old and new words overlap: the old one rolls up and blurs away while
  // the new one rolls in from below and sharpens. The blur plus a slight
  // vertical stretch reads as motion blur. Meanwhile the width eases (CSS) so
  // "that" glides to fit, and the line below never moves.
  const BLUR = "10px";
  const OUT_MS = 550;
  // Browsers pause animations in background tabs, so never wait on them:
  // clear any leftovers before each change, and remove the old word on a timer
  const tidy = () => {
    flip.querySelectorAll(".flip-word.leaving").forEach((el) => el.remove());
    word.getAnimations().forEach((a) => a.cancel());
  };
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { tidy(); fit(); } });

  heroTicker(() => {
    tidy();
    const show = !document.hidden; // no animation if nobody can see it
    if (show) {
      const leaving = word.cloneNode(true);
      leaving.classList.add("leaving");
      flip.appendChild(leaving);
      leaving.animate(
        [
          { transform: "none", opacity: 1, filter: "blur(0px)" },
          { transform: "translateY(-45%) rotateX(75deg) scaleY(1.2)", opacity: 0, filter: `blur(${BLUR})` },
        ],
        { duration: OUT_MS, easing: "cubic-bezier(.55, 0, .8, .4)", fill: "forwards" }
      );
      setTimeout(() => leaving.remove(), OUT_MS + 50);
    }

    w = (w + 1) % words.length;
    fi = (fi + 1) % fonts.length;
    word.textContent = words[w];
    setFont(fonts[fi]);
    fit();
    if (show) word.animate(
      [
        { transform: "translateY(45%) rotateX(-75deg) scaleY(1.2)", opacity: 0, filter: `blur(${BLUR})` },
        { transform: "none", opacity: 1, filter: "blur(0px)" },
      ],
      { duration: 750, delay: 120, easing: "cubic-bezier(.2, .8, .2, 1)", fill: "backwards" }
    );
  });
}

// Featured work stack (home page hero): three random projects from the Work
// page, shown as a stack of cards. The visitor flips through them with the
// arrows (or a swipe), and hovering the front card works like the Work page.
const stackEl = document.querySelector(".hero-stack");
const buildStack = async () => {
  const text = (e) => e?.textContent.trim() || "";
  const linkOf = (a) => a && { href: a.getAttribute("href"), text: text(a), external: a.target === "_blank" };
  const thumbOf = (e) => [...(e?.classList || [])].find((c) => /^t\d+$/.test(c));
  // a tile on the Work page
  const fromTile = (t) => ({
    thumb: thumbOf(t.querySelector(".thumb")),
    poster: t.querySelector(".ex-preview")?.outerHTML, // website examples use a mini poster
    img: t.querySelector(".tile-media img")?.getAttribute("src"),
    alt: t.querySelector(".tile-media img")?.getAttribute("alt"),
    title: text(t.querySelector(".tile-label h3")),
    meta: text(t.querySelector(".tile-meta")),
    desc: text(t.querySelector(".tile-more p")),
    link: linkOf(t.querySelector(".tile-more .desc-link")),
    logo: t.classList.contains("logo-tile"),
    bg: t.style.getPropertyValue("--logo-bg").trim(),
  });
  // a card in "Selected work" on this page (used if the Work page can't be read)
  const fromCard = (c) => ({
    thumb: thumbOf(c.querySelector(".thumb")),
    poster: c.querySelector(".ex-preview")?.outerHTML,
    img: c.querySelector("img")?.getAttribute("src"),
    alt: c.querySelector("img")?.getAttribute("alt"),
    title: text(c.querySelector(".card-body h3")),
    meta: text(c.querySelector(".card-body p")),
    desc: [...(c.querySelector(".card-desc")?.childNodes || [])]
      .filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent).join(" ").trim(),
    link: linkOf(c.querySelector(".card-body .card-link")),
    logo: !!c.querySelector("img.logo-img"),
    bg: c.querySelector("img.logo-img")?.style.getPropertyValue("--logo-bg").trim() || "",
  });

  let pool = [];
  const doc = await getWorkPage(); // null when the file is opened straight from your computer
  if (doc) {
    try {
      const waiting = doc.getElementById("logo-pool")?.content.querySelectorAll(".tile") || [];
      pool = [...doc.querySelectorAll(".mosaic .tile"), ...waiting].map(fromTile);
    } catch {}
  }
  const real = (p) => p.img || p.poster;
  pool = pool.filter(real);
  if (pool.length < 3) pool = [...document.querySelectorAll(".grid .card")].map(fromCard).filter(real);
  if (pool.length < 3) return false;

  // pick 3 at random, with different pictures where possible
  for (let i = pool.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[k]] = [pool[k], pool[i]];
  }
  const picks = [], seen = new Set();
  const take = (p) => {
    const key = p.img || p.poster || p.thumb;
    if (picks.length < 3 && !seen.has(key)) { seen.add(key); picks.push(p); }
  };
  // one of each kind (a website and a logo) when there are both
  const kind = (p) => (p.logo ? "logo" : "web");
  ["web", "logo"].forEach((k) => { const p = pool.find((q) => kind(q) === k); if (p) take(p); });
  pool.forEach(take);
  for (const p of pool) if (picks.length < 3 && !picks.includes(p)) picks.push(p);
  picks.sort(() => Math.random() - 0.5); // so the same kind isn't always the front card

  const el = (tag, cls, txt) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  };
  const makeCard = (p, i) => {
    const card = el("article", "tile stack-card" + (p.logo ? " logo-card" : ""));
    const media = el("div", "tile-media");
    if (p.img) {
      const img = el("img"); img.src = p.img; img.alt = p.alt || "";
      img.fetchPriority = i === 0 ? "high" : "low"; // the front card is the biggest thing on screen
      if (p.logo) { img.className = "logo-img"; img.style.setProperty("--logo-bg", p.bg); }
      media.append(img);
    } else if (p.poster) media.insertAdjacentHTML("beforeend", p.poster);
    else media.append(el("div", `thumb ${p.thumb || "t10"}`));
    if (p.logo && !p.link) p.link = { href: "work.html?tab=design&go=work", text: "See all logos →" };
    const info = el("div", "tile-info"), label = el("div", "tile-label");
    label.append(el("p", "tile-title", p.title), el("p", "tile-meta", p.meta)); // not a heading: these cards sit inside the page intro
    info.append(label);
    media.append(info);
    const more = el("div", "tile-more"), head = el("span", "more-head");
    head.setAttribute("aria-hidden", "true"); // already read out from the label
    head.append(el("span", "more-title", p.title), el("span", "more-meta", p.meta));
    more.append(head, el("p", null, p.desc));
    if (p.link) {
      const a = el("a", "desc-link", p.link.text);
      a.href = p.link.href;
      if (p.link.external) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
      more.append(a);
    }
    card.append(media, more);
    return card;
  };

  const cards = picks.map(makeCard);
  stackEl.querySelector(".stack-cards").replaceChildren(...cards);
  const n = cards.length;
  let front = 0, busy = false;
  const posOf = (i) => (i - front + n) % n;
  const offs = new Map(); // each card's "stop hovering" function

  const settle = () => {
    cards.forEach((card, i) => {
      const isFront = posOf(i) === 0;
      card.inert = !isFront; // only the front card can be hovered, tabbed to or read out
      card.tabIndex = isFront ? 0 : -1;
    });
  };

  // Shuffling: the moving card follows a path out to the left, lifts a
  // little, then once it's clear of the deck drops back and swings in behind
  // the others (next), or the reverse (previous). The path is sampled into
  // small steps with a sine ease in and out, so it stays smooth throughout.
  const SHUFFLE_MS = 1000;
  // front and back slots: keep in step with data-pos="0" / "2" in styles.css
  const FRONT = { x: 0, y: 0, z: 0, r: 0, s: 1 };
  const BACK = { x: 8, y: -9, z: -120, r: 6, s: 0.9 };
  const OUT_X = 88, DIP_Y = 5, LIFT_Z = 30, TURN = 9, SHRINK = 0.08; // how far it swings out
  const lerp = (p, q, t) => p + (q - p) * t;
  const smooth = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
  const toBack = [];
  for (let i = 0, STEPS = 32; i <= STEPS; i++) {
    const offset = i / STEPS;
    const t = 0.5 - 0.5 * Math.cos(Math.PI * offset); // sine ease in/out
    const out = Math.sin(Math.PI * t);               // 0 → 1 → 0: how far off to the side
    const k = smooth(t);
    const drop = smooth((t - 0.3) / 0.7);            // only goes behind once it's out
    toBack.push({
      offset,
      translate: `${(lerp(FRONT.x, BACK.x, k) - OUT_X * out).toFixed(2)}% ` +
                 `${(lerp(FRONT.y, BACK.y, k) + DIP_Y * out).toFixed(2)}% ` +
                 `${(lerp(FRONT.z, BACK.z, drop) + LIFT_Z * out).toFixed(1)}px`,
      rotate: `${(lerp(FRONT.r, BACK.r, k) - TURN * out).toFixed(2)}deg`,
      scale: (lerp(FRONT.s, BACK.s, k) - SHRINK * out).toFixed(3),
    });
  }
  const toFront = toBack.map((f, i, all) => ({ ...all[all.length - 1 - i], offset: f.offset }));

  const go = (dir) => {
    if (busy) return;
    busy = true;
    offs.forEach((off) => off());
    const mover = dir > 0 ? cards[front] : cards[(front - 1 + n) % n];
    front = (front + dir + n) % n;
    if (!reduceMotion) mover.classList.add("shuffling"); // its path below replaces its CSS glide
    cards.forEach((c, i) => { c.dataset.pos = String(posOf(i)); }); // the others glide (CSS)
    settle();
    if (!reduceMotion) mover.animate(dir > 0 ? toBack : toFront, { duration: SHUFFLE_MS, easing: "linear" });
    // timers rather than the animation's own "finished", so a background tab
    // can never leave the stack stuck
    setTimeout(() => { mover.classList.remove("shuffling"); busy = false; }, reduceMotion ? 50 : SHUFFLE_MS + 20);
  };
  cards.forEach((c, i) => { c.dataset.pos = String(posOf(i)); });
  settle();

  // Hovering. The cards move and tilt, so hovering them directly made the
  // edge slip out from under the cursor and flicker on and off. Instead, a
  // still, invisible layer over the stack (.stack-hit) picks up the mouse and
  // tells the front card what to do. Each frame only changes transforms, which
  // the browser can do without repainting anything.
  const stage = stackEl.querySelector(".stack-stage");
  const hit = el("div", "stack-hit");
  hit.setAttribute("aria-hidden", "true");
  stage.querySelector(".stack-cards").after(hit);
  const TILT = 7, MOVE = 6, PAN = 14, GLARE = 60, EASE = 0.12;
  const aims = new Map(); // each card's "lean toward x, y" function
  cards.forEach((card) => {
    const media = card.querySelector(".tile-media");
    const pic = media.firstElementChild;          // the image or placeholder
    const glare = el("div", "stack-glare");
    media.append(glare);
    const zero = () => ({ tx: 0, ty: 0, rx: 0, ry: 0, px: 0, py: 0, gx: 0, gy: 0 });
    const cur = zero(), tgt = zero();
    let raf = null;
    const tick = () => {
      raf = null;
      let moving = false;
      for (const k in cur) {
        const d = tgt[k] - cur[k];
        if (Math.abs(d) > 0.02) { cur[k] += d * EASE; moving = true; } else cur[k] = tgt[k];
      }
      card.style.transform = `translate(${cur.tx.toFixed(2)}px, ${cur.ty.toFixed(2)}px) ` +
        `rotateX(${cur.rx.toFixed(2)}deg) rotateY(${cur.ry.toFixed(2)}deg)`;
      pic.style.translate = `${cur.px.toFixed(2)}px ${cur.py.toFixed(2)}px`;
      glare.style.translate = `${cur.gx.toFixed(1)}% ${cur.gy.toFixed(1)}%`;
      if (moving) raf = requestAnimationFrame(tick);
    };
    const run = () => { if (!raf) raf = requestAnimationFrame(tick); };
    aims.set(card, (x, y) => {
      Object.assign(tgt, { tx: x * MOVE * 2, ty: y * MOVE * 2, rx: -y * TILT * 2, ry: x * TILT * 2,
                           px: -x * PAN * 2, py: -y * PAN * 2, gx: x * GLARE, gy: y * GLARE });
      run();
    });
    offs.set(card, () => {
      card.classList.remove("active");
      Object.assign(tgt, zero());
      run();
    });
    // keyboard: the front card can be tabbed to
    card.addEventListener("focus", () => card.classList.add("active"));
    card.addEventListener("blur", () => offs.get(card)());
  });

  const frontCard = () => cards[front];
  let hitRect = null, mx = 0, my = 0, aimRaf = null;
  const activate = () => {
    hitRect = hit.getBoundingClientRect(); // measured once, not on every move
    frontCard().classList.add("active");
  };
  hit.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") activate(); });
  hit.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    // after a shuffle, the new front card takes over under the cursor
    if (!frontCard().classList.contains("active")) activate();
    mx = e.clientX; my = e.clientY;
    if (!finePointer || reduceMotion || aimRaf) return;
    aimRaf = requestAnimationFrame(() => {
      aimRaf = null;
      aims.get(frontCard())(
        clampHalf((mx - hitRect.left) / hitRect.width - 0.5),
        clampHalf((my - hitRect.top) / hitRect.height - 0.5));
    });
  });
  // moving between the card and its description panel keeps it open
  const leave = (e) => {
    const to = e.relatedTarget, panel = frontCard().querySelector(".tile-more");
    if (to && (to === hit || panel.contains(to))) return;
    offs.get(frontCard())();
  };
  hit.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") leave(e); });
  cards.forEach((c) => c.querySelector(".tile-more").addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") leave(e); }));
  // touch: swipe sideways to flip through the cards, or tap to open or close the
  // front card's description
  let downX = 0, downY = 0;
  hit.addEventListener("pointerdown", (e) => { downX = e.clientX; downY = e.clientY; });
  hit.addEventListener("pointerup", (e) => {
    if (e.pointerType === "mouse") return;
    const dx = e.clientX - downX, dy = e.clientY - downY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { go(dx < 0 ? 1 : -1); stopHint(); return; }
    if (frontCard().classList.contains("active")) offs.get(frontCard())(); else activate();
  });
  document.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" && !stage.contains(e.target)) offs.get(frontCard())();
  });

  // arrows and keyboard arrows
  stage.querySelector(".stack-arrow.prev").addEventListener("click", () => { go(-1); stopHint(); });
  stage.querySelector(".stack-arrow.next").addEventListener("click", () => { go(1); stopHint(); });
  stage.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); go(e.key === "ArrowRight" ? 1 : -1); stopHint(); }
  });

  // A hint that the cards can be flipped through: every few seconds the front card
  // leans out toward the left, the way it leaves when it's sent to the back, and the
  // "next" arrow pulses. It stops for good once the visitor flips a card, and waits
  // while the stack is hovered or off screen.
  const HINT_EVERY = 4500; // ms
  let hovering = false, onScreen = false, hintTimer = null, hintAnims = [];
  const nextArrow = stage.querySelector(".stack-arrow.next");
  const hint = () => {
    if (!hintTimer || hovering || busy || !onScreen || document.hidden || reduceMotion ||
        frontCard().classList.contains("active")) return;
    hintAnims = [frontCard().animate(
      [
        { translate: "0 0 0", rotate: "0deg" },
        { translate: "-7% 1% 0", rotate: "-3deg", offset: 0.4 },
        { translate: "1% 0 0", rotate: ".5deg", offset: 0.75 },
        { translate: "0 0 0", rotate: "0deg" },
      ],
      { duration: 1100, easing: "ease-in-out" }
    ), nextArrow.animate([{ scale: 1 }, { scale: 1.15, offset: 0.4 }, { scale: 1 }], { duration: 900, easing: "ease-in-out" })];
  };
  // (the cards' own moves take over at once, even halfway through a hint)
  function stopHint() { clearInterval(hintTimer); hintTimer = null; hintAnims.forEach((a) => a.cancel()); }
  if (!reduceMotion) {
    hintTimer = setInterval(hint, HINT_EVERY);
    setTimeout(hint, 2000); // the first one comes a little sooner
    stage.addEventListener("pointerenter", () => (hovering = true));
    stage.addEventListener("pointerleave", () => (hovering = false));
    new IntersectionObserver(([entry]) => (onScreen = entry.isIntersecting)).observe(stage);
  }
  return true;
};

if (stackEl) buildStack();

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

// Light / dark switch. It starts on the device's own light/dark setting (and follows
// it if that changes), until the visitor uses the switch: after that their choice is
// remembered. boot.js in each page's <head> applies it before the page paints.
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

  // no saved choice yet: follow the device when it switches between light and dark
  const device = window.matchMedia("(prefers-color-scheme: light)");
  device.addEventListener("change", () => {
    let saved = null;
    try { saved = localStorage.getItem("theme"); } catch {}
    if (saved) return;
    if (device.matches) root.dataset.theme = "light"; else delete root.dataset.theme;
    sync();
  });
}

// Phones: the page links don't fit in the top bar, so a Menu button opens them,
// with "Book a call", in a panel under the bar (see .nav-menu in styles.css)
const navList = document.querySelector(".nav nav");
if (navList) {
  const menuBtn = document.createElement("button");
  menuBtn.type = "button";
  menuBtn.className = "nav-menu";
  menuBtn.textContent = "Menu";
  menuBtn.setAttribute("aria-expanded", "false");
  menuBtn.setAttribute("aria-controls", "nav-panel");
  const panel = document.createElement("div");
  panel.className = "nav-panel";
  panel.id = "nav-panel";
  panel.hidden = true;
  navList.querySelectorAll(":scope > a").forEach((a) => panel.append(a.cloneNode(true)));
  navList.append(menuBtn, panel);
  navList.closest(".nav").classList.add("has-menu");
  const setMenu = (open) => {
    panel.hidden = !open;
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.textContent = open ? "Close" : "Menu";
  };
  menuBtn.addEventListener("click", () => setMenu(panel.hidden));
  panel.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !panel.hidden) { setMenu(false); menuBtn.focus(); }
  });
  document.addEventListener("pointerdown", (e) => { if (!panel.hidden && !navList.contains(e.target)) setMenu(false); });
  navList.addEventListener("focusout", (e) => {
    if (!panel.hidden && e.relatedTarget && !navList.contains(e.relatedTarget)) setMenu(false);
  });
  matchMedia("(min-width: 861px)").addEventListener("change", (e) => { if (e.matches) setMenu(false); });
}

// Links to other pages of this site start downloading when the pointer rests on them
// (or a finger touches them), so the next page opens a moment sooner. Skipped when
// the device asks to save data, and in browsers that can't prefetch.
if (document.createElement("link").relList?.supports?.("prefetch") && !navigator.connection?.saveData) {
  const fetched = new Set([location.href.split("#")[0]]);
  const pageLink = (e) => {
    const a = e.target.closest?.("a[href]");
    if (!a || a.origin !== location.origin || a.target === "_blank" || a.hasAttribute("download")) return null;
    return /(\.html|\/)$/.test(a.pathname) ? a : null;
  };
  const prefetch = (a) => {
    const url = a.href.split("#")[0];
    if (fetched.has(url)) return;
    fetched.add(url);
    const hint = document.createElement("link");
    hint.rel = "prefetch";
    hint.href = url;
    document.head.append(hint);
  };
  let restTimer = 0;
  document.addEventListener("pointerover", (e) => {
    const a = pageLink(e);
    if (a) { clearTimeout(restTimer); restTimer = setTimeout(() => prefetch(a), 80); }
  }, { passive: true });
  document.addEventListener("pointerout", () => clearTimeout(restTimer), { passive: true });
  document.addEventListener("touchstart", (e) => { const a = pageLink(e); if (a) prefetch(a); }, { passive: true });
}
