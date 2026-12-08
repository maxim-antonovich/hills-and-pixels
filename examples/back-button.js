// "Back to examples" button: the same bubble behaviour as the buttons on the main
// site. When the cursor comes near it swells and stretches a few px toward it,
// then wobbles gently back when it leaves. Ripple on click. (mouse/trackpad only)
(() => {
  const btn = document.querySelector(".mx-back");
  if (!btn) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Coming from the examples grid? Go back to it, so it lands on the same card
  // the reader came from, instead of loading the grid from the top
  btn.addEventListener("click", (e) => {
    const ref = document.referrer;
    let fromGrid = false;
    try { fromGrid = new URL(ref).origin === location.origin && /\/examples\.html(\?.*)?$/.test(ref); } catch (err) {}
    if (fromGrid && history.length > 1) { e.preventDefault(); history.back(); }
  });

  btn.addEventListener("pointerdown", (e) => {
    if (calm) return;
    const r = btn.getBoundingClientRect();
    const dot = document.createElement("span");
    dot.className = "mx-ripple";
    dot.style.left = `${e.clientX - r.left}px`;
    dot.style.top = `${e.clientY - r.top}px`;
    btn.appendChild(dot);
    dot.addEventListener("animationend", () => dot.remove());
  });

  if (calm || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const RANGE = 30, GROW = 0.035, REACH_X = 5, REACH_Y = 3, SPRING = 0.18, DAMP = 0.7;
  const m = { sx: 1, sy: 1, vx: 0, vy: 0, ox: 50, oy: 50, down: false };
  let px = -1e5, py = -1e5, raf = null;
  const clamp1 = (v) => Math.max(-1, Math.min(1, v));

  const frame = () => {
    raf = null;
    const r = btn.getBoundingClientRect();
    const w = btn.offsetWidth, h = btn.offsetHeight;
    const left = r.left - (m.ox / 100) * w * (1 - m.sx);
    const top = r.top - (m.oy / 100) * h * (1 - m.sy);
    const dx = px - (left + w / 2), dy = py - (top + h / 2);
    const gap = Math.hypot(Math.max(Math.abs(dx) - w / 2, 0), Math.max(Math.abs(dy) - h / 2, 0));
    const f = Math.max(0, 1 - gap / RANGE);
    const nx = clamp1(dx / (w / 2)), ny = clamp1(dy / (h / 2));
    const base = m.down ? 0.96 : 1 + GROW * (gap === 0 ? 1 : f * 0.4);
    const tsx = base + (REACH_X * Math.abs(nx) * f) / w;
    const tsy = base + (REACH_Y * Math.abs(ny) * f) / h;
    const tox = 50 - nx * 50 * f, toy = 50 - ny * 50 * f;
    m.vx = (m.vx + (tsx - m.sx) * SPRING) * DAMP; m.sx += m.vx;
    m.vy = (m.vy + (tsy - m.sy) * SPRING) * DAMP; m.sy += m.vy;
    m.ox += (tox - m.ox) * 0.2; m.oy += (toy - m.oy) * 0.2;
    const still = Math.abs(tsx - m.sx) < 0.0005 && Math.abs(tsy - m.sy) < 0.0005 &&
                  Math.abs(m.vx) < 0.0005 && Math.abs(m.vy) < 0.0005 &&
                  Math.abs(tox - m.ox) < 0.1 && Math.abs(toy - m.oy) < 0.1;
    if (still) { m.sx = tsx; m.sy = tsy; m.ox = tox; m.oy = toy; m.vx = m.vy = 0; }
    btn.style.transform = m.sx === 1 && m.sy === 1 ? "none" : `scale(${m.sx.toFixed(4)}, ${m.sy.toFixed(4)})`;
    btn.style.transformOrigin = `${m.ox.toFixed(1)}% ${m.oy.toFixed(1)}%`;
    if (!still) raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  btn.addEventListener("pointerdown", () => { m.down = true; kick(); });
  addEventListener("pointerup", () => { m.down = false; kick(); });
  addEventListener("pointercancel", () => { m.down = false; kick(); });
  addEventListener("pointermove", (e) => { px = e.clientX; py = e.clientY; kick(); }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { px = py = -1e5; kick(); });
})();

// Demo forms: every example is a made-up business, so nothing typed into a form
// is ever sent or saved. Each form gets a small note saying so, and submitting
// never leaves the page (the page's security rules also block form sending,
// with form-action 'none'). Each site's own script still shows its thank-you message.
(() => {
  document.querySelectorAll("form").forEach((form) => {
    const note = document.createElement("p");
    note.className = "mx-demo-note";
    note.textContent = "Demo form for a made-up business: nothing you type is sent or saved.";
    form.append(note);
  });
  document.addEventListener("submit", (e) => e.preventDefault());
})();

// Photos: each photo box names its picture in data-img (plus data-avif when a
// smaller .avif copy sits next to the .jpg). A box's picture loads when its part of
// the page comes within a screen of view, instead of every photo downloading the
// moment the page opens.
(() => {
  const boxes = [...document.querySelectorAll("[data-img]")];
  if (!boxes.length) return;
  // browsers that can pick a format themselves get the .avif, the rest the .jpg
  const canPick = window.CSS && CSS.supports("background-image", 'image-set(url("a.avif") type("image/avif"))');
  const show = (box) => {
    const jpg = box.dataset.img;
    const avif = jpg.replace(/\.jpe?g$/i, ".avif");
    box.style.setProperty("--img", canPick && box.hasAttribute("data-avif")
      ? `image-set(url("${avif}") type("image/avif"), url("${jpg}") type("image/jpeg"))`
      : `url("${jpg}")`);
  };
  if (!("IntersectionObserver" in window)) { boxes.forEach(show); return; }
  // watch each box's section rather than the box itself: sliders keep some boxes
  // clipped out of sight, and those should be ready before they slide in
  const areas = new Map();
  boxes.forEach((box) => {
    const area = box.closest("section, header, footer, aside") || box;
    if (!areas.has(area)) areas.set(area, []);
    areas.get(area).push(box);
  });
  const watch = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      areas.get(entry.target).forEach(show);
      watch.unobserve(entry.target);
    });
  }, { rootMargin: "100% 0px" });
  areas.forEach((_, area) => watch.observe(area));
})();
