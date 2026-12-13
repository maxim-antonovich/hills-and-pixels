// Work page: a mosaic of different-sized tiles, with its own pattern per topic.
// (reduceMotion, finePointer, clampHalf, onFrame and setGlass come from script.js)

// EDIT: each tile is [left, top, width, height] on a 12-column grid.
// One row is as tall as one column is wide. One entry per tile.
const PATTERNS = {
  // cinematic: a wide screen on top, a tall clip either side below
  video:  [[0,0,12,5], [0,5,7,4], [7,5,5,4], [0,9,3,5], [3,9,6,5], [9,9,3,5]],
  // browser windows: one big landscape with a stepped column beside it (10 tiles: the client site + 9 concepts)
  web:    [[0,0,8,5], [8,0,4,3], [8,3,4,5], [0,5,4,3], [4,5,4,3], [0,8,3,4], [3,8,5,4], [8,8,4,4], [0,12,6,4], [6,12,6,4]],
  // design board: a big centrepiece framed by small squares
  design: [[0,0,6,6], [6,0,3,3], [9,0,3,3], [6,3,3,3], [9,3,3,3], [0,6,4,4], [4,6,4,4], [8,6,4,4]],
  // graphic design: a mixed-size wall. The first 4 boxes are the creative business cards (they stay
  // put): a big one top left, a medium one beside it and two small ones stacked on the right.
  // The other 4 boxes cycle: a big one bottom left, two in the middle and one small on the right.
  graphic: [[0,0,5,6], [5,0,4,5], [9,0,3,4], [9,4,3,4], [5,5,4,4], [0,6,5,6], [9,8,3,4], [5,9,4,3]],
};
const GAP = 14;          // px between tiles
const SHIFT_EVERY = 0; // ms between tiles trading places on their own (0 = never: the grid stays still)

// phones: a two-column version with uneven heights, offset per topic
const narrowPattern = (topic, count) => {
  // logos are square, so on phones they sit in a simple grid of squares, two per row
  if (topic === "design") return Array.from({ length: count }, (_, i) => [(i % 2) * 6, Math.floor(i / 2) * 6, 6, 6]);
  // graphics are mostly portrait, so on phones they sit two per row in tall boxes
  if (topic === "graphic") return Array.from({ length: count }, (_, i) => [(i % 2) * 6, Math.floor(i / 2) * 8, 6, 8]);
  const heights = [4, 3, 5, 3, 4];
  const offset = Object.keys(PATTERNS).indexOf(topic);
  const cols = [5, 5]; // the first tile is full width, 5 rows tall
  const slots = [[0, 0, 12, 7]];
  cols[0] = cols[1] = 7;
  for (let i = 1; i < count; i++) {
    const c = cols[0] <= cols[1] ? 0 : 1;
    const h = heights[(i + offset) % heights.length] + 2;
    slots.push([c * 6, cols[c], 6, h]);
    cols[c] += h;
  }
  return slots;
};

const walls = [...document.querySelectorAll(".mosaic")];
const tabs = [...document.querySelectorAll(".work-page .filter")];
const order = new Map(); // wall → which slot each tile currently sits in
walls.forEach((w) => order.set(w, [...w.querySelectorAll(".tile")].map((_, i) => i)));
const current = () => walls.find((w) => !w.hidden);

const layout = (wall) => {
  const tiles = [...wall.querySelectorAll(".tile")];
  const topic = wall.dataset.topic;
  const slots = wall.clientWidth < 760 ? narrowPattern(topic, tiles.length) : PATTERNS[topic];
  const unit = (wall.clientWidth + GAP) / 12;
  let bottom = 0;
  tiles.forEach((tile, i) => {
    const [x, y, w, h] = slots[order.get(wall)[i] % slots.length];
    Object.assign(tile.style, {
      left: `${x * unit}px`,
      top: `${y * unit}px`,
      width: `${w * unit - GAP}px`,
      height: `${h * unit - GAP}px`,
    });
    bottom = Math.max(bottom, (y + h) * unit - GAP);
  });
  wall.style.height = `${bottom}px`;
};

