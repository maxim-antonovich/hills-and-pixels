// Hills & Pixels: site script (2026 redesign)
// Everything here is decoration on top of a page that already works without it:
// with no JavaScript, every section is simply shown in its finished state.
(() => {
  const root = document.documentElement;
  root.classList.add("js");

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
  // motion in the accessibility menu: everything shows finished and nothing is pinned.
  const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
  const isStill = () => motionQuery.matches || root.classList.contains("a11y-motion");
  const syncStill = () => root.classList.toggle("still", isStill());
  syncStill();
  motionQuery.addEventListener?.("change", syncStill);
  new MutationObserver(syncStill).observe(root, { attributes: true, attributeFilter: ["class"] });

  // ---------- BUTTON SHAPES ----------
  // Every button gets its own shape, different on each visit (styles in site.css).
  // "split" needs the button's arrow; cut and slant only suit filled buttons.
  const SHAPES = ["pill", "split", "leaf", "leaf-r", "tab-l", "tab-r", "drop", "arch", "soft", "cut", "slant"];
  const FILLED_ONLY = ["cut", "slant"];
  {
    const mix = () => SHAPES.slice().sort(() => Math.random() - .5);
    let left = mix();
    document.querySelectorAll(".btn").forEach((b) => {
      const filled = !b.classList.contains("btn-line");
      const ok = (sh) => (sh !== "split" || b.querySelector("svg")) && (filled || !FILLED_ONLY.includes(sh));
      if (!left.some(ok)) left = mix();
      const pick = left.find(ok);
      left.splice(left.indexOf(pick), 1);
      b.dataset.shape = pick;
    });
  }

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const vh = () => window.innerHeight;
  const narrow = matchMedia("(max-width: 760px)");

  // ---------- NAV ----------
  const nav = document.querySelector(".nav");
  const darkSections = [...document.querySelectorAll(".dark, .black")];
  const updateNav = () => {
    if (!nav) return;
    nav.classList.toggle("is-scrolled", scrollY > 10);
    const y = nav.offsetHeight / 2;
    nav.classList.toggle("on-dark", darkSections.some((s) => {
      const r = s.getBoundingClientRect();
      return r.top <= y && r.bottom >= y;
    }));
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
    dd.querySelectorAll("[data-preview]").forEach((item) => {
      new Image().src = item.dataset.preview;
      const show = () => {
        dd.querySelectorAll(".dd-item.is-on").forEach((i) => i.classList.remove("is-on"));
        item.classList.add("is-on");
        if (img.getAttribute("src") === item.dataset.preview) return;
        img.classList.add("is-out");
        setTimeout(() => {
          img.src = item.dataset.preview;
          if (cap) cap.textContent = item.dataset.caption || "";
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
  const shuffled = {};
  for (const k in POOL) {
    const a = POOL[k].slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    shuffled[k] = a;
  }
  document.querySelectorAll("img[data-random]").forEach((img) => {
    const next = shuffled[img.dataset.random]?.shift();
    if (!next) return;
    img.src = next[0];
    img.alt = next[1];
    if (next[2]) img.closest(".mk")?.style.setProperty("--bg", next[2]);
  });

  // ---------- THE FLIPPING WORD (hero) ----------
  // Every few seconds the first word changes, each time in another font and colour.
  // 3 words and 5 fonts, so the pairings keep changing. EDIT: words, fonts and colours.
  const flip = document.querySelector(".flip");
  if (flip) {
    const word = flip.querySelector(".flip-word");
    const WORDS = ["Websites", "Graphics", "Designs"];
    const FONTS = [
      { family: '"DM Serif Display"', weight: 400 },
      { family: '"Instrument Serif"', weight: 400, style: "italic" },
      { family: '"Fraunces"', weight: 600, style: "italic" },
      { family: '"Bricolage Grotesque"', weight: 800, stretch: "75%" },
      { family: '"Playfair Display"', weight: 700, style: "italic" },
    ];
    const COLOURS = ["#0d0d0d", "#e3173a", "#2c55f0", "#0d9f57", "#ea7a00", "#8a3cf0"];
    let n = 0;
    const style = (k) => {
      const f = FONTS[k % FONTS.length];
      word.style.fontFamily = `${f.family}, var(--serif)`;
      word.style.fontWeight = f.weight;
      word.style.fontStyle = f.style || "normal";
      word.style.fontStretch = f.stretch || "normal";
      word.style.color = COLOURS[k % COLOURS.length];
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
      paths: [], fpaths: [], p: 0, shown: false, phase: Math.random() * 6 };
    return r;
  });

  const buildRibbon = (r) => {
    const W = r.box.clientWidth, H = r.box.clientHeight;
    if (!W || !H) return;
    r.W = W; r.H = H;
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
      if (!isFront) {
        const f = el("filter", { id: sid + "s", filterUnits: "userSpaceOnUse", x: -W, y: -H, width: W * 3, height: H * 3 }, defs);
        el("feGaussianBlur", { stdDeviation: (w * .3).toFixed(1) }, f);
      }
      const P = (attrs) => {
        const p = el("path", Object.assign({ fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }, attrs), layer);
        (isFront ? r.fpaths : r.paths).push(p);
        return p;
      };
      // the line, then (behind the text only) a small soft shadow under it
      if (!isFront) P({ stroke: "#000", "stroke-opacity": .18, "stroke-width": w, transform: `translate(0 ${(w * .4).toFixed(1)})`, filter: `url(#${sid}s)` });
      P({ stroke: `url(#${sid}g)`, "stroke-width": w });
    }
    drawRibbon(r, true);
  };

  const drawRibbon = (r, force) => {
    if (!r.W) return;
    const t = r.p * 2.2 + r.phase;
    const a = r.amp * Math.min(r.W, r.H) * .022;
    const pts = r.pts.map(([x, y], i) => [
      x * r.W + Math.sin(t + i * 1.7) * a,
      y * r.H + Math.cos(t * .8 + i * 1.3) * a,
    ]);
    const d = curve(pts);
    if (!force && d === r.d && r.drawn === r.draw) return;
    r.d = d;
    [...r.paths, ...r.fpaths].forEach((p) => p.setAttribute("d", d));
    const L = r.paths[0].getTotalLength(), D = L * r.draw;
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
    r.drawn = r.draw;
  };

  const buildAll = () => ribbons.forEach(buildRibbon);

  // how far each ribbon is drawn: it draws itself in as its section scrolls into
  // view, and keeps wriggling slowly as you scroll on
  const updateRibbons = () => {
    const still = isStill();
    ribbons.forEach((r) => {
      const b = r.box.getBoundingClientRect();
      if (b.bottom < -200 || b.top > vh() + 200) return;
      const enter = clamp((vh() - b.top) / (vh() * .55 + b.height * .45));
      r.p = (vh() - b.top) / (vh() + b.height);
      r.draw = still ? 1 : r.auto ? (r.introDraw ?? 1) : enter;
      if (still) r.p = .4;
      drawRibbon(r);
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
      updateRibbons();
      if (k < 1) requestAnimationFrame(step);
    };
    r.introDraw = 0;
    requestAnimationFrame(step);
  };

  // ---------- TONE: the colour of the moment follows the section in view ----------
  const toned = [...document.querySelectorAll("main [data-tone]")].filter((s) => s.matches("section, .svc-item"));
  const updateTone = () => {
    const mid = vh() * .5;
    let current = null;
    toned.forEach((s) => { const r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom >= mid) current = s; });
    if (current && root.dataset.tone !== current.dataset.tone) root.dataset.tone = current.dataset.tone;
  };

  // ---------- 01 STORY: words light up as you scroll ----------
  const story = document.querySelector(".story");
  const words = [];
  if (story) {
    const big = story.querySelector(".big");
    const split = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(part); return; }
            const s = document.createElement("span");
            s.className = "w"; s.textContent = part;
            frag.append(s); words.push(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) split(n);
      });
    };
    split(big);
  }
  const storyArt = story ? [...story.querySelectorAll(".story-art figure")] : [];
  const updateStory = () => {
    if (!story) return;
    if (isStill() || narrow.matches) { words.forEach((w) => w.classList.add("lit")); storyArt.forEach((f) => f.classList.add("in")); return; }
    const r = story.getBoundingClientRect();
    const p = clamp(-r.top / (r.height - vh()));
    const n = Math.round(clamp((p - .05) / .7) * words.length);
    words.forEach((w, i) => w.classList.toggle("lit", i < n));
    storyArt.forEach((f, i) => f.classList.toggle("in", p > .12 + i * .14));
  };

  // ---------- 02 SERVICES: a meter fills as each one scrolls past ----------
  const svcItems = [...document.querySelectorAll(".svc-item")];
  const updateSvc = () => svcItems.forEach((s) => {
    const r = s.getBoundingClientRect();
    s.style.setProperty("--p", clamp((vh() * .5 - r.top) / r.height).toFixed(3));
  });

  // ---------- 03 CASES: scrolling down moves the row of cases sideways ----------
  const cases = document.querySelector(".cases");
  const track = cases?.querySelector(".track");
  const caseCards = track ? [...track.children] : [];
  const nowEl = cases?.querySelector("[data-case-now]");
  const sizeCases = () => {
    if (!cases) return;
    if (isStill() || narrow.matches) { cases.style.height = ""; track.style.transform = ""; return; }
    // how far the row reaches past the screen: the right edge of the last card, plus the side padding
    const last = track.lastElementChild;
    const pad = parseFloat(getComputedStyle(track).paddingRight) || 0;
    const extra = Math.max(0, last.offsetLeft + last.offsetWidth + pad - track.clientWidth);
    cases.style.height = `${vh() + extra}px`;
    cases.dataset.extra = extra;
  };
  const updateCases = () => {
    if (!cases) return;
    const still = isStill() || narrow.matches;
    let p;
    if (still) {
      p = track.scrollLeft / Math.max(1, track.scrollWidth - track.clientWidth);
    } else {
      const r = cases.getBoundingClientRect();
      const extra = +cases.dataset.extra || 0;
      p = clamp(-r.top / Math.max(1, extra));
      track.style.transform = `translate3d(${(-p * extra).toFixed(1)}px,0,0)`;
    }
    cases.style.setProperty("--p", p.toFixed(3));
    if (nowEl) nowEl.textContent = String(Math.min(caseCards.length - 1, Math.round(p * (caseCards.length - 2)) + 1)).padStart(2, "0");
  };
  track?.addEventListener("scroll", updateCases, { passive: true });

  // ---------- 04 PROCESS: the step in the middle of the screen lights up ----------
  // (each list of steps on a page counts on its own)
  const stepGroups = [...document.querySelectorAll(".steps")].map((ol) => ({
    steps: [...ol.querySelectorAll(".step")],
    counter: ol.closest(".process-grid")?.querySelector(".counter"),
  }));
  const updateSteps = () => stepGroups.forEach(({ steps, counter }) => {
    let on = 0;
    steps.forEach((s, i) => { if (s.getBoundingClientRect().top < vh() * .6) on = i; });
    steps.forEach((s, i) => s.classList.toggle("on", i <= on));
    counter?.style.setProperty("--step", on);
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
  const updateCollage = () => {
    if (!collage.length) return;
    if (isStill()) { collage.forEach((c) => (c.style.transform = "")); return; }
    const s = Math.min(scrollY, vh());
    collage.forEach((c) => {
      const d = +c.dataset.depth;
      c.style.transform = `translate3d(${(px * d * 18).toFixed(1)}px, ${(-s * d * .35 + py * d * 14).toFixed(1)}px, 0)`;
    });
  };
  if (matchMedia("(hover: hover)").matches) {
    addEventListener("pointermove", (e) => {
      px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5;
      requestTick();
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
  const updateCats = () => {
    if (!cats.length) return;
    let on = 0;
    cats.forEach((c, i) => { if (c.getBoundingClientRect().top < vh() * .4) on = i; });
    catLinks.forEach((a, i) => a.classList.toggle("on", i === on));
  };
  const OLD_TABS = { web: "#websites", design: "#logos", graphic: "#graphics" };
  const tab = new URLSearchParams(location.search).get("tab");
  if (tab && OLD_TABS[tab] && document.querySelector(OLD_TABS[tab])) {
    addEventListener("load", () => document.querySelector(OLD_TABS[tab]).scrollIntoView());
  }

  // ---------- GUIDES & POLICIES: the contents list shows where you are ----------
  const tocLinks = [...document.querySelectorAll(".toc a")];
  const tocHeads = tocLinks.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  const updateToc = () => {
    if (!tocHeads.length) return;
    let on = 0;
    tocHeads.forEach((h, i) => { if (h.getBoundingClientRect().top < vh() * .3) on = i; });
    tocLinks.forEach((a, i) => a.classList.toggle("on", i === on));
  };

  // ---------- one loop for everything that follows the scroll ----------
  let ticking = false;
  const frame = () => {
    ticking = false;
    updateNav(); updateTone(); updateStory(); updateSvc(); updateCases(); updateSteps(); updateRibbons(); updateCollage(); updateCats(); updateToc();
  };
  function requestTick() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  addEventListener("scroll", requestTick, { passive: true });
  let rt;
  const relayout = () => { sizeCases(); buildAll(); frame(); };
  addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(relayout, 120); });
  new MutationObserver(() => { relayout(); }).observe(root, { attributes: true, attributeFilter: ["class", "data-text"] });

  relayout();
  intro();
  // fonts and pictures change sizes as they arrive, so measure again once they're in
  document.fonts?.ready.then(relayout);
  addEventListener("load", relayout);
})();
