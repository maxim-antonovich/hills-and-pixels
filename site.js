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
    const max = document.documentElement.scrollHeight - vh();
    nav.style.setProperty("--read", max > 0 ? (scrollY / max).toFixed(4) : 0);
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
    const img = fig.querySelector("img"), cap = fig.querySelector("figcaption");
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

  // ---------- RIBBONS ----------
  // Each .ribbon has data-pts: points as fractions of its box ("x,y x,y ..."), and
  // data-tone. Optional: data-front (boxes "x,y,w,h ..." where it passes over the
  // text), data-w (thickness in px at full width), data-amp (how much it wriggles).
  // It's drawn as a glossy tube: a soft shadow, the colour, a dark edge and a highlight.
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
  // smooth curve through the points (Catmull-Rom turned into Bézier curves)
  const curve = (p) => {
    let d = `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`;
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c, k = 1 / 6;
      d += ` C${(b[0] + (c[0] - a[0]) * k).toFixed(1)},${(b[1] + (c[1] - a[1]) * k).toFixed(1)}`
        + ` ${(c[0] - (e[0] - b[0]) * k).toFixed(1)},${(c[1] - (e[1] - b[1]) * k).toFixed(1)}`
        + ` ${c[0].toFixed(1)},${c[1].toFixed(1)}`;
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
    const r = { box, id, tone, back, front, pts: nums(box.dataset.pts), fronts: nums(box.dataset.front),
      wBase: +box.dataset.w || 30, amp: +(box.dataset.amp ?? 1), auto: box.hasAttribute("data-auto"),
      paths: [], p: 0, shown: false, phase: Math.random() * 6 };
    return r;
  });

  const buildRibbon = (r) => {
    const W = r.box.clientWidth, H = r.box.clientHeight;
    if (!W || !H) return;
    r.W = W; r.H = H;
    r.w = r.wBase * clamp(W / 1300, .5, 1.15);
    const w = r.w;
    r.paths = [];
    for (const svg of [r.back, r.front]) {
      svg.textContent = "";
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      const isFront = svg === r.front;
      const sid = r.id + (isFront ? "f" : "b");
      const defs = el("defs", {}, svg);
      const g = el("linearGradient", { id: sid + "g", gradientUnits: "userSpaceOnUse", x1: 0, y1: 0, x2: W, y2: H * .4 }, defs);
      el("stop", { offset: "0", "stop-color": r.tone[0] }, g);
      el("stop", { offset: ".55", "stop-color": r.tone[1] }, g);
      el("stop", { offset: "1", "stop-color": r.tone[0] }, g);
      // the tube's own shape, so the shading never spills past its edges
      const mask = el("mask", { id: sid + "m", maskUnits: "userSpaceOnUse", x: -W, y: -H, width: W * 3, height: H * 3 }, defs);
      const mp = el("path", { fill: "none", stroke: "#fff", "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, mask);
      let layer = svg;
      if (isFront) {
        // only the parts listed in data-front are drawn over the text
        const clip = el("clipPath", { id: sid + "c", clipPathUnits: "userSpaceOnUse" }, defs);
        if (!r.fronts.length) el("rect", { width: 0, height: 0 }, clip);
        r.fronts.forEach(([x, y, fw, fh]) => el("rect", { x: x * W, y: y * H, width: fw * W, height: fh * H }, clip));
        layer = el("g", { "clip-path": `url(#${sid}c)` }, svg);
      }
      const P = (attrs, parent = layer) => {
        const p = el("path", Object.assign({ fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }, attrs), parent);
        r.paths.push(p);
        return p;
      };
      r.paths.push(mp);
      // soft shadow: wide, faint strokes below the tube (cheaper than a blur filter). Only
      // behind the text: cut into the front boxes it would show hard edges
      if (!isFront) P({ stroke: "#000", "stroke-opacity": .035, "stroke-width": w * 2.8, transform: `translate(${w * .35} ${w * 1.15})` });
      if (!isFront) P({ stroke: "#000", "stroke-opacity": .04, "stroke-width": w * 1.9, transform: `translate(${w * .25} ${w * .85})` });
      if (!isFront) P({ stroke: "#000", "stroke-opacity": .05, "stroke-width": w * 1.2, transform: `translate(${w * .15} ${w * .55})` });
      P({ stroke: `url(#${sid}g)`, "stroke-width": w });
      const shade = el("g", { mask: `url(#${sid}m)` }, layer);
      P({ stroke: r.tone[2], "stroke-opacity": .55, "stroke-width": w * .55, transform: `translate(${w * .26} ${w * .32})` }, shade);
      P({ stroke: "#fff", "stroke-opacity": .5, "stroke-width": w * .3, transform: `translate(${-w * .17} ${-w * .22})` }, shade);
      P({ stroke: "#fff", "stroke-opacity": .85, "stroke-width": w * .08, transform: `translate(${-w * .2} ${-w * .26})` }, shade);
    }
    drawRibbon(r, true);
  };

  const drawRibbon = (r, force) => {
    if (!r.W) return;
    const t = r.p * 2.2 + r.phase;
    const a = r.amp * Math.min(r.W, r.H) * .035;
    const pts = r.pts.map(([x, y], i) => [
      x * r.W + Math.sin(t + i * 1.7) * a,
      y * r.H + Math.cos(t * .8 + i * 1.3) * a,
    ]);
    const d = curve(pts);
    if (!force && d === r.d && r.drawn === r.draw) return;
    r.d = d;
    r.paths.forEach((p) => p.setAttribute("d", d));
    const L = r.paths[0].getTotalLength();
    const off = (L * (1 - r.draw)).toFixed(1);
    r.paths.forEach((p) => {
      p.setAttribute("stroke-dasharray", `${L.toFixed(1)} ${L.toFixed(1)}`);
      p.setAttribute("stroke-dashoffset", off);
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
    // headings' highlighted words slide their colours along as they pass
    document.querySelectorAll("h1 em, h2 em").forEach((em) => {
      const r = em.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh()) return;
      em.style.setProperty("--shift", clamp(1 - (r.top + r.height / 2) / vh()).toFixed(3));
    });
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
    storyArt.forEach((f, i) => f.classList.toggle("in", p > .2 + i * .18));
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
  const steps = [...document.querySelectorAll(".step")];
  const counter = document.querySelector(".counter");
  const updateSteps = () => {
    if (!steps.length) return;
    let on = 0;
    steps.forEach((s, i) => { if (s.getBoundingClientRect().top < vh() * .6) on = i; });
    steps.forEach((s, i) => s.classList.toggle("on", i <= on));
    counter?.style.setProperty("--step", on);
  };

  // ---------- 05 PRICING ----------
  const pricing = document.querySelector(".pricing");
  if (pricing) {
    const tabs = [...pricing.querySelectorAll('.seg [role="tab"]')];
    const pill = pricing.querySelector(".seg-pill");
    const panels = tabs.map((t) => document.getElementById(t.getAttribute("aria-controls")));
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
    select(0);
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
  document.querySelectorAll(".rise, .shot.clip, .shot").forEach((n) => io.observe(n));

  // ---------- one loop for everything that follows the scroll ----------
  let ticking = false;
  const frame = () => {
    ticking = false;
    updateNav(); updateTone(); updateStory(); updateSvc(); updateCases(); updateSteps(); updateRibbons(); updateCollage();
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
