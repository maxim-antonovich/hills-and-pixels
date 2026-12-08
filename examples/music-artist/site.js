// saint vire: cursor, glitches, a fake play button
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;

/* ---------- red cursor that trails the mouse and grows over links ---------- */
const dot = document.querySelector(".cursor");
if (fine) {
  document.documentElement.classList.add("has-cursor");
  let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y, raf = 0;
  // only animates while the dot is catching up with the mouse, so it costs nothing at rest
  const loop = () => {
    cx += (x - cx) * (calm ? 1 : 0.22); cy += (y - cy) * (calm ? 1 : 0.22);
    if (Math.abs(x - cx) < 0.1 && Math.abs(y - cy) < 0.1) { cx = x; cy = y; }
    dot.style.transform = `translate(${cx}px, ${cy}px)`;
    raf = cx !== x || cy !== y ? requestAnimationFrame(loop) : 0;
  };
  addEventListener("pointermove", (e) => {
    x = e.clientX; y = e.clientY; dot.classList.add("on");
    if (!raf) raf = requestAnimationFrame(loop);
  }, { passive: true });
  document.addEventListener("pointerleave", () => dot.classList.remove("on"));
  loop();
  document.querySelectorAll("a, button").forEach((el) => {
    el.addEventListener("pointerenter", () => dot.classList.add("big"));
    el.addEventListener("pointerleave", () => dot.classList.remove("big"));
  });
}

/* ---------- links scramble their letters on hover ---------- */
const GLYPHS = "!<>-_\\/[]{}=+*^?#░▒▓";
document.querySelectorAll("[data-scramble]").forEach((el) => {
  const original = el.textContent;
  let timer = null;
  el.addEventListener("pointerenter", () => {
    if (calm) return;
    let frame = 0;
    clearInterval(timer);
    timer = setInterval(() => {
      el.textContent = original.split("").map((ch, i) =>
        i < frame / 2 || ch === " " || ch === "[" || ch === "]" ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
      ).join("");
      if (++frame > original.length * 2) { clearInterval(timer); el.textContent = original; }
    }, 28);
  });
  el.addEventListener("pointerleave", () => { clearInterval(timer); el.textContent = original; });
});

/* ---------- placeholder video ---------- */
const lines = ["loading the dark…", "still loading. it's a vibe.", "(the real video would play here)"];
let n = 0;
document.querySelector(".play").addEventListener("click", () => {
  document.querySelector(".vid-note").textContent = lines[Math.min(n++, lines.length - 1)];
});

/* placeholder links don't jump to the top of the page */
document.querySelectorAll('a[href="#"]').forEach((a) => a.addEventListener("click", (e) => e.preventDefault()));
