// Smile Club Dental — quiz, booking and gentle reveals
document.documentElement.classList.add("js");

/* soft pop-in as sections arrive */
document.querySelectorAll(".quiz, .svc, .perks li, .pair, .pay-card").forEach((el, i) => {
  el.setAttribute("data-rise", ""); el.style.transitionDelay = `${(i % 3) * 80}ms`;
});
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
}, { threshold: 0.15 });
document.querySelectorAll("[data-rise]").forEach((el) => io.observe(el));

/* ---------- smile quiz ---------- */
const RESULTS = {
  emergency: { name: "An emergency visit", text: "Let's get you out of pain first. Call us and we'll fit you in today, even if you're not a patient yet." },
  cleaning: { name: "A cleaning & check-up", text: "A fresh start. We'll polish, check and chat, and you'll walk out feeling minty and proud of yourself." },
  whitening: { name: "Whitening", text: "Brighter, safely. In-chair or take-home, a few shades lighter without the sensitivity horror stories." },
  aligners: { name: "Clear aligners", text: "Straighter, quietly. Nearly invisible trays, a plan made just for you, and check-ins every six weeks." },
};
const MOODS = {
  fine: "Love that for you. We'll keep it quick and easy.",
  nervous: "Totally normal. We'll explain each step and you can pause any time.",
  scared: "We've got you. Weighted blanket, your favourite show on the ceiling, and as many breaks as you want.",
};
const ORDER = ["emergency", "cleaning", "aligners", "whitening"]; // tie-breaker
const qs = [...document.querySelectorAll(".q")];
const dots = [...document.querySelectorAll(".dots li")];
const result = document.querySelector(".result");
let scores, mood, current;
const start = () => {
  scores = { emergency: 0, cleaning: 0, whitening: 0, aligners: 0 }; mood = "fine"; current = 0;
  qs.forEach((q, i) => (q.hidden = i !== 0));
  result.hidden = true;
  dots.forEach((d, i) => { d.classList.toggle("on", i === 0); d.classList.remove("done"); });
};
const finish = () => {
  const best = ORDER.reduce((a, b) => (scores[b] > scores[a] ? b : a), ORDER[0]);
  result.querySelector(".result-name").textContent = RESULTS[best].name;
  result.querySelector(".result-text").textContent = RESULTS[best].text;
  result.querySelector(".result-mood").textContent = MOODS[mood];
  result.hidden = false;
  dots.forEach((d) => { d.classList.remove("on"); d.classList.add("done"); });
};
qs.forEach((q, i) => q.querySelectorAll("button").forEach((btn) => btn.addEventListener("click", () => {
  (btn.dataset.score || "").split(",").filter(Boolean).forEach((pair) => {
    const [k, v] = pair.split(":"); scores[k] += Number(v);
  });
  if (btn.dataset.mood) mood = btn.dataset.mood;
  q.hidden = true;
  dots[i].classList.remove("on"); dots[i].classList.add("done");
  if (i + 1 < qs.length) {
    qs[i + 1].hidden = false; dots[i + 1].classList.add("on");
    qs[i + 1].querySelector("button").focus({ preventScroll: true });
  } else finish();
})));
document.querySelector("[data-retake]").addEventListener("click", start);
start();

/* ---------- big booking button opens a short form ---------- */
const bigBtn = document.querySelector(".big-book");
const form = document.getElementById("book-form");
const thanks = document.querySelector(".thanks");
bigBtn.addEventListener("click", () => {
  form.hidden = false; bigBtn.setAttribute("aria-expanded", "true");
  form.querySelector("input").focus();
});
document.querySelectorAll('a[href="#book"]').forEach((a) => a.addEventListener("click", () => {
  if (thanks.textContent) return;
  form.hidden = false; bigBtn.setAttribute("aria-expanded", "true");
}));
form.addEventListener("submit", (e) => {
  e.preventDefault();
  thanks.textContent = form.dataset.thanks;
  form.hidden = true; bigBtn.hidden = true;
});
