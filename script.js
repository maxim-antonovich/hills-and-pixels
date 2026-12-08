// Hills & Pixels: the script for the main site (the example sites have their own).
//
// Kept small on purpose, so the site stays smooth on any computer: nothing here
// runs while you scroll or move the mouse. The only thing that repeats is the
// changing word in the home page headline, and it pauses whenever it's off
// screen or the tab is in the background.

// ---------- SITE SETTINGS ----------
// Web3Forms access key for the booking form. It is PUBLIC BY DESIGN: Web3Forms expects it
// to sit in the website's code, and all it can do is deliver form messages to your own inbox.
// It is not a password. To change it, make a new key at web3forms.com and paste it here.
const WEB3FORMS_ACCESS_KEY = "c2568fcd-ce91-485b-be5a-00adbe076d3f";

const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const root = document.documentElement;
// true when the device asks for less motion, or "Reduce motion" is on in the accessibility menu
const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
const reduceMotion = () => motionQuery.matches || root.classList.contains("a11y-motion");

const yearEl = $("#year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

// ---------- TOP BAR: the Menu button on phones ----------
const nav = $(".nav");
const menuBtn = $(".nav-menu");
function setMenu(open) {
  if (!nav || !menuBtn) return;
  nav.classList.toggle("open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
}
menuBtn?.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
document.addEventListener("click", (e) => {
  if (nav?.classList.contains("open") && !nav.contains(e.target)) setMenu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav?.classList.contains("open")) { setMenu(false); menuBtn.focus(); }
});
// close it if the window gets wide enough to show the links in the bar
matchMedia("(min-width: 921px)").addEventListener?.("change", (e) => { if (e.matches) setMenu(false); });

// ---------- LINKS TO A PART OF A PAGE ----------
// Links from other pages use ?go=section (for example index.html?go=contact).
// Links within a page scroll there without adding #section to the address.
const scrollToId = (id, smooth) => {
  const target = id && document.getElementById(id);
  if (!target) return false;
  target.scrollIntoView({ behavior: smooth && !reduceMotion() ? "smooth" : "auto", block: "start" });
  return true;
};
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const id = a.getAttribute("href").slice(1);
  if (!scrollToId(id, true)) return;
  e.preventDefault();
  setMenu(false);
  if (e.detail === 0) { // opened with the keyboard: move the focus there too, like a normal link
    const target = document.getElementById(id);
    if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }
});
const params = new URLSearchParams(location.search);
const goTo = params.get("go");
if (goTo) {
  params.delete("go"); // keep anything else, like ?tab=design on the Portfolio page
  const rest = params.toString();
  history.replaceState(null, "", location.pathname + (rest ? `?${rest}` : ""));
  scrollToId(goTo, false);
  // once pictures have loaded the page may be taller, so jump again (unless the visitor already scrolled)
  let moved = false;
  ["wheel", "touchstart", "keydown", "mousedown"].forEach((t) => addEventListener(t, () => { moved = true; }, { once: true, passive: true }));
  addEventListener("load", () => { if (!moved) scrollToId(goTo, false); }, { once: true });
}

// ---------- LIGHT / DARK SWITCH ----------
// It starts on the device's own setting (and follows it if that changes) until the
// visitor uses the switch; after that their choice is remembered. boot.js applies it
// before each page is drawn.
const themeToggle = $(".theme-toggle");
if (themeToggle) {
  const sync = () => themeToggle.setAttribute("aria-pressed", String(root.dataset.theme === "light"));
  themeToggle.addEventListener("click", () => {
    if (root.dataset.theme === "light") delete root.dataset.theme;
    else root.dataset.theme = "light";
    try { localStorage.setItem("theme", root.dataset.theme || "dark"); } catch {}
    sync();
  });
  sync();
  const device = matchMedia("(prefers-color-scheme: light)");
  device.addEventListener?.("change", () => {
    let saved = null;
    try { saved = localStorage.getItem("theme"); } catch {}
    if (saved) return;
    if (device.matches) root.dataset.theme = "light"; else delete root.dataset.theme;
    sync();
  });
}

