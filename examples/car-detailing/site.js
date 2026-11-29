// GLOSSBOSS — interactions
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;

/* ---------- before / after squeegee wipe ---------- */
const wipe = document.querySelector(".wipe");
const range = wipe.querySelector(".wipe-range");
const setX = (pct) => {
  pct = Math.max(0, Math.min(100, pct));
  wipe.style.setProperty("--x", `${pct}%`);
  range.value = pct;
};
let dragging = false;
const fromEvent = (e) => {
  const r = wipe.getBoundingClientRect();
  setX(((e.clientX - r.left) / r.width) * 100);
};
wipe.classList.add("idle");
wipe.addEventListener("pointerdown", (e) => {
  dragging = true; wipe.classList.remove("idle");
  wipe.setPointerCapture(e.pointerId); fromEvent(e);
});
wipe.addEventListener("pointermove", (e) => { if (dragging) fromEvent(e); });
wipe.addEventListener("pointerup", () => { dragging = false; });
wipe.addEventListener("pointercancel", () => { dragging = false; });
range.addEventListener("input", () => { wipe.classList.remove("idle"); setX(Number(range.value)); });

/* ---------- package cards tilt toward the mouse ---------- */
if (finePointer && !calm) {
  document.querySelectorAll(".pkg").forEach((card) => {
    const inner = card.querySelector(".pkg-in");
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.classList.add("tilting");
      card.style.setProperty("--ry", `${(x - 0.5) * 16}deg`);
      card.style.setProperty("--rx", `${(0.5 - y) * 14}deg`);
      inner.style.setProperty("--gx", `${x * 100}%`);
      inner.style.setProperty("--gy", `${y * 100}%`);
    });
    card.addEventListener("pointerleave", () => {
      card.classList.remove("tilting");
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
    });
  });
}

/* choosing a package fills in the booking form */
const pkgSelect = document.getElementById("pkg-select");
document.querySelectorAll("[data-pkg]").forEach((btn) => btn.addEventListener("click", () => {
  const match = [...pkgSelect.options].find((o) => o.text.startsWith(btn.dataset.pkg));
  if (match) pkgSelect.value = match.value;
}));

/* ---------- booking form: thank-you instead of sending ---------- */
const form = document.querySelector(".book-form");
form.addEventListener("submit", (e) => {
  e.preventDefault();
  form.querySelector(".done").textContent = form.dataset.thanks;
  form.classList.add("sent");
});
