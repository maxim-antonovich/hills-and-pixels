// Hills & Pixels: site script (2026 redesign)
// Everything here is decoration on top of a page that already works without it:
// with no JavaScript, every section is simply shown in its finished state.
(() => {
  const root = document.documentElement;
  root.classList.add("js");

  // the smaller AVIF copy of a JPEG or PNG; boot.js swaps back to the original if needed
  const avif = (p) => (/\.(jpe?g|png)(\?|$)/i.test(p) ? p.replace(/\.(jpe?g|png)(\?.*)?$/i, ".avif") : p);
  // Smaller copies for small screens live in images/resized/, named like the original plus
  // their width ("cafe-480.avif"). The browser picks one (srcset). If a copy is missing,
  // boot.js falls back to the full-size picture, so a new picture works without copies.
  const COPIES = { logos: [240, 480, 800], graphics: [240, 480, 800], sites: [480, 960], phone: [240, 360] };
  // full size of each picture, by kind; the print pieces that aren't 1240 wide are listed
  const GRAPHIC_W = { "04": 1314, "05": 954, "08": 1414, "09": 1284, "10": 1248, "11": 1128 };
  const picInfo = (p) => {
    const [, dir, name] = /images\/(\w+)\/([^/?]+)\.\w+(?:\?.*)?$/.exec(p) || [];
    const kind = /-phone$/.test(name || "") ? "phone" : dir;
    const size = { logos: [1200, 1200], sites: [1440, 900], phone: [462, 1000], graphics: [GRAPHIC_W[(name || "").slice(0, 2)] || 1240, 1600] }[kind];
    return { dir, name, kind, size };
  };
  const srcset = (p) => {
    const { dir, name, kind, size } = picInfo(p);
    if (!COPIES[kind]) return "";
    const full = avif(p), ext = /\.(\w+)(?:\?.*)?$/.exec(full)[1];
    return [...COPIES[kind].map((w) => `images/resized/${dir}/${name}-${w}.${ext} ${w}w`), `${full} ${size[0]}w`].join(", ");
  };
  const setPic = (img, p) => {
    const a = avif(p);
    // only pictures that say how wide they're drawn (sizes) get the smaller copies
    const set = img.sizes && srcset(p);
    if (set) img.srcset = set; else img.removeAttribute("srcset");
    if (a !== p) img.dataset.fallback = p; else delete img.dataset.fallback;
    if (img.getAttribute("src") !== a) img.classList.remove("is-loaded"); // its skeleton shows until the new one arrives
    img.src = a;
  };

  // ---------- previewing from files on a computer (file://) ----------
  // Links say "portfolio", not "portfolio.html"; the web host fills in the rest.
  // Straight from the files that doesn't happen, so add ".html" back.
  if (location.protocol === "file:") {
    document.querySelectorAll("a[href]").forEach((a) => {
      const h = a.getAttribute("href");
      if (/^(https?:|mailto:|tel:|sms:|#)/.test(h)) return;
      const [path, rest = ""] = h.split(/(?=[?#])/);
      if (!path || /\.[a-z0-9]+$/i.test(path)) return;
      a.setAttribute("href", (path.endsWith("/") ? path + "index.html" : path === "./" ? "index.html" : path + ".html") + rest);
    });
  }

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  // ---------- motion setting ----------
  // "still" when the device asks for less motion or the visitor turns on Reduce
  // motion on the Accessibility page: everything shows finished and nothing is pinned.
  const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
  const isStill = () => motionQuery.matches || root.classList.contains("a11y-motion");
  const syncStill = () => root.classList.toggle("still", isStill());
  syncStill();
  motionQuery.addEventListener?.("change", syncStill);
  // lite mode: a slower computer gets lighter effects (boot.js, and "LITE MODE" below)
  const isLite = () => root.classList.contains("lite");
  new MutationObserver(syncStill).observe(root, { attributes: true, attributeFilter: ["class"] });

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const narrow = matchMedia("(max-width: 760px)");

  // ---------- MEASUREMENTS ----------
  // Where things sit on the page is measured once (and again when the page changes
  // size), never while scrolling. Each scroll frame then only does arithmetic with
  // scrollY and writes styles, so the browser never has to stop and re-measure.
  const pageTop = (el) => el.getBoundingClientRect().top + scrollY;
  const span = (el) => { const r = el.getBoundingClientRect(); return { top: r.top + scrollY, h: r.height }; };
  let VH = innerHeight;

  // ---------- NAV ----------
  const nav = document.querySelector(".nav");
  const darkSections = [...document.querySelectorAll(".dark, .black")];
  let darkSpans = [], navMid = 36;
  const measureNav = () => { darkSpans = darkSections.map(span); navMid = (nav?.offsetHeight || 72) / 2; };
  const updateNav = (y) => {
    if (!nav) return;
    nav.classList.toggle("is-scrolled", y > 10);
    const at = y + navMid;
    nav.classList.toggle("on-dark", darkSpans.some((d) => d.top <= at && d.top + d.h >= at));
  };

  // dropdowns: open on hover (with a short grace period) or on click; Escape closes
  const dds = [...document.querySelectorAll(".dd")];
  const closeAll = (except) => dds.forEach((d) => { if (d !== except) setOpen(d, false); });
  function setOpen(dd, open) {
    dd.classList.toggle("is-open", open);
    dd.querySelector(".dd-btn").setAttribute("aria-expanded", open);
  }
  dds.forEach((dd) => {
    const btn = dd.querySelector(".dd-btn");
    let t;
    btn.addEventListener("click", () => { const open = !dd.classList.contains("is-open"); closeAll(dd); setOpen(dd, open); });
    dd.addEventListener("pointerenter", (e) => { if (e.pointerType !== "mouse") return; clearTimeout(t); closeAll(dd); setOpen(dd, true); });
    dd.addEventListener("pointerleave", (e) => { if (e.pointerType !== "mouse") return; t = setTimeout(() => setOpen(dd, false), 180); });
    dd.addEventListener("focusout", (e) => { if (!dd.contains(e.relatedTarget)) setOpen(dd, false); });
    // the picture on the right follows the item you point at
    const fig = dd.querySelector(".dd-preview");
    if (!fig) return;
    const img = fig.querySelector("img"), cap = fig.querySelector("figcaption"), url = fig.querySelector("[data-url]");
    // fetch the menu's pictures the first time someone reaches for it, not on every visit
    const fetchPreviews = () => dd.querySelectorAll("[data-preview]").forEach((item) => { new Image().src = avif(item.dataset.preview); });
    ["pointerenter", "focusin"].forEach((type) => dd.addEventListener(type, fetchPreviews, { once: true }));
    dd.querySelectorAll("[data-preview]").forEach((item) => {
      const show = () => {
        dd.querySelectorAll(".dd-item.is-on").forEach((i) => i.classList.remove("is-on"));
        item.classList.add("is-on");
        if (img.getAttribute("src") === avif(item.dataset.preview)) return;
        img.classList.add("is-out");
        setTimeout(() => {
          setPic(img, item.dataset.preview);
          if (cap) cap.textContent = item.dataset.caption || "";
          img.alt = item.dataset.caption || "";
          if (url) url.textContent = item.dataset.url || "";
          if (item.dataset.bg) fig.style.setProperty("--site-bg", item.dataset.bg);
          img.classList.remove("is-out");
        }, 180);
      };
      item.addEventListener("pointerenter", show);
      item.addEventListener("focus", show);
    });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const open = dds.find((d) => d.classList.contains("is-open"));
    if (open) { setOpen(open, false); open.querySelector(".dd-btn").focus(); }
    if (menu?.classList.contains("is-open")) toggleMenu(false);
  });
  document.addEventListener("click", (e) => { if (!e.target.closest(".dd")) closeAll(); });

  // phone menu
  const menuBtn = document.querySelector(".nav-menu");
  const menu = document.getElementById("mobile-menu");
  const toggleMenu = (open) => {
    menu.classList.toggle("is-open", open);
    menu.toggleAttribute("inert", !open);
    menuBtn.setAttribute("aria-expanded", open);
    menuBtn.textContent = open ? "Close" : "Menu";
    document.body.classList.toggle("menu-open", open);
  };
  if (menuBtn && menu) {
    menu.removeAttribute("hidden");
    menu.setAttribute("inert", "");
    menuBtn.addEventListener("click", () => toggleMenu(!menu.classList.contains("is-open")));
    menu.addEventListener("click", (e) => { if (e.target.closest("a")) toggleMenu(false); });
  }

  // ---------- RANDOM PICTURES ----------
  // Pictures marked data-random="logo|graphic|phone" get a random piece from the
  // portfolio on every visit, never the same one twice on a page. Only used where no
  // caption names the piece. EDIT: add new work to these lists. A logo's third value
  // is its background colour: a t-shirt, tote or sign it's printed on takes that colour.
  const POOL = {
    logo: [
      ["images/logos/01-whitmore-kane-law.webp", "Whitmore & Kane law firm logo concept", "#14213d"],
      ["images/logos/02-vantage-legal.webp", "Vantage Legal logo concept", "#f5f1e8"],
      ["images/logos/03-brightleaf-dental.webp", "Brightleaf Dental Studio logo concept", "#eaf7f3"],
      ["images/logos/05-northpoint-family-health.webp", "Northpoint Family Health Clinic logo concept", "#ffffff"],
      ["images/logos/06-ember-and-oak.webp", "Ember & Oak wood-fired kitchen logo concept", "#1c1917"],
      ["images/logos/07-sora-izakaya.webp", "Sora Izakaya logo concept", "#f6f1e7"],
      ["images/logos/08-apex-motors.webp", "Apex Motors logo concept", "#0e0f12"],
      ["images/logos/11-ironclad-builders.webp", "Ironclad Builders logo concept", "#ffc400"],
      ["images/logos/12-maison-lune-interiors.webp", "Maison Lune Interior Design logo concept", "#efe6da"],
      ["images/logos/13-fernwood-florals.webp", "Fernwood Florals logo concept", "#f7e9e4"],
      ["images/logos/15-sharp-and-co-barbershop.webp", "Sharp & Co. Barbershop logo concept", "#f3ebdd"],
      ["images/logos/16-golden-crumb-bakery.webp", "Golden Crumb Artisan Bakery logo concept", "#fff3d9"],
      ["images/logos/17-keystone-realty.webp", "Keystone Realty Group logo concept", "#0f3d3e"],
      ["images/logos/18-evergreen-lawn-landscape.webp", "Evergreen Lawn and Landscape logo concept", "#f1f5ec"],
      ["images/logos/19-lotus-and-breath-yoga.webp", "Lotus & Breath yoga studio logo concept", "#f6f0fa"],
      ["images/logos/20-paws-and-bubbles.webp", "Paws & Bubbles pet grooming logo concept", "#e6f7f8"],
      ["images/logos/21-aperture-photo-studio.webp", "Aperture Photography Studio logo concept", "#f2f2f0"],
      ["images/logos/22-hop-hollow-brewing.webp", "Hop Hollow Brewing Company logo concept", "#1f3a2e"],
      ["images/logos/23-flowright-plumbing.webp", "FlowRight Plumbing and Heating logo concept", "#ffffff"],
      ["images/logos/24-night-owl-books.webp", "Night Owl Bookshop and Café logo concept", "#1b2340"],
      ["images/logos/25-turnwood-contracting.jpg", "Turnwood Contracting logo, a client project", "#1e3a2a"],
    ],
    // portrait pieces only, so they fill a tall box
    graphic: [
      ["images/graphics/01-maple-and-oak-business-cards.jpg?v=3", "Maple & Oak Woodworks business card concept"],
      ["images/graphics/02-lumen-dental-business-cards.jpg?v=3", "Lumen Dental Studio business card concept"],
      ["images/graphics/04-northline-six-week-shred-post.jpg?v=3", "Northline Fitness social media post concept"],
      ["images/graphics/05-petal-and-stem-valentines-story.jpg?v=3", "Petal & Stem Valentine's Instagram story concept"],
      ["images/graphics/08-glow-nail-bar-poster.jpg?v=3", "Glow Nail Bar promo poster concept"],
      ["images/graphics/09-ridgeview-makers-market-flyer.jpg?v=3", "Ridgeview Makers Market flyer concept"],
      ["images/graphics/10-jazz-on-the-green-poster.jpg?v=3", "Jazz on the Green concert poster concept"],
      ["images/graphics/11-paws-and-claws-grooming-menu.jpg?v=3", "Paws & Claws grooming menu concept"],
      ["images/graphics/13-shutter-photography-business-card.jpg?v=3", "Shutter Photography die-cut business card concept"],
      ["images/graphics/14-span-architects-business-card.jpg?v=3", "Span Architects folding business card concept"],
      ["images/graphics/15-common-ground-mediation-business-card.jpg?v=3", "Common Ground Mediation business card concept"],
      ["images/graphics/16-clarity-counselling-business-card.jpg?v=3", "Clarity Counselling business card concept"],
    ],
    site: [
      ["images/sites/car-dealership.jpg", "Apex Auto House concept website"],
      ["images/sites/car-detailing.jpg", "Chromejob car detailing concept website"],
      ["images/sites/restaurant.jpg", "Vela restaurant concept website"],
      ["images/sites/cafe.jpg", "Little Bean café concept website"],
      ["images/sites/medical-clinic.jpg", "Northpine Health clinic concept website"],
      ["images/sites/dental-clinic.jpg", "Smile Club Dental concept website"],
      ["images/sites/law-firm.jpg", "Whitcombe Lyle LLP concept website"],
      ["images/sites/music-artist.jpg", "saint vire concept website"],
      ["images/sites/contractor.jpg", "Ironline Renovations concept website"],
    ],
    phone: [
      ["images/sites/car-dealership-phone.jpg", "Apex Auto House concept website on a phone"],
      ["images/sites/car-detailing-phone.jpg", "Chromejob car detailing concept website on a phone"],
      ["images/sites/restaurant-phone.jpg", "Vela restaurant concept website on a phone"],
      ["images/sites/cafe-phone.jpg", "Little Bean café concept website on a phone"],
      ["images/sites/medical-clinic-phone.jpg", "Northpine Health clinic concept website on a phone"],
      ["images/sites/dental-clinic-phone.jpg", "Smile Club Dental concept website on a phone"],
      ["images/sites/law-firm-phone.jpg", "Whitcombe Lyle LLP concept website on a phone"],
      ["images/sites/music-artist-phone.jpg", "saint vire concept website on a phone"],
      ["images/sites/contractor-phone.jpg", "Ironline Renovations concept website on a phone"],
    ],
  };
  // "any": one piece from the whole portfolio (logos, print work and websites)
  POOL.any = [...POOL.logo, ...POOL.graphic, ...POOL.site];
  const shuffled = {};
  for (const k in POOL) {
    const a = POOL[k].slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    shuffled[k] = a;
  }
  // a business that already has its own place on the page is never picked as well, so
  // nobody sees the same piece twice on one scroll (a site and its phone version count as one)
  const pieceOf = (p) => p.split("/").pop().replace(/(-phone)?\.\w+(\?.*)?$/, "");
  const placed = new Set([...document.querySelectorAll("main img:not([data-random]):not(.showcase img)")].map((i) => pieceOf(i.getAttribute("src"))));
  document.querySelectorAll("img[data-random]").forEach((img) => {
    const list = shuffled[img.dataset.random];
    if (!list?.length) return;
    const [next] = list.splice(Math.max(0, list.findIndex((n) => !placed.has(pieceOf(n[0])))), 1);
    placed.add(pieceOf(next[0]));
    setPic(img, next[0]);
    img.alt = next[1];
    const { size } = picInfo(next[0]);
    if (size) { // its real shape, so its space is held before it arrives
      [img.width, img.height] = size;
      img.closest(".story-piece")?.style.setProperty("--ar", (size[0] / size[1]).toFixed(4));
    }
    if (next[2]) img.closest(".mk")?.style.setProperty("--bg", next[2]);
    const cap = img.closest("figure")?.querySelector("[data-random-cap]");
    if (cap) cap.textContent = next[1];
  });

  // ---------- THE FLIPPING WORD (hero) ----------
  // Every few seconds the first word changes, each time in another font. It stays
  // black like the rest of the heading. 3 words and 5 fonts, so the pairings keep
  // changing. EDIT: words and fonts.
  const flip = document.querySelector(".flip");
  if (flip) {
    const word = flip.querySelector(".flip-word");
    const WORDS = ["Websites", "Graphics", "Designs"];
    // all upright: no italic words in the heading
    const FONTS = [
      { family: '"DM Serif Display"', weight: 400 },
      { family: '"Space Grotesk"', weight: 700 },
      { family: '"Bricolage Grotesque"', weight: 800 },
      { family: '"DM Sans"', weight: 800 },
      { family: '"Bricolage Grotesque"', weight: 600 },
    ];
    let n = 0;
    const style = (k) => {
      const f = FONTS[k % FONTS.length];
      word.style.fontFamily = `${f.family}, var(--serif)`;
      word.style.fontWeight = f.weight;
      word.style.fontStyle = f.style || "normal";
      word.style.fontStretch = f.stretch || "normal";
    };
    const fit = () => { flip.style.width = word.getBoundingClientRect().width + "px"; };
    // fonts only download when first used, so fetch them all now; the width is
    // measured once the word's own font is in, or the gap after it comes out wrong
    const spec = (f) => `${f.style || "normal"} ${f.weight} 1em ${f.family}`;
    const ready = (f) => (document.fonts ? document.fonts.load(spec(f)).catch(() => {}) : Promise.resolve());
    FONTS.forEach(ready);
    style(0);
    document.fonts?.ready.then(fit);
    setInterval(() => {
      if (isStill() || document.hidden) return;
      n++;
      word.classList.add("out");
      setTimeout(() => {
        word.textContent = WORDS[n % WORDS.length];
        style(n);
        word.classList.remove("out");
        word.classList.add("enter");
        fit();
        ready(FONTS[n % FONTS.length]).then(fit);
        requestAnimationFrame(() => requestAnimationFrame(() => word.classList.remove("enter")));
      }, 350);
    }, 3000);
    addEventListener("resize", fit);
  }

  // ---------- RIBBONS ----------
  // Each .ribbon has data-pts: points as fractions of its box ("x,y x,y ..."), and
  // data-tone. Optional: data-front, the stretches of its length that pass in front of
  // the text ("0.3-0.6 0.8-1", where 0 is its start and 1 its end; pick switch points
  // that sit outside the letters), data-w (thickness in px), data-amp (wriggle).
  const TONES = {
    sun: ["#ffd12e", "#ff9a3d", "#e0701f"], rose: ["#f0283a", "#ff7ab8", "#b3123a"],
    iris: ["#2e69ff", "#9b58ff", "#2a2fb0"], fern: ["#22c866", "#14c2c4", "#0f7f6b"],
  };
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  // smooth curve through the points. Centripetal Catmull-Rom: it never makes sharp
  // kinks or little knots, even where points are close together
  const curve = (p) => {
    const f = (n) => n.toFixed(1);
    let d = `M${f(p[0][0])},${f(p[0][1])}`;
    for (let i = 0; i < p.length - 1; i++) {
      const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
      const t = (a, b) => Math.max(1e-3, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])));
      const d1 = p0 === p1 ? t(p1, p2) : t(p0, p1), d2 = t(p1, p2), d3 = p3 === p2 ? t(p1, p2) : t(p2, p3);
      const b1 = [0, 1].map((k) => (d1 * d1 * p2[k] - d2 * d2 * p0[k] + (2 * d1 * d1 + 3 * d1 * d2 + d2 * d2) * p1[k]) / (3 * d1 * (d1 + d2)));
      const b2 = [0, 1].map((k) => (d3 * d3 * p1[k] - d2 * d2 * p3[k] + (2 * d3 * d3 + 3 * d3 * d2 + d2 * d2) * p2[k]) / (3 * d3 * (d3 + d2)));
      d += ` C${f(b1[0])},${f(b1[1])} ${f(b2[0])},${f(b2[1])} ${f(p2[0])},${f(p2[1])}`;
    }
    return d;
  };
  const nums = (s) => (s || "").trim().split(/\s+/).filter(Boolean).map((g) => g.split(",").map(Number));
  let uid = 0;

  const ribbons = [...document.querySelectorAll(".ribbon")].map((box) => {
    const id = "rb" + uid++;
    const tone = TONES[box.dataset.tone] || TONES.sun;
    const back = el("svg", { class: "rb-back", "aria-hidden": "true", focusable: "false" }, box);
    const front = el("svg", { class: "rb-front", "aria-hidden": "true", focusable: "false" }, box);
    const r = { box, id, tone, back, front, pts: nums(box.dataset.pts), fronts: (box.dataset.front || "").trim().split(/\s+/).filter(Boolean).map((g) => g.split("-").map(Number)),
      wBase: +box.dataset.w || 30, amp: +(box.dataset.amp ?? 1), auto: box.hasAttribute("data-auto"),
      paths: [], fpaths: [], p: 0, shown: false, phase: Math.random() * 6,
      sc: !!box.closest(".showcase") }; // the showcase draws its own (SHOWCASE below)
    return r;
  });

  const buildRibbon = (r) => {
    const W = r.box.clientWidth, H = r.box.clientHeight;
    if (!W || !H) return;
    r.W = W; r.H = H; r.lite = isLite();
    r.w = r.wBase * clamp(W / 1300, .6, 1.1);
    const w = r.w;
    r.paths = []; r.fpaths = [];
    for (const svg of [r.back, r.front]) {
      svg.textContent = "";
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      const isFront = svg === r.front;
      const sid = r.id + (isFront ? "f" : "b");
      const defs = el("defs", {}, svg);
      const g = el("linearGradient", { id: sid + "g", gradientUnits: "userSpaceOnUse", x1: 0, y1: 0, x2: W, y2: H * .4 }, defs);
      el("stop", { offset: "0", "stop-color": r.tone[0] }, g);
      el("stop", { offset: "1", "stop-color": r.tone[1] }, g);
      const layer = svg;
      // lite mode leaves out the blurred shadow: re-blurring it as the ribbon draws
      // in is the heaviest thing on the page for an older graphics card
      if (!isFront && !r.lite) {
        // the shadow only needs a margin around the box, not three times its size:
        // a smaller area is much less for the graphics card to blur
        const f = el("filter", { id: sid + "s", filterUnits: "userSpaceOnUse", x: -W * .25, y: -H * .25, width: W * 1.5, height: H * 1.5 }, defs);
        el("feGaussianBlur", { stdDeviation: (w * .3).toFixed(1) }, f);
      }
      const P = (attrs) => {
        const p = el("path", Object.assign({ fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }, attrs), layer);
        (isFront ? r.fpaths : r.paths).push(p);
        return p;
      };
      // the line, then (behind the text only) a small soft shadow under it
      if (!isFront && !r.lite) P({ stroke: "#000", "stroke-opacity": .18, "stroke-width": w, transform: `translate(0 ${(w * .4).toFixed(1)})`, filter: `url(#${sid}s)` });
      P({ stroke: `url(#${sid}g)`, "stroke-width": w });
    }
    drawRibbon(r, true);
  };

  // The curve and its length are worked out once, when the ribbon is built. While
  // scrolling, only two cheap things change: how much of it is drawn (the dash offset,
  // and only while it's drawing in) and a gentle drift of the whole ribbon (a transform,
  // which the graphics card handles without redrawing anything).
  const drawRibbon = (r, force) => {
    if (!r.W) return;
    if (force) {
      const d = curve(r.pts.map(([x, y]) => [x * r.W, y * r.H]));
      [...r.paths, ...r.fpaths].forEach((p) => p.setAttribute("d", d));
      r.L = r.paths[0].getTotalLength();
    }
    const draw = Math.round(r.draw * 1000) / 1000;
    if (!force && draw === r.drawn) return;
    const L = r.L, D = L * draw;
    r.paths.forEach((p) => {
      p.setAttribute("stroke-dasharray", `${L.toFixed(1)} ${L.toFixed(1)}`);
      p.setAttribute("stroke-dashoffset", (L - D).toFixed(1));
    });
    // the front copy shows only its stretches (as far as the ribbon has drawn so far)
    const dash = [0];
    let pos = 0;
    r.fronts.forEach(([a, b]) => {
      const st = a * L, en = Math.min(b * L, D);
      if (en <= st) return;
      dash.push(st - pos, en - st);
      pos = en;
    });
    dash.push(L);
    r.fpaths.forEach((p) => {
      p.style.display = dash.length > 2 ? "" : "none";
      p.setAttribute("stroke-dasharray", dash.map((n) => n.toFixed(1)).join(" "));
    });
    r.drawn = draw;
  };


  // how far each ribbon is drawn: it draws itself in as its section scrolls into
  // view, and drifts gently as you scroll on.
  const measureRibbons = () => ribbons.forEach((r) => { r.span = span(r.box); });
  const updateRibbons = (y) => {
    const still = isStill();
    ribbons.forEach((r) => {
      if (!r.span || r.sc) return;
      const top = r.span.top - y;
      if (top + r.span.h < -200 || top > VH + 200) return;
      const enter = clamp((VH - top) / (VH * .55 + r.span.h * .45));
      r.draw = still ? 1 : r.auto ? (r.introDraw ?? 1) : enter;
      drawRibbon(r);
      const drift = still || r.lite ? 0 : ((VH - top) / (VH + r.span.h) - .5) * r.amp * -14;
      const tf = `translate3d(0,${drift.toFixed(1)}px,0)`;
      if (tf !== r.tf) { r.tf = tf; r.back.style.transform = tf; r.front.style.transform = tf; }
    });
  };
  // the hero's ribbon draws itself in once when the page opens
  const intro = () => {
    const r = ribbons.find((x) => x.auto);
    if (!r) return;
    if (isStill()) { r.introDraw = 1; return; }
    const start = performance.now(), dur = 1800;
    const step = (now) => {
      const k = clamp((now - start) / dur);
      r.introDraw = 1 - Math.pow(1 - k, 3);
      updateRibbons(scrollY);
      if (k < 1) requestAnimationFrame(step);
    };
    r.introDraw = 0;
    requestAnimationFrame(step);
  };

  // ---------- TONE: the colour of the moment follows the section in view ----------
  const toned = [...document.querySelectorAll("main [data-tone]")].filter((s) => s.matches("section, .svc-item"));
  let tonedSpans = [];
  const measureTone = () => { tonedSpans = toned.map((s) => ({ s, ...span(s) })); };
  const updateTone = (y) => {
    const mid = y + VH * .5;
    let current = null;
    tonedSpans.forEach((t) => { if (t.top <= mid && t.top + t.h >= mid) current = t.s; });
    if (current && root.dataset.tone !== current.dataset.tone) root.dataset.tone = current.dataset.tone;
  };

  // ---------- 02 SERVICES: a meter fills as each one scrolls past ----------
  const svcItems = [...document.querySelectorAll(".svc-item")];
  let svcSpans = [];
  // The meter's fill is moved directly. (Setting a CSS variable on the whole item
  // made the browser re-check the style of everything inside it on every frame.)
  const measureSvc = () => { svcSpans = svcItems.map((s) => ({ s, fill: s.querySelector(".meter i"), ...span(s), v: "" })); };
  const updateSvc = (y) => svcSpans.forEach((t) => {
    const v = clamp((y + VH * .5 - t.top) / t.h).toFixed(3);
    if (v !== t.v && t.fill) { t.v = v; t.fill.style.transform = `scaleX(${v})`; }
  });

  // ---------- 03 CASES: scrolling down moves the row of cases sideways ----------
  const cases = document.querySelector(".cases");
  const track = cases?.querySelector(".track");
  const caseCards = track ? [...track.children] : [];
  const nowEl = cases?.querySelector("[data-case-now]");
  const barFill = cases?.querySelector(".bar i");
  let casesP = "", casesNow = "";
  const sizeCases = () => {
    if (!cases) return;
    if (isStill() || narrow.matches) { cases.style.height = ""; track.style.transform = ""; return; }
    // how far the row reaches past the screen: the right edge of the last card, plus the side padding
    const last = track.lastElementChild;
    const pad = parseFloat(getComputedStyle(track).paddingRight) || 0;
    const extra = Math.max(0, last.offsetLeft + last.offsetWidth + pad - track.clientWidth);
    cases.style.height = `${VH + extra}px`;
    cases.dataset.extra = extra;
  };
  let casesTop = 0, casesExtra = 0;
  const measureCases = () => { if (cases) { casesTop = pageTop(cases); casesExtra = +cases.dataset.extra || 0; } };
  const updateCases = (y) => {
    if (!cases) return;
    const still = isStill() || narrow.matches;
    let p;
    if (still) {
      p = track.scrollLeft / Math.max(1, track.scrollWidth - track.clientWidth);
    } else {
      p = clamp((y - casesTop) / Math.max(1, casesExtra));
      track.style.transform = `translate3d(${(-p * casesExtra).toFixed(1)}px,0,0)`;
    }
    // only touch the page when something actually changed: rewriting the counter's
    // text (even with the same number) makes the browser lay the page out again
    const ps = p.toFixed(3);
    if (ps !== casesP) { casesP = ps; if (barFill) barFill.style.transform = `scaleX(${ps})`; }
    const now = String(Math.min(caseCards.length - 1, Math.round(p * (caseCards.length - 2)) + 1)).padStart(2, "0");
    if (nowEl && now !== casesNow) { casesNow = now; nowEl.textContent = now; }
  };
  track?.addEventListener("scroll", () => updateCases(scrollY), { passive: true });
  // moving through the cards with the keyboard: scroll the page to where that card is in view
  track?.addEventListener("focusin", (e) => {
    const card = e.target.closest(".case");
    if (!card || !card.matches(":focus-visible") || isStill() || narrow.matches) return;
    requestAnimationFrame(() => {
      const spare = Math.max(0, track.clientWidth - card.offsetWidth) / 2;
      scrollTo({ top: pageTop(cases) + clamp(card.offsetLeft - spare, 0, +cases.dataset.extra || 0), behavior: "instant" });
    });
  });

  // ---------- 04 PROCESS: the step in the middle of the screen lights up ----------
  // (each list of steps on a page counts on its own)
  const stepGroups = [...document.querySelectorAll(".steps")].map((ol) => ({
    steps: [...ol.querySelectorAll(".step")],
    counter: ol.closest(".process-grid")?.querySelector(".counter"),
  }));
  const measureSteps = () => stepGroups.forEach((g) => { g.tops = g.steps.map(pageTop); g.on = -1; });
  const updateSteps = (y) => stepGroups.forEach((g) => {
    if (!g.tops) return;
    let on = 0;
    g.tops.forEach((t, i) => { if (t - y < VH * .6) on = i; });
    if (on === g.on) return; // nothing changed
    g.on = on;
    g.steps.forEach((s, i) => s.classList.toggle("on", i <= on));
    g.counter?.style.setProperty("--step", on);
  });

  // ---------- 05 PRICING ----------
  const pricing = document.querySelector(".pricing");
  if (pricing) {
    // a pricing block with tabs (several services), or just one service's packages
    const tabs = [...pricing.querySelectorAll('.seg [role="tab"]')];
    const pill = pricing.querySelector(".seg-pill");
    const panels = tabs.length ? tabs.map((t) => document.getElementById(t.getAttribute("aria-controls"))) : [...pricing.querySelectorAll(".price-panel")];
    const care = pricing.querySelector(".switch");
    const sumAmt = pricing.querySelector("[data-sum]");
    const sumName = pricing.querySelector("[data-sum-name]");
    const sumCare = pricing.querySelector("[data-sum-care]");
    const money = (n) => "$" + n.toLocaleString("en-CA");
    let shown = 0;
    const animateTo = (target) => {
      if (isStill()) { sumAmt.textContent = money(target); shown = target; return; }
      const from = shown, start = performance.now();
      const step = (now) => {
        const k = clamp((now - start) / 600), e = 1 - Math.pow(1 - k, 3);
        sumAmt.textContent = money(Math.round(from + (target - from) * e));
        if (k < 1) requestAnimationFrame(step); else shown = target;
      };
      requestAnimationFrame(step);
    };
    const update = () => {
      const panel = panels.find((p) => !p.hidden);
      const pick = panel.querySelector("input:checked") || panel.querySelector("input");
      pick.checked = true;
      animateTo(+pick.value);
      sumName.textContent = pick.dataset.name;
      sumCare.hidden = care.getAttribute("aria-checked") !== "true";
    };
    const movePill = () => {
      const t = tabs.find((x) => x.getAttribute("aria-selected") === "true");
      if (!t || !pill) return;
      pill.style.width = t.offsetWidth + "px";
      pill.style.transform = `translateX(${t.offsetLeft}px)`;
    };
    const select = (i, focus) => {
      tabs.forEach((t, k) => {
        t.setAttribute("aria-selected", k === i);
        t.tabIndex = k === i ? 0 : -1;
        panels[k].hidden = k !== i;
      });
      if (focus) tabs[i].focus();
      movePill(); update();
    };
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => select(i));
      t.addEventListener("keydown", (e) => {
        const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (d) { e.preventDefault(); select((i + d + tabs.length) % tabs.length, true); }
      });
    });
    pricing.querySelectorAll(".tier input").forEach((i) => i.addEventListener("change", update));
    care.addEventListener("click", () => { care.setAttribute("aria-checked", care.getAttribute("aria-checked") !== "true"); update(); });
    addEventListener("resize", movePill);
    document.fonts?.ready.then(movePill);
    if (tabs.length) select(0); else update();
  }

  // ---------- HERO COLLAGE: pieces drift apart as you scroll, and lean toward the pointer ----------
  const collage = [...document.querySelectorAll(".collage [data-depth]")];
  let px = 0, py = 0;
  const updateCollage = (y = scrollY) => {
    if (!collage.length) return;
    if (isStill()) { collage.forEach((c) => (c.style.transform = "")); return; }
    if (y > VH * 1.5) return; // scrolled well past it
    const s = Math.min(y, VH);
    collage.forEach((c) => {
      const d = +c.dataset.depth;
      c.style.transform = `translate3d(${(px * d * 18).toFixed(1)}px, ${(-s * d * .35 + py * d * 14).toFixed(1)}px, 0)`;
    });
  };
  if (collage.length && matchMedia("(hover: hover)").matches) {
    // the pointer only moves the collage, in its own frame, not the whole scroll loop
    let pTick = false;
    addEventListener("pointermove", (e) => {
      if (isLite()) return;
      px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5;
      if (!pTick) { pTick = true; requestAnimationFrame(() => { pTick = false; updateCollage(); }); }
    }, { passive: true });
  }

  // ---------- things rise in as they come into view ----------
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -12% 0px" });
  document.querySelectorAll(".rise, .shot.clip, .shot, .feats").forEach((n) => io.observe(n));
  document.querySelectorAll(".feats").forEach((f) => [...f.children].forEach((c, i) => c.style.setProperty("--i", i)));

  // ---------- PORTFOLIO: the category bar follows along, and old ?tab= links still land ----------
  const catLinks = [...document.querySelectorAll(".cat-nav a")];
  const cats = catLinks.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  let catTops = [], catOn = -1;
  const measureCats = () => { catTops = cats.map(pageTop); catOn = -1; };
  const updateCats = (y) => {
    if (!catTops.length) return;
    let on = 0;
    catTops.forEach((t, i) => { if (t - y < VH * .4) on = i; });
    if (on !== catOn) { catOn = on; catLinks.forEach((a, i) => a.classList.toggle("on", i === on)); }
  };
  const OLD_TABS = { web: "#websites", design: "#logos", graphic: "#graphics" };
  const tab = new URLSearchParams(location.search).get("tab");
  if (tab && OLD_TABS[tab] && document.querySelector(OLD_TABS[tab])) {
    addEventListener("load", () => document.querySelector(OLD_TABS[tab]).scrollIntoView());
  }

  // ---------- GUIDES & POLICIES: the contents list shows where you are ----------
  const tocLinks = [...document.querySelectorAll(".toc a")];
  const tocHeads = tocLinks.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  let tocTops = [], tocOn = -1;
  const measureToc = () => { tocTops = tocHeads.map(pageTop); tocOn = -1; };
  const updateToc = (y) => {
    if (!tocTops.length) return;
    let on = 0;
    tocTops.forEach((t, i) => { if (t - y < VH * .3) on = i; });
    if (on !== tocOn) { tocOn = on; tocLinks.forEach((a, i) => a.classList.toggle("on", i === on)); }
  };

  // ---------- STORY MOTION: type and pictures bend a little as they move ----------
  // Three things, all transforms written straight onto small elements (site.css, "STORY MOTION"):
  //  - stages: a big statement centre stage that plays its arrival once (below)
  //  - bands: two rows of huge words slide past in opposite directions
  //  - pictures arrive stretched and tilted, and lean with the speed of the scroll
  //    (headings, including the home headline, stay still: plain type reads better)
  // Nothing bends with Reduce motion on or on a slower computer (lite).
  const motionOn = () => !isStill() && !isLite();
  // where an element sits in the page, ignoring its own transform (so the bend never
  // feeds back into the measurement)
  const layoutTop = (n) => { let t = 0; for (; n; n = n.offsetParent) t += n.offsetTop; return t; };
  const ease = (k) => 1 - Math.pow(1 - k, 3);
  const f2 = (n) => n.toFixed(2);
  const set = (o, tf) => { if (tf !== o.tf) { o.tf = tf; o.el.style.transform = tf; } };
  // stages: the big statement plays its arrival once, the first time it's well into view
  // (site.css, "STAGE"), then rests. Nothing about it follows the scroll.
  const stageIO = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.closest(".stage").classList.add("play"); stageIO.unobserve(e.target); }
  }), { threshold: .5 });
  // watched by its words, so it starts once they're on screen, not when the section's edge is
  document.querySelectorAll(".stage .stage-type").forEach((t) => stageIO.observe(t));
  const bands = [...document.querySelectorAll(".band")].map((b) => ({ b, rows: [...b.querySelectorAll(".band-row")].map((el) => ({ el })) }));
  const pics = [...document.querySelectorAll("main .shot, main .site-view")].filter((el) => !el.closest(".svc-copy, .cases-pin")).map((el) => ({ el }));
  const motionAll = () => [...bands.flatMap((g) => g.rows), ...pics];
  let motionWas = null;
  const measureMotion = () => {
    const on = motionOn();
    if (!on && motionWas !== false) motionAll().forEach((o) => { o.tf = ""; o.el.style.transform = ""; });
    motionWas = on;
    bands.forEach((g) => { g.top = layoutTop(g.b); g.h = g.b.offsetHeight; });
    pics.forEach((o) => { o.top = layoutTop(o.el); o.h = o.el.offsetHeight; });
  };
  // the speed of the scroll, smoothed: it eases back to nothing when you stop
  let lastY = scrollY, lastT = performance.now(), vel = 0;
  const updateMotion = (y) => {
    if (!motionWas) return false;
    const now = performance.now(), dt = Math.max(8, now - lastT);
    const raw = clamp((y - lastY) / dt, -6, 6); // px per ms
    lastY = y; lastT = now;
    vel += (raw - vel) * .22;
    if (Math.abs(vel) < .004) vel = 0;
    const lean = clamp(-vel * 1.1, -3.2, 3.2); // degrees, for pictures
    const near = (o) => o.top - y < VH + 120 && o.top + o.h - y > -120;

    // bands: the rows slide while the band crosses the screen, and slant with speed
    bands.forEach((g) => {
      if (!near(g)) return;
      const p = clamp((y + VH - g.top) / (VH + g.h));
      g.rows.forEach((o, i) => {
        const x = i % 2 ? -46 + p * 30 : -4 - p * 30;
        set(o, `translate3d(${f2(x)}%,0,0) skewX(${f2(clamp(-vel * 7, -14, 14) * (i % 2 ? -1 : 1))}deg)`);
      });
    });

    // pictures: tip forward and stretch as they rise into view, and lean a little with speed
    pics.forEach((o) => {
      if (!near(o)) return;
      const a = Math.pow(1 - clamp((y + VH - o.top) / (VH * .6)), 2);
      set(o, a < .001 && !lean ? "" : `perspective(1400px) rotateX(${f2(a * 18)}deg) skewY(${f2(lean * .5)}deg) scale(${f2(1 - a * .05)},${f2(1 + a * .07)})`);
    });

    return vel !== 0; // still easing: ask for another frame
  };

  // ---------- SHOWCASE: my work, one kind at a time (site.css, "SHOWCASE") ----------
  // In each act the word grows to fill the screen, moves to the top and shrinks, three
  // columns of pictures rise in and slide (data-dir: the middle one up, the outer two
  // down), then a line on why it's worth having appears and it all fades before the next act.
  // Measured once per size; each frame only writes transforms and opacity on the word,
  // the columns, the three strips and the quote of the act on screen.
  const showcase = document.querySelector(".showcase");
  const scActs = showcase ? [...showcase.querySelectorAll(".sc-act")].map((el) => ({
    el, word: { el: el.querySelector(".sc-word") }, cols: { el: el.querySelector(".sc-cols") }, quote: { el: el.querySelector(".sc-quote") },
    strips: [...el.querySelectorAll(".sc-col")].map((c, i) => ({ el: c.querySelector(".sc-strip"), up: c.dataset.dir === "up", i })),
    rb: ribbons.find((r) => r.box.closest(".sc-act") === el),
  })) : [];
  const scParts = (a) => [a.word, a.cols, a.quote, ...a.strips];
  let scOn = false;
  const scLerp = (a, b, k) => a + (b - a) * k;
  const easeIO = (k) => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const measureShowcase = () => {
    if (!showcase) return;
    const on = !isStill();
    if (on !== scOn) {
      scOn = on;
      showcase.classList.toggle("sc-on", on);
      scActs.forEach((a) => scParts(a).forEach((o) => { o.tf = o.op = undefined; o.el.style.transform = ""; o.el.style.opacity = ""; }));
    }
    if (!on) return;
    // the ribbons were hidden until now: build them at their new size
    scActs.forEach((a) => { if (a.rb && (a.rb.box.clientWidth !== a.rb.W || a.rb.box.clientHeight !== a.rb.H || a.rb.lite !== isLite())) { buildRibbon(a.rb); a.rb.op = a.rb.tf = undefined; } });
    const VW = document.documentElement.clientWidth;
    const navH = nav ? nav.offsetHeight : 72;
    scActs.forEach((a) => {
      a.top = layoutTop(a.el); a.h = a.el.offsetHeight;
      const w0 = a.word.el.offsetWidth, h0 = a.word.el.offsetHeight, base = parseFloat(getComputedStyle(a.word.el).fontSize) || 1;
      a.sBig = Math.min(VW * .92 / w0, VH * .7 / h0);
      a.sStart = Math.min(a.sBig * .5, clamp(VW * .07, 40, 104) / base);
      a.sTop = Math.min(a.sBig, clamp(VW * .085, 46, 150) / base, VW * .9 / w0);
      a.tyTop = navH + 10 + h0 * a.sTop / 2 - VH / 2;
      const band = navH + 10 + h0 * a.sTop + 18; // the strips start just under the word
      a.T = VH * 1.05; // how far a strip travels through the act
      // copies of the tiles, so each strip stays taller than the screen the whole way
      const need = VH + a.T + VH * .35;
      a.strips.forEach((st) => {
        const orig = [...st.el.children].filter((n) => !n.classList.contains("sc-clone"));
        for (let k = 0; st.el.offsetHeight < need && k < 40; k++) {
          const c = orig[k % orig.length].cloneNode(true);
          c.classList.add("sc-clone"); c.setAttribute("aria-hidden", "true");
          c.querySelectorAll("img").forEach((im) => { im.alt = ""; });
          st.el.appendChild(c);
        }
        st.start = band + [VH * .04, VH * .22, VH * .12][st.i % 3]; // unaligned
      });
    });
  };
  const scSet = (o, tf, op) => {
    if (tf !== o.tf) { o.tf = tf; o.el.style.transform = tf; }
    if (op !== o.op) { o.op = op; o.el.style.opacity = op; }
  };
  const updateShowcase = (y) => {
    if (!scOn) return;
    scActs.forEach((a) => {
      if (a.top - y > VH || a.top + a.h - y < 0) return;
      const p = clamp((y - a.top) / Math.max(1, a.h - VH));
      const out = 1 - clamp((p - .88) / .1);
      // the word: grows, holds, then moves up and shrinks
      const grow = ease(clamp(p / .2)), move = easeIO(clamp((p - .26) / .16));
      const s = scLerp(scLerp(a.sStart, a.sBig, grow), a.sTop, move);
      scSet(a.word, `translate(-50%,-50%) translate3d(0,${(move * a.tyTop).toFixed(1)}px,0) scale(${s.toFixed(4)})`, (clamp(p / .04) * out).toFixed(3));
      // the columns rise in (fading in, since the strips that move down reach above
      // their column), dim behind the quote, then fade
      const rise = ease(clamp((p - .26) / .18));
      scSet(a.cols, `translate3d(0,${((1 - rise) * VH * .8).toFixed(1)}px,0)`, (clamp((p - .26) / .08) * (1 - .84 * clamp((p - .64) / .1)) * out).toFixed(3));
      // the strips slide the whole time they're showing
      const q = clamp((p - .26) / .74);
      a.strips.forEach((st) => {
        const ty = st.up ? st.start - q * a.T : st.start - a.T + q * a.T;
        scSet(st, `translate3d(0,${ty.toFixed(1)}px,0)`, "");
      });
      // the ribbon draws in as the columns arrive and winds on through them, then fades before the quote arrives
      if (a.rb && a.rb.W) {
        const rb = a.rb;
        rb.draw = ease(clamp((p - .3) / .42));
        drawRibbon(rb);
        const op = (clamp((p - .28) / .06) * (1 - clamp((p - .62) / .08))).toFixed(3); // gone before the quote
        const tf = rb.lite ? "" : `translate3d(0,${((.5 - q) * 70).toFixed(1)}px,0)`;
        if (op !== rb.op) { rb.op = op; rb.back.style.opacity = op; rb.front.style.opacity = op; }
        if (tf !== rb.tf) { rb.tf = tf; rb.back.style.transform = tf; rb.front.style.transform = tf; }
      }
      // the quote
      const qi = ease(clamp((p - .66) / .1));
      scSet(a.quote, `translate3d(-50%,calc(-50% + ${((1 - qi) * 40).toFixed(1)}px),0)`, (qi * out).toFixed(3));
    });
  };

  // ---------- one loop for everything that follows the scroll ----------
  // Each frame reads scrollY once and only writes; nothing in here measures the page.
  let ticking = false;
  const frame = () => {
    ticking = false;
    const y = scrollY;
    updateNav(y); updateTone(y); updateSvc(y); updateCases(y); updateSteps(y); updateRibbons(y); updateCollage(y); updateCats(y); updateToc(y); updateShowcase(y);
    if (updateMotion(y)) requestTick();
  };
  function requestTick() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  addEventListener("scroll", requestTick, { passive: true });
  // measure everything in one go (all reads together, then one frame of writes)
  const measure = () => {
    VH = innerHeight;
    measureShowcase(); // first: it can switch the showcase between plain and pinned, which moves everything below
    measureNav(); measureTone(); measureSvc(); measureCases(); measureSteps(); measureRibbons(); measureCats(); measureToc(); measureMotion();
  };
  // rebuild a ribbon only when its box has actually changed size
  const rebuildRibbons = () => ribbons.forEach((r) => { if (r.box.clientWidth !== r.W || r.box.clientHeight !== r.H || r.lite !== isLite()) buildRibbon(r); });
  const relayout = () => { VH = innerHeight; sizeCases(); rebuildRibbons(); measure(); frame(); };
  let rt;
  addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(relayout, 120); });
  new MutationObserver(() => { relayout(); }).observe(root, { attributes: true, attributeFilter: ["class", "data-text"] });
  // pictures arriving or sections drawing in later change the page's height: measure again
  let mt;
  if ("ResizeObserver" in window) new ResizeObserver(() => { clearTimeout(mt); mt = setTimeout(() => { measure(); requestTick(); }, 100); }).observe(document.body);

  // ---------- LITE MODE: does this computer keep up? ----------
  // While the visitor scrolls, count how often the screen misses its next frame. A
  // computer that misses many of them (an older laptop on a sharp screen, say) gets
  // .lite, and this browser remembers it for 30 days (boot.js). Newer computers and
  // phones stay far under the bar, so they never see lite mode. A screen that simply
  // runs at a lower rate (a battery saver capping it at 30 a second) isn't counted as
  // slow: only frames well over its own steady rate are. Not measured when ?lite= has
  // chosen already, or with Reduce motion on (nothing moves then anyway).
  const liteSaved = (() => { try { return localStorage.getItem("lite") || ""; } catch (e) { return "off"; } })();
  if (!isLite() && liteSaved !== "on" && liteSaved !== "off") {
    const WINDOW = 120;     // frames per verdict (about 2 seconds of scrolling)
    const SLOW_SHARE = .35; // lite when more than this share of frames came late
    let gaps = [], last = 0, until = 0, running = false, goodWindows = 0, done = false, armed = false;
    const verdict = () => {
      const base = Math.max(6, Math.min(...gaps)); // the screen's own frame time
      const late = Math.max(28, base * 1.7);
      const share = gaps.filter((g) => g > late).length / gaps.length;
      gaps = [];
      if (share > SLOW_SHARE) {
        done = true;
        try { localStorage.setItem("lite", "auto:" + (Date.now() + 30 * 864e5)); } catch (e) {}
        root.classList.add("lite");
      } else if (++goodWindows >= 4) done = true; // clearly fine: stop measuring
    };
    const loop = (now) => {
      if (done) { running = false; return; }
      if (last && !document.hidden && !isStill()) gaps.push(now - last);
      last = now;
      if (gaps.length >= WINDOW) verdict();
      if (now < until && !done) requestAnimationFrame(loop); else { running = false; last = 0; }
    };
    const arm = () => setTimeout(() => { armed = true; }, 1500);
    if (document.readyState === "complete") arm(); else addEventListener("load", arm);
    addEventListener("scroll", () => {
      if (!armed || done) return;
      until = performance.now() + 250;
      if (!running) { running = true; requestAnimationFrame(loop); }
    }, { passive: true });
  }

  relayout();
  intro();
  // fonts and pictures change sizes as they arrive, so measure again once they're in
  document.fonts?.ready.then(relayout);
  addEventListener("load", relayout);
})();