// ---------- TOUCH SCREENS ----------
// There's no hover on a touch screen, so a tap on a picture opens its description
// box (and closes any other one). A tap anywhere else closes it.
const OPENABLE = ".tile, .card, .stack-card";
document.addEventListener("pointerup", (e) => {
  if (e.pointerType === "mouse") return;
  const box = e.target.closest(OPENABLE);
  $$(".open").forEach((el) => { if (el !== box && el.matches(OPENABLE)) el.classList.remove("open"); });
  if (!box || e.target.closest("a, button")) return; // links and buttons just work as usual
  box.classList.toggle("open");
});

// ---------- BOOKING FORM ----------
const form = $("#booking");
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
// Every 3 seconds the first word changes to the next one, in the next of 5 fonts
// (3 words and 5 fonts, so the pairings keep changing). The old word rolls up and
// fades as the new one rolls in, and "that" slides along to make room. All of it
// is done with transform and opacity, which the browser animates without redrawing.
const flip = $(".flip");
if (flip) {
  const word = $(".flip-word", flip);
  const after = $(".flip-rest");
  const words = ["Websites", "Graphics", "Designs"]; // add "Videos" back here to bring it back
  const EVERY = 3000; // ms between changes
  // EDIT: the fonts are stored in fonts/ and listed at the top of styles.css. size scales
  // a font that looks smaller or bigger than the rest, without changing the line height
  const fonts = [
    { family: '"Space Grotesk"', weight: 700 },                                        // the site's own font
    { family: '"Instrument Serif"', weight: 400, style: "italic", size: 1.12, spacing: "-.01em" }, // elegant, slightly cursive
    { family: '"Fraunces"', weight: 600, style: "italic", spacing: "-.02em",
      fvs: '"SOFT" 100, "WONK" 1' },                                                   // soft, curly italic
    { family: '"Bricolage Grotesque"', weight: 800, stretch: "75%" },                  // condensed and quirky
    { family: '"Playfair Display"', weight: 700, style: "italic", spacing: "-.015em" }, // high-contrast, editorial
  ];
  let w = 0, fi = 0, onScreen = true;

  const setFont = (f) => {
    const size = f.size || 1;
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
    word.style.setProperty("--slant", f.style === "italic" ? ".05em" : "0em"); // room for the slant
  };

  const change = () => {
    flip.querySelectorAll(".leaving").forEach((el) => el.remove());
    word.getAnimations().forEach((a) => a.cancel());
    after.getAnimations().forEach((a) => a.cancel());
    const before = flip.getBoundingClientRect().width;

    const leaving = word.cloneNode(true);
    leaving.classList.add("leaving");
    leaving.setAttribute("aria-hidden", "true");
    flip.append(leaving);
    leaving.animate(
      [{ transform: "none", opacity: 1 }, { transform: "translateY(-45%) rotateX(75deg) scaleY(1.2)", opacity: 0 }],
      { duration: 550, easing: "cubic-bezier(.55, 0, .8, .4)", fill: "forwards" }
    );
    setTimeout(() => leaving.remove(), 600);

    w = (w + 1) % words.length;
    fi = (fi + 1) % fonts.length;
    word.textContent = words[w];
    setFont(fonts[fi]);
    word.animate(
      [{ transform: "translateY(45%) rotateX(-75deg) scaleY(1.2)", opacity: 0 }, { transform: "none", opacity: 1 }],
      { duration: 750, delay: 120, easing: "cubic-bezier(.2, .8, .2, 1)", fill: "backwards" }
    );
    // "that" starts where it was and slides to its new spot
    const shift = before - flip.getBoundingClientRect().width;
    if (Math.abs(shift) > 0.5) {
      after.animate([{ transform: `translateX(${shift}px)` }, { transform: "none" }],
        { duration: 750, easing: "cubic-bezier(.65, 0, .35, 1)" });
    }
  };

  // only while someone can see it
  setInterval(() => { if (onScreen && !document.hidden && !reduceMotion()) change(); }, EVERY);
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; }).observe(flip);
  // fetch the other fonts once the page has loaded, so each first change is smooth
  addEventListener("load", () => {
    fonts.forEach((f) => document.fonts?.load(`${f.style || "normal"} ${f.weight} 100px ${f.family}`).catch(() => {}));
  }, { once: true });
}