const show = (topic) => {
  if (!PATTERNS[topic] || !walls.some((w) => w.dataset.topic === topic)) topic = "web";
  tabs.forEach((t) => {
    const on = t.dataset.topic === topic;
    t.classList.toggle("active", on);
    t.setAttribute("aria-pressed", String(on));
  });
  document.querySelectorAll(".tile.active").forEach((t) => t.blur());
  walls.forEach((w) => { w.classList.remove("focusing"); w.hidden = w.dataset.topic !== topic; w.classList.remove("live"); });
  document.querySelectorAll(".work-page [data-for]").forEach((el) => { el.hidden = el.dataset.for !== topic; });
  const wall = current();
  wall.classList.add("placed");
  layout(wall);
  // tiles fly in one after another, each from a slightly different direction
  if (!reduceMotion) {
    wall.querySelectorAll(".tile").forEach((tile, i) => {
      const dx = [-30, 30, 0, 0][i % 4], dy = [0, 0, 36, -24][i % 4];
      tile.animate(
        [{ opacity: 0, translate: `${dx}px ${dy}px`, scale: 0.94 }, { opacity: 1, translate: "0 0", scale: 1 }],
        { duration: 700, delay: i * 60, easing: "cubic-bezier(.22, 1, .36, 1)", fill: "backwards" }
      );
    });
  }
  void wall.offsetWidth;
  wall.classList.add("live"); // from now on, position changes glide
};

tabs.forEach((t) => t.addEventListener("click", () => show(t.dataset.topic)));
window.addEventListener("resize", () => layout(current()));
show(new URLSearchParams(location.search).get("tab"));

// Every few seconds three tiles trade places. They fade out completely, jump to
// their new spots and fade back in, so no card is ever seen sliding behind another.
// Pauses while someone is looking at a tile (mouse over it or focused).
const FADE = 450; // ms for the fade out (and again for the fade in)
let wallOnScreen = true;
new IntersectionObserver(([e]) => { wallOnScreen = e.isIntersecting; }).observe(document.querySelector(".work-page"));
if (SHIFT_EVERY && !reduceMotion) {
  setInterval(() => {
    const wall = current();
    if (document.hidden || !wallOnScreen || wall.matches(":hover") || wall.contains(document.activeElement)) return;
    const slots = order.get(wall);
    const pick = new Set();
    while (pick.size < Math.min(3, slots.length)) pick.add(Math.floor(Math.random() * slots.length));
    const ids = [...pick];
    const tiles = [...wall.querySelectorAll(".tile")];
    ids.forEach((id) => tiles[id].classList.add("swap-out"));
    setTimeout(() => {
      if (wall !== current()) { ids.forEach((id) => tiles[id].classList.remove("swap-out")); return; }
      const values = ids.map((i) => slots[i]);
      ids.forEach((id, k) => { slots[id] = values[(k + 1) % ids.length]; });
      ids.forEach((id) => tiles[id].classList.add("swap-jump")); // move without gliding
      layout(wall);
      void wall.offsetWidth;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        ids.forEach((id) => tiles[id].classList.remove("swap-out", "swap-jump"));
      }));
    }, FADE);
  }, SHIFT_EVERY);
}

// Hovering a tile (or tapping / tabbing to it): it grows, tilts and pans toward
// the cursor while its neighbours soften. Its title label slides away and a
// panel with the title and description comes out from underneath, like the
// "Selected work" cards on the home page
const TILT = 8;       // max degrees of 3D tilt
const MOVE = 8;       // max px the tile drifts toward the cursor
const PAN = 16;       // max px the image slides the other way, for depth
const EASE = 0.09;    // lower = slower, more delayed follow

