// Ironline Renovations — filters, slider, estimator, schedule
const money = (n) => "$" + (Math.round(n / 500) * 500).toLocaleString("en-CA");

/* ---------- project filters ---------- */
const files = [...document.querySelectorAll(".file")];
document.querySelectorAll(".filters button").forEach((btn) => btn.addEventListener("click", () => {
  document.querySelectorAll(".filters button").forEach((b) => { b.classList.toggle("on", b === btn); b.setAttribute("aria-pressed", String(b === btn)); });
  const f = btn.dataset.filter;
  files.forEach((el) => {
    const show = f === "all" || el.dataset.type === f;
    if (show) { el.hidden = false; requestAnimationFrame(() => el.classList.remove("out")); }
    else { el.classList.add("out"); setTimeout(() => { if (el.classList.contains("out")) el.hidden = true; }, 300); }
  });
}));

/* ---------- before / after slider ---------- */
const ba = document.querySelector(".ba");
const baRange = ba.querySelector(".ba-range");
const setX = (p) => { p = Math.max(0, Math.min(100, p)); ba.style.setProperty("--x", `${p}%`); baRange.value = p; };
let dragging = false;
const fromEvent = (e) => { const r = ba.getBoundingClientRect(); setX(((e.clientX - r.left) / r.width) * 100); };
ba.addEventListener("pointerdown", (e) => { dragging = true; ba.setPointerCapture(e.pointerId); fromEvent(e); });
ba.addEventListener("pointermove", (e) => { if (dragging) fromEvent(e); });
ba.addEventListener("pointerup", () => (dragging = false));
ba.addEventListener("pointercancel", () => (dragging = false));
baRange.addEventListener("input", () => setX(Number(baRange.value)));

/* ---------- rough cost estimator ---------- */
// rate per square foot for [builder grade, mid-range, high-end], and the size range for each type
const RATES = {
  kitchen:  { rate: [220, 330, 520], min: 80,  max: 300,  step: 10, start: 150 },
  bath:     { rate: [300, 450, 700], min: 30,  max: 150,  step: 5,  start: 60 },
  basement: { rate: [55, 85, 135],   min: 300, max: 1600, step: 50, start: 800 },
  deck:     { rate: [45, 70, 110],   min: 100, max: 700,  step: 25, start: 300 },
};
const FINISH = ["Builder grade", "Mid-range", "High-end"];
const size = document.getElementById("size");
const finish = document.getElementById("finish");
const sizeTicks = document.getElementById("size-ticks");
let type = "kitchen";
const setType = (t) => {
  type = t;
  const r = RATES[t];
  Object.assign(size, { min: r.min, max: r.max, step: r.step });
  size.value = r.start;
  sizeTicks.innerHTML = `<i>${r.min}</i><i>${r.max.toLocaleString("en-CA")} sq ft</i>`;
  estimate();
};
const estimate = () => {
  const r = RATES[type], s = Number(size.value), f = Number(finish.value);
  const mid = s * r.rate[f];
  document.getElementById("size-out").textContent = `${s.toLocaleString("en-CA")} sq ft`;
  document.getElementById("finish-out").textContent = FINISH[f];
  document.getElementById("range").textContent = `${money(mid * 0.85)} – ${money(mid * 1.15)}`;
};
document.querySelectorAll('input[name="type"]').forEach((i) => i.addEventListener("change", () => setType(i.value)));
[size, finish].forEach((i) => i.addEventListener("input", estimate));
setType("kitchen");

/* ---------- schedule bars draw in when the chart scrolls into view ---------- */
const gantt = document.querySelector(".gantt");
new IntersectionObserver(([e], obs) => { if (e.isIntersecting) { gantt.classList.add("in"); obs.disconnect(); } }, { threshold: 0.3 }).observe(gantt);

/* ---------- quote form ---------- */
const form = document.querySelector(".q-form");
form.addEventListener("submit", (e) => {
  e.preventDefault();
  form.querySelector(".done").textContent = form.dataset.thanks;
  form.classList.add("sent");
});