// ---------- HOME: FEATURED WORK DECK AND "SOME OF MY WORK" ----------
// Both are picked at random on every visit from the Portfolio page (work.html), so
// new work only needs adding there. If it can't be read (for example when the file
// is opened straight from your computer), the cards written in index.html are used.
const stackEl = $(".hero-stack");
const grid = $(".grid");
const viewMore = $(".view-more");

if (stackEl || grid) {
  const shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; }
    return a;
  };
  const text = (el, sel) => el.querySelector(sel)?.textContent.trim() || "";
  const el = (tag, cls, txt) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  };
  const link = (cls, href, txt) => { const a = el("a", cls, txt); a.setAttribute("href", href); return a; };
  // where each tab's "View more +" (and each card's picture) goes: data-more on the tab buttons
  const moreFor = {};
  $$(".filters .filter[data-filter]").forEach((b) => { moreFor[b.dataset.filter] = b.dataset.more; });
  const LOGOS = { href: "work.html?tab=design&go=work", label: "See all logos" };

  // one project, read from a Portfolio tile...
  const fromTile = (t) => {
    const logo = t.classList.contains("logo-tile");
    return {
      logo,
      media: t.querySelector(".tile-media > .ex-preview, .tile-media > img"),
      bg: t.style.getPropertyValue("--logo-bg").trim(),
      title: text(t, ".tile-label h3"),
      meta: text(t, ".tile-meta"),
      desc: text(t, ".tile-more p"),
      href: logo ? LOGOS.href : t.querySelector(".tile-more .desc-link")?.getAttribute("href") || "examples.html",
      label: logo ? LOGOS.label : "View example",
    };
  };
  // ...or from a card already on this page
  const fromCard = (c) => ({
    logo: c.dataset.type.split(" ").includes("design"),
    media: c.querySelector(".card-media > *"),
    bg: c.querySelector(".card-media img")?.style.getPropertyValue("--logo-bg").trim() || "",
    title: text(c, ".card-body h3"),
    meta: text(c, ".card-body p"),
    desc: text(c, ".card-desc p"),
    href: c.querySelector(".desc-btn")?.getAttribute("href") || "#",
    label: text(c, ".desc-btn"),
  });

  // a copy of a project's picture: a logo image, or a website's preview poster
  const picture = (p, sizes, eager) => {
    const pic = document.importNode(p.media, true);
    if (pic.tagName === "IMG") {
      pic.className = "logo-img";
      pic.sizes = sizes;
      pic.loading = eager ? "eager" : "lazy";
      pic.style.setProperty("--logo-bg", p.bg);
    } else pic.classList.add("thumb");
    return pic;
  };

  // ---- "Some of my work": three cards per tab ----
  const showTab = (btn) => {
    if (!btn || !grid) return;
    $$(".filters .filter").forEach((b) => {
      const on = b === btn;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", String(on));
    });
    if (viewMore) viewMore.setAttribute("href", btn.dataset.more || "#");
    $$(".card", grid).forEach((c) => {
      c.hidden = !c.dataset.type.split(" ").includes(btn.dataset.filter);
      c.classList.remove("open");
    });
  };
  $$(".filters .filter").forEach((b) => b.addEventListener("click", () => showTab(b)));
  showTab($(".filters .filter.active"));

  const makeCard = (p, type, fav) => {
    const card = el("article", "card");
    card.dataset.type = fav ? `${type} fav` : type;
    const media = link("card-media", moreFor[type] || p.href);
    media.setAttribute("aria-label", type === "web" ? "See all website examples" : "See more design work in my portfolio");
    media.append(picture(p, "360px", false));
    const body = el("div", "card-body");
    body.append(el("h3", null, p.title), el("p", null, p.meta), link("card-link", p.href, `${p.label} →`));
    const desc = el("div", "card-desc");
    desc.append(el("p", null, p.desc), link("desc-btn", p.href, p.label));
    card.append(media, body, desc);
    return card;
  };
  const fillGrid = (pool) => {
    if (!grid) return;
    const cards = [];
    for (const type of ["web", "design"]) {
      const picks = shuffle(pool.filter((p) => p.logo === (type === "design"))).slice(0, 3);
      if (picks.length < 3) return; // not enough: keep the cards written in index.html
      // Favourites (the star) shows two websites and a logo
      picks.forEach((p, i) => cards.push(makeCard(p, type, i === 0 || (type === "web" && i === 1))));
    }
    grid.replaceChildren(...cards);
  };

  // ---- the featured work deck: three projects, flipped through with the arrows ----
  const makeDeckCard = (p) => {
    const card = el("article", "stack-card" + (p.logo ? " logo-tile" : ""));
    if (p.logo) card.style.setProperty("--logo-bg", p.bg);
    const media = el("div", "tile-media");
    media.append(picture(p, "(max-width: 900px) 380px, 440px", true));
    const info = el("div", "tile-info"), label = el("div", "tile-label");
    // not headings: these cards sit inside the page intro
    label.append(el("p", "tile-title", p.title), el("p", "tile-meta", p.meta));
    info.append(label);
    media.append(info);
    const more = el("div", "tile-more"), head = el("span", "more-head");
    head.setAttribute("aria-hidden", "true"); // already read out from the label
    head.append(el("span", "more-title", p.title), el("span", "more-meta", p.meta));
    more.append(head, el("p", null, p.desc), link("desc-link", p.href, `${p.label} →`));
    card.append(media, more);
    return card;
  };
  const buildDeck = (pool) => {
    // one website and one logo where possible, then any third piece, in a random order
    const mixed = shuffle([...pool]);
    const picks = [mixed.find((p) => !p.logo), mixed.find((p) => p.logo)].filter(Boolean);
    for (const p of mixed) if (picks.length < 3 && !picks.includes(p)) picks.push(p);
    shuffle(picks);
    const cards = picks.map(makeDeckCard);
    const n = cards.length;
    const stage = $(".stack-stage", stackEl);
    const status = $(".stack-status", stackEl);
    $(".stack-cards", stackEl).replaceChildren(...cards);
    let front = 0;

    // put each card in its place: 0 is the front, 1 and 2 peek out behind
    const place = () => {
      cards.forEach((c, i) => {
        const pos = (i - front + n) % n;
        c.dataset.pos = String(pos);
        c.inert = pos !== 0; // only the front card can be hovered, tabbed to or read out
        c.tabIndex = pos === 0 ? 0 : -1;
        c.classList.remove("open");
      });
    };
    // the arrows swap the cards straight away: the front one goes to the back (or the back one comes forward)
    const go = (dir) => {
      const hadFocus = cards.some((c) => c.contains(document.activeElement));
      front = (front + dir + n) % n;
      place();
      if (hadFocus) cards[front].focus();
      status.textContent = `Project ${front + 1} of ${n}: ${picks[front].title}`;
    };
    place();
    $(".stack-arrow.prev", stage).addEventListener("click", () => go(-1));
    $(".stack-arrow.next", stage).addEventListener("click", () => go(1));
    stage.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      go(e.key === "ArrowRight" ? 1 : -1);
    });
  };

  // ---- fill both from the Portfolio page ----
  const loadWork = async () => {
    // browsers won't let a page read another file when it's opened straight from your computer
    if (location.protocol === "file:") return null;
    try {
      const res = await fetch("work.html");
      if (!res.ok) return null;
      return new DOMParser().parseFromString(await res.text(), "text/html");
    } catch { return null; }
  };
  (async () => {
    const doc = await loadWork();
    let pool = doc ? $$(".mosaic .tile", doc).map(fromTile).filter((p) => p.media && p.title) : [];
    if (pool.length >= 6) fillGrid(pool);
    else if (grid) pool = $$(".card", grid).map(fromCard).filter((p) => p.media && p.title);
    showTab($(".filters .filter.active"));
    if (stackEl && pool.length >= 3) buildDeck(pool);
  })();
}