walls.forEach((wall) => {
  let unfocusTimer = null;
  wall.querySelectorAll(".tile").forEach((tile) => {
    // copy the title and subtitle into the panel, above the description
    const box = tile.querySelector(".tile-more");
    const copy = (sel, cls) => Object.assign(document.createElement("span"),
      { className: cls, textContent: tile.querySelector(sel)?.textContent || "" });
    const head = Object.assign(document.createElement("span"), { className: "more-head" });
    head.setAttribute("aria-hidden", "true"); // already read out from the label
    head.append(copy(".tile-label h3", "more-title"), copy(".tile-meta", "more-meta"));
    box.prepend(head);

    const rest = () => ({ tx: 0, ty: 0, rx: 0, ry: 0, px: 0, py: 0 });
    const cur = rest(), tgt = rest();
    const pic = tile.querySelector(".tile-media").firstElementChild; // the image or placeholder
    let raf = null;

    const tick = () => {
      raf = null;
      let moving = false;
      for (const k in cur) {
        const d = tgt[k] - cur[k];
        if (Math.abs(d) > 0.01) { cur[k] += d * EASE; moving = true; } else cur[k] = tgt[k];
      }
      tile.style.transform = !cur.tx && !cur.ty && !cur.rx && !cur.ry ? "" :
        `perspective(800px) translate(${cur.tx.toFixed(2)}px, ${cur.ty.toFixed(2)}px) ` +
        `rotateX(${cur.rx.toFixed(2)}deg) rotateY(${cur.ry.toFixed(2)}deg)`;
      pic.style.translate = !cur.px && !cur.py ? "" : `${cur.px.toFixed(2)}px ${cur.py.toFixed(2)}px`;
      if (moving) raf = requestAnimationFrame(tick);
    };
    const run = () => { if (!raf) raf = requestAnimationFrame(tick); };

    const on = () => {
      clearTimeout(unfocusTimer);
      if (tile.classList.contains("active")) return;
      // small tiles grow more than big ones, so each gains about the same
      tile.style.setProperty("--pop", (1 + Math.min(0.16, 48 / tile.offsetWidth)).toFixed(3));
      tile.classList.add("active");
      wall.classList.add("focusing");
    };
    const off = () => {
      tile.classList.remove("active");
      Object.assign(tgt, rest());
      run();
      // short delay so moving between tiles doesn't flash everything sharp
      unfocusTimer = setTimeout(() => {
        if (!wall.querySelector(".tile.active")) wall.classList.remove("focusing");
      }, 120);
    };

    // Website tiles: the whole tile opens the site, the same as the "View …" link in
    // its panel (a real site in a new tab, a concept site in this one). With a mouse
    // one click opens it; on touch the first tap shows the description, the next opens it
    const link = tile.querySelector(".desc-link");
    if (link) {
      tile.classList.add("has-link");
      let downType = "mouse", wasActive = false;
      tile.addEventListener("pointerdown", (e) => {
        downType = e.pointerType;
        wasActive = tile.classList.contains("active");
      });
      const go = (newTab) => {
        if (newTab || link.target === "_blank") window.open(link.href, "_blank", "noopener");
        else location.href = link.href;
      };
      tile.addEventListener("click", (e) => {
        if (e.target.closest("a")) return; // the link itself already does it
        if (downType !== "mouse" && !wasActive) return;
        go(e.metaKey || e.ctrlKey);
      });
      tile.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && e.target === tile) go(e.metaKey || e.ctrlKey);
      });
    }

    tile.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") on(); });
    tile.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { tile.blur(); off(); } });
    tile.addEventListener("focus", on);
    tile.addEventListener("blur", off);

    tile.addEventListener("pointermove", onFrame((e) => {
      if (!finePointer || reduceMotion) return;
      const r = tile.getBoundingClientRect();
      const x = clampHalf((e.clientX - r.left) / r.width - 0.5);
      const y = clampHalf((e.clientY - r.top) / r.height - 0.5);
      // wide or tall tiles tilt less, so their far edge doesn't swing too much
      const soften = Math.min(1, 360 / Math.max(r.width, r.height));
      Object.assign(tgt, {
        tx: x * MOVE * 2, ty: y * MOVE * 2,
        rx: -y * TILT * 2 * soften, ry: x * TILT * 2 * soften,
        px: -x * PAN * 2, py: -y * PAN * 2,
      });
      setGlass(tile, x, y);
      run();
    }));
  });
});

