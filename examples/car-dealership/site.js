// Apex Auto House — interactions
document.documentElement.classList.add("js");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const money = (n) => "$" + Math.round(n).toLocaleString("en-CA");

/* ---------- full-screen menu ---------- */
const menuBtn = document.querySelector(".menu-btn");
const overlay = document.getElementById("overlay");
const label = menuBtn.querySelector(".menu-label");
const setMenu = (open) => {
  document.body.classList.toggle("menu-open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
  overlay.setAttribute("aria-hidden", String(!open));
  overlay.inert = !open;
  label.textContent = open ? "Close" : "Menu";
  if (open) overlay.querySelector("a").focus({ preventScroll: true });
};
overlay.inert = true;
menuBtn.addEventListener("click", () => setMenu(!document.body.classList.contains("menu-open")));
overlay.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && document.body.classList.contains("menu-open")) { setMenu(false); menuBtn.focus(); }
});

/* ---------- hero parallax: the word drifts slower than the page, the car a touch ---------- */
const word = document.querySelector(".hero-word");
const car = document.querySelector(".hero-car");
if (!calm) {
  let ticking = false;
  const move = () => {
    ticking = false;
    const y = Math.min(scrollY, innerHeight * 1.2);
    word.style.setProperty("--py", `${y * 0.35}px`);
    car.style.setProperty("--cy", `${y * -0.08}px`);
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(move); } }, { passive: true });
}

/* ---------- scroll reveal ---------- */
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
}, { threshold: 0.15 });
document.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));

/* ---------- inventory track: drag, arrows, progress ---------- */
const track = document.querySelector(".track");
const bar = document.querySelector(".track-bar i");
const updateBar = () => {
  const max = track.scrollWidth - track.clientWidth;
  const share = track.clientWidth / track.scrollWidth;
  bar.style.width = `${share * 100}%`;
  bar.style.left = `${max > 0 ? (track.scrollLeft / max) * (100 - share * 100) : 0}%`;
};
track.addEventListener("scroll", updateBar, { passive: true });
addEventListener("resize", updateBar);
updateBar();

let drag = null;
track.addEventListener("pointerdown", (e) => {
  if (e.pointerType !== "mouse" || e.button !== 0) return; // touch scrolls natively
  drag = { x: e.clientX, left: track.scrollLeft, moved: false };
});
addEventListener("pointermove", (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x;
  if (!drag.moved && Math.abs(dx) > 5) { drag.moved = true; track.classList.add("dragging"); }
  if (drag.moved) track.scrollLeft = drag.left - dx;
});
addEventListener("pointerup", () => {
  if (!drag) return;
  if (drag.moved) {
    // let the snap pick the nearest car after letting go
    track.classList.remove("dragging");
    const cards = [...track.children];
    const nearest = cards.reduce((a, c) => Math.abs(c.offsetLeft - track.scrollLeft - parseFloat(getComputedStyle(track).paddingLeft)) <
      Math.abs(a.offsetLeft - track.scrollLeft - parseFloat(getComputedStyle(track).paddingLeft)) ? c : a);
    track.scrollTo({ left: nearest.offsetLeft - parseFloat(getComputedStyle(track).paddingLeft), behavior: calm ? "auto" : "smooth" });
  }
  drag = null;
});
document.querySelectorAll(".arrow").forEach((btn) => btn.addEventListener("click", () => {
  const step = track.children[0].getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0);
  track.scrollBy({ left: step * Number(btn.dataset.dir), behavior: calm ? "auto" : "smooth" });
}));

/* ---------- spec sheet: numbers count up when they come into view ---------- */
const counters = document.querySelectorAll("[data-count]");
const countIO = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    countIO.unobserve(e.target);
    const el = e.target, end = Number(el.dataset.count);
    if (calm) { el.textContent = end; return; }
    const start = performance.now(), dur = 2200;
    const tick = (t) => {
      const p = Math.min(1, (t - start) / dur);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 4)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}, { threshold: 0.6 });
counters.forEach((el) => { el.textContent = "0"; countIO.observe(el); });

/* ---------- finance gauge ---------- */
const APR = 0.0649, GAUGE_MAX = 3000, ARC = 575; // ARC = length of the 270° dial
const $ = (id) => document.getElementById(id);
const price = $("price"), down = $("down"), term = $("term");
const valueArc = document.querySelector(".g-value");
const needle = document.querySelector(".needle");

// tick marks around the dial
const ticks = document.querySelector(".ticks");
for (let i = 0; i <= 30; i++) {
  const a = (-225 + i * 9) * Math.PI / 180, major = i % 5 === 0;
  const r1 = major ? 134 : 138, r2 = 146;
  const l = document.createElementNS("http://www.w3.org/2000/svg", "line");
  l.setAttribute("x1", 160 + r1 * Math.cos(a)); l.setAttribute("y1", 160 + r1 * Math.sin(a));
  l.setAttribute("x2", 160 + r2 * Math.cos(a)); l.setAttribute("y2", 160 + r2 * Math.sin(a));
  if (major) l.classList.add("major");
  ticks.appendChild(l);
}

const fill = (input) => input.style.setProperty("--fill", `${((input.value - input.min) / (input.max - input.min)) * 100}%`);
const calc = () => {
  if (Number(down.value) > Number(price.value) - 5000) down.value = Math.max(0, price.value - 5000);
  const p = Number(price.value), d = Number(down.value), n = Number(term.value);
  const principal = Math.max(0, p - d), r = APR / 12;
  const pay = principal ? (principal * r) / (1 - Math.pow(1 + r, -n)) : 0;
  $("price-out").textContent = money(p);
  $("down-out").textContent = money(d);
  $("term-out").textContent = `${n} months`;
  $("term-read").textContent = n;
  $("pay").textContent = money(pay);
  $("financed").textContent = money(principal);
  $("interest").textContent = money(pay * n - principal);
  const share = Math.min(1, pay / GAUGE_MAX);
  valueArc.style.strokeDasharray = `${share * ARC} 1000`;
  needle.style.transform = `rotate(${-135 + share * 270}deg)`;
  [price, down, term].forEach(fill);
};
[price, down, term].forEach((i) => i.addEventListener("input", calc));
calc();

/* ---------- forms: no sending, just a thank-you ---------- */
document.querySelectorAll("form[data-thanks]").forEach((form) => {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    form.querySelector(".done").textContent = form.dataset.thanks;
    form.classList.add("sent");
  });
});
