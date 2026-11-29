// Little Bean — playful bits
document.documentElement.classList.add("js");

/* things pop in as you scroll */
document.querySelectorAll(".board, .wall, .punch-card, .sticky, .map, .address").forEach((el) => el.setAttribute("data-pop", ""));
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
}, { threshold: 0.15 });
document.querySelectorAll("[data-pop]").forEach((el) => io.observe(el));

/* ---------- sticker wall: drag stickers anywhere, click to make them pop ---------- */
const wall = document.querySelector(".wall");
const stickers = [...wall.querySelectorAll(".sticker")];
let zTop = 10;
stickers.forEach((s) => {
  let start = null;
  s.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    s.setPointerCapture(e.pointerId);
    s.style.zIndex = ++zTop;
    start = {
      x: e.clientX, y: e.clientY,
      dx: parseFloat(s.style.getPropertyValue("--dx")) || 0,
      dy: parseFloat(s.style.getPropertyValue("--dy")) || 0,
      moved: false,
    };
    s.classList.add("grabbed");
  });
  s.addEventListener("pointermove", (e) => {
    if (!start) return;
    let dx = start.dx + e.clientX - start.x, dy = start.dy + e.clientY - start.y;
    if (Math.abs(e.clientX - start.x) + Math.abs(e.clientY - start.y) > 4) start.moved = true;
    // keep at least part of the sticker on the wall
    const w = wall.getBoundingClientRect(), r = s.getBoundingClientRect();
    const baseX = r.left - (parseFloat(s.style.getPropertyValue("--dx")) || 0);
    const baseY = r.top - (parseFloat(s.style.getPropertyValue("--dy")) || 0);
    dx = Math.min(Math.max(dx, w.left - baseX - r.width * 0.5), w.right - baseX - r.width * 0.5);
    dy = Math.min(Math.max(dy, w.top - baseY - r.height * 0.5), w.bottom - baseY - r.height * 0.5);
    s.style.setProperty("--dx", `${dx}px`);
    s.style.setProperty("--dy", `${dy}px`);
  });
  const drop = () => {
    if (!start) return;
    s.classList.remove("grabbed");
    if (!start.moved) { s.classList.remove("pop"); void s.offsetWidth; s.classList.add("pop"); }
    start = null;
  };
  s.addEventListener("pointerup", drop);
  s.addEventListener("pointercancel", drop);
  // keyboard: arrow keys nudge a focused sticker
  s.addEventListener("keydown", (e) => {
    const step = e.shiftKey ? 40 : 12;
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (!moves[e.key]) return;
    e.preventDefault();
    const dx = (parseFloat(s.style.getPropertyValue("--dx")) || 0) + moves[e.key][0];
    const dy = (parseFloat(s.style.getPropertyValue("--dy")) || 0) + moves[e.key][1];
    s.style.setProperty("--dx", `${dx}px`); s.style.setProperty("--dy", `${dy}px`);
  });
});
// on narrow screens, nudge any sticker that hangs off the edge back onto the wall
const fit = () => stickers.forEach((s) => {
  const w = wall.getBoundingClientRect(), r = s.getBoundingClientRect();
  const dx = parseFloat(s.style.getPropertyValue("--dx")) || 0;
  if (r.right > w.right - 8) s.style.setProperty("--dx", `${dx - (r.right - w.right + 12)}px`);
});
fit();
addEventListener("resize", fit);
document.querySelector(".tidy").addEventListener("click", () => {
  stickers.forEach((s) => { s.style.removeProperty("--dx"); s.style.removeProperty("--dy"); requestAnimationFrame(fit); s.style.transition = "translate .6s cubic-bezier(.34,1.7,.5,1), scale .3s"; });
  setTimeout(() => stickers.forEach((s) => (s.style.transition = "")), 700);
});

/* ---------- punch card ---------- */
const holes = document.querySelector(".holes");
const count = document.querySelector(".count");
const done = document.querySelector(".card-done");
let stamps = 0;
try { stamps = Math.min(10, Number(localStorage.getItem("littlebean-stamps")) || 0); } catch (e) {}
const buttons = [];
for (let i = 1; i <= 10; i++) {
  const li = document.createElement("li");
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = i === 10 ? "free!" : i;
  b.setAttribute("aria-label", i === 10 ? "Stamp 10: free coffee" : `Stamp ${i}`);
  if (i === 10) b.classList.add("free");
  b.addEventListener("click", () => stamp());
  li.appendChild(b); holes.appendChild(li); buttons.push(b);
}
const render = () => {
  buttons.forEach((b, i) => {
    const on = i < stamps;
    b.classList.toggle("stamped", on);
    b.setAttribute("aria-pressed", String(on));
    if (on && !b.style.getPropertyValue("--sr")) b.style.setProperty("--sr", `${Math.round(Math.random() * 40 - 20)}deg`);
  });
  count.textContent = stamps;
  done.textContent = stamps === 10 ? "10th one's on us! Show this to us. We'll pretend it's real. ☕" :
    stamps >= 7 ? `${10 - stamps} more and the next one's free. you're so close.` : "";
  try { localStorage.setItem("littlebean-stamps", stamps); } catch (e) {}
};
const stamp = () => { if (stamps < 10) { stamps++; render(); } };
document.querySelector(".reset").addEventListener("click", () => {
  stamps = 0; buttons.forEach((b) => b.style.removeProperty("--sr")); render();
});
render();