// Design and Graphics tabs: cycling walls. A few pieces are on screen; every few
// seconds one box swaps what it shows for the next piece waiting in the wall's
// <template> (data-pool in portfolio.html), so they all come round in turn. A wall holds still while
// someone hovers over or tabs to a piece, while the tab is in the background or
// scrolled away, and whenever its Pause button is on. Reduced motion: starts paused.
const CYCLE_EVERY = 3200; // ms between changes
document.querySelectorAll(".mosaic[data-pool]").forEach((wall) => {
  const poolEl = document.getElementById(wall.dataset.pool);
  const btn = document.querySelector(`.cycle-bar[data-for="${wall.dataset.topic}"] .cycle-pause`);
  const tiles = [...wall.querySelectorAll(".cycle-tile")];
  if (!poolEl || !btn || !tiles.length) return;

  // everything needed to show a piece in any box
  const read = (t) => {
    const frame = t.querySelector(".cycle-frame").cloneNode(true);
    frame.classList.remove("is-entering", "is-leaving");
    frame.querySelectorAll("img").forEach((im) => im.removeAttribute("loading"));
    return {
      frame, bg: t.style.getPropertyValue("--logo-bg"),
      title: t.querySelector(".tile-label h3").textContent,
      meta: t.querySelector(".tile-meta").innerHTML,
      desc: t.querySelector(".tile-more p").textContent,
    };
  };
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };
  const queue = shuffle([...poolEl.content.querySelectorAll(".cycle-tile")].map(read));
  if (!queue.length) { btn.closest(".cycle-bar").querySelector("button").remove(); return; }
  const shown = new Map(tiles.map((t) => [t, read(t)]));

  // the next logo in line
  const LOOK = 1;
  const pick = () => queue.shift();
  const warm = () => queue.slice(0, LOOK).forEach((p) => p.frame.querySelectorAll("img").forEach((im) => { new Image().src = im.getAttribute("src"); }));

  const swap = async (tile) => {
    const next = pick();
    queue.push(shown.get(tile));
    shown.set(tile, next);
    warm();
    const art = tile.querySelector(".cycle-art");
    const old = [...art.querySelectorAll(".cycle-frame:not(.is-leaving)")];
    const frame = document.importNode(next.frame, true); // (pieces from the <template> only load once they belong to the page)
    frame.classList.add("is-entering");
    // a random direction: the new piece comes in from one side, the old one leaves by the other
    const angle = Math.random() * Math.PI * 2, dist = 28; // dist: % of the box
    const dx = (Math.cos(angle) * dist).toFixed(1), dy = (Math.sin(angle) * dist).toFixed(1);
    const tilt = ((Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 4)).toFixed(1); // 2 to 6 degrees
    frame.style.setProperty("--from", `${dx}% ${dy}%`);
    frame.style.setProperty("--from-r", `${tilt}deg`);
    old.forEach((o) => { o.style.setProperty("--to", `${-dx}% ${-dy}%`); o.style.setProperty("--to-r", `${-tilt}deg`); });
    await Promise.all([...frame.querySelectorAll("img")].map((im) => im.decode().catch(() => {})));
    art.append(frame);
    if (next.bg) tile.style.setProperty("--logo-bg", next.bg);
    tile.classList.add("is-swapping");
    requestAnimationFrame(() => requestAnimationFrame(() => {
      frame.classList.remove("is-entering");
      old.forEach((o) => o.classList.add("is-leaving"));
    }));
    setTimeout(() => { // the name changes while its label is faded out
      tile.querySelector(".tile-label h3").textContent = next.title;
      tile.querySelector(".tile-meta").innerHTML = next.meta;
      tile.querySelector(".more-title").textContent = next.title;
      tile.querySelector(".more-meta").textContent = tile.querySelector(".tile-meta").textContent;
      tile.querySelector(".tile-more p").textContent = next.desc;
      tile.classList.remove("is-swapping");
    }, 350);
    setTimeout(() => old.forEach((o) => o.remove()), 1200);
  };

  // which box changes next: every box once per round, in a new order each round,
  // never the same box twice in a row
  let order = [], last = null;
  const nextTile = () => {
    if (!order.length) { order = shuffle([...tiles]); if (order[0] === last && order.length > 1) order.push(order.shift()); }
    return (last = order.shift());
  };

  let paused = reduceMotion;
  const setPaused = (p) => {
    paused = p;
    btn.setAttribute("aria-pressed", String(p));
    btn.querySelector(".cycle-pause-text").textContent = p ? "Play" : "Pause";
  };
  setPaused(paused);
  btn.addEventListener("click", () => setPaused(!paused));

  const held = () => paused || document.hidden || wall.hidden || !wallOnScreen ||
    !!wall.querySelector(".tile.active, .tile:hover") || wall.contains(document.activeElement);

  // a simple clock that only counts while nothing is holding it, so a hover
  // pauses the countdown and it carries on from the same point afterwards
  const STEP = 100;
  let elapsed = 0;
  warm();
  setInterval(() => {
    if (held()) return;
    elapsed += STEP;
    if (elapsed >= CYCLE_EVERY) { elapsed = 0; swap(nextTile()); }
    btn.style.setProperty("--p", (elapsed / CYCLE_EVERY).toFixed(3));
  }, STEP);
});
