// Clearview Health — booking flow and live-looking info
const HOURS = { 0: null, 1: [8, 20], 2: [8, 20], 3: [8, 20], 4: [8, 20], 5: [8, 20], 6: [9, 15] }; // Sun–Sat
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const fmtHour = (h, m = 0) => {
  const suffix = h >= 12 ? "pm" : "am", hr = h % 12 || 12;
  return m ? `${hr}:${String(m).padStart(2, "0")} ${suffix}` : `${hr} ${suffix}`;
};

/* ---------- mobile menu ---------- */
const side = document.querySelector(".side");
const toggle = document.querySelector(".menu-toggle");
toggle.addEventListener("click", () => {
  const open = !side.classList.contains("open");
  side.classList.toggle("open", open);
  toggle.setAttribute("aria-expanded", String(open));
  toggle.textContent = open ? "Close" : "Menu";
});
side.querySelectorAll(".side-body a").forEach((a) => a.addEventListener("click", () => {
  side.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); toggle.textContent = "Menu";
}));

/* ---------- "open today" block reads the real clock ---------- */
const now = new Date();
const today = HOURS[now.getDay()];
const status = document.getElementById("open-status");
const sub = document.getElementById("open-sub");
const hourNow = now.getHours() + now.getMinutes() / 60;
const nextOpenDay = () => {
  for (let i = 1; i <= 7; i++) { const d = (now.getDay() + i) % 7; if (HOURS[d]) return [d, HOURS[d][0]]; }
};
if (today && hourNow < today[0]) { status.textContent = `Opens at ${fmtHour(today[0])}`; sub.textContent = `Open today until ${fmtHour(today[1])}`; }
else if (today && hourNow < today[1]) { status.textContent = `Open until ${fmtHour(today[1])}`; sub.textContent = "Walk-in closes 30 min earlier"; }
else { const [d, h] = nextOpenDay(); status.textContent = "Closed now"; sub.textContent = `Opens ${DAY_NAMES[d]} at ${fmtHour(h)}`; }

/* ---------- booking: next 5 open days, slots every 30 min ---------- */
const openDays = [];
for (let i = 0; openDays.length < 5 && i < 14; i++) {
  const d = new Date(now); d.setDate(now.getDate() + i); d.setHours(0, 0, 0, 0);
  const h = HOURS[d.getDay()];
  if (!h) continue;
  if (i === 0 && hourNow > h[1] - 1.5) continue; // too late to book today
  openDays.push(d);
}
const slotsFor = (day) => {
  const [open, close] = HOURS[day.getDay()];
  const isToday = day.toDateString() === now.toDateString();
  const list = [];
  for (let t = open + 0.5; t <= close - 1; t += 0.5) {
    const h = Math.floor(t), m = t % 1 ? 30 : 0;
    // a few slots look already taken, the same ones every time for a given day
    const taken = ((day.getDate() * 7 + h * 3 + m) % 5) === 0 || (isToday && t < hourNow + 1);
    list.push({ label: fmtHour(h, m), taken });
  }
  return list;
};

// the "next appointment" block uses the first free slot
const firstFree = (() => {
  for (const d of openDays) { const s = slotsFor(d).find((x) => !x.taken); if (s) return { d, s }; }
})();
if (firstFree) {
  const isToday = firstFree.d.toDateString() === now.toDateString();
  document.getElementById("next-slot").textContent = `${isToday ? "" : DAY_NAMES[firstFree.d.getDay()].slice(0, 3) + " "}${firstFree.s.label}`;
}

const form = document.querySelector(".flow");
const steps = [...form.querySelectorAll(".step")];
const progress = [...document.querySelectorAll(".progress li")];
const bar = document.querySelector(".bar i");
const nextBtn = form.querySelector("[data-next]");
const backBtn = form.querySelector("[data-back]");
const summary = form.querySelector(".summary");
const daysEl = form.querySelector(".days");
const slotsEl = form.querySelector(".slots");
let step = 1;
const choice = { reason: null, day: null, time: null };

openDays.forEach((d, i) => {
  const label = document.createElement("label");
  const isToday = d.toDateString() === now.toDateString();
  label.innerHTML = `<input type="radio" name="day" value="${i}"><span><b>${isToday ? "Today" : DAY_NAMES[d.getDay()].slice(0, 3)}</b>${d.toLocaleDateString("en-CA", { month: "short", day: "numeric" })}</span>`;
  daysEl.appendChild(label);
});
const drawSlots = () => {
  slotsEl.innerHTML = "";
  if (choice.day == null) { slotsEl.innerHTML = '<p class="label">Pick a day to see open times.</p>'; return; }
  slotsFor(openDays[choice.day]).forEach((s) => {
    const label = document.createElement("label");
    label.innerHTML = `<input type="radio" name="time" value="${s.label}" ${s.taken ? "disabled" : ""}><span>${s.label}</span>`;
    slotsEl.appendChild(label);
  });
};
drawSlots();

const dayText = () => {
  const d = openDays[choice.day];
  return d.toDateString() === now.toDateString() ? "today" : d.toLocaleDateString("en-CA", { weekday: "long", month: "long", day: "numeric" });
};
const refresh = () => {
  steps.forEach((s) => (s.hidden = Number(s.dataset.step) !== step));
  progress.forEach((p) => {
    const n = Number(p.dataset.step);
    p.classList.toggle("on", n === step); p.classList.toggle("done", n < step);
    if (n === step) p.setAttribute("aria-current", "step"); else p.removeAttribute("aria-current");
  });
  bar.style.width = `${(step / 3) * 100}%`;
  backBtn.hidden = step === 1;
  nextBtn.textContent = step === 3 ? "Confirm booking" : "Continue";
  if (step === 1) { nextBtn.disabled = !choice.reason; summary.innerHTML = choice.reason ? `Reason: <b>${choice.reason}</b>` : "Choose a reason to continue."; }
  if (step === 2) { nextBtn.disabled = !choice.time; summary.innerHTML = choice.time ? `<b>${choice.reason}</b>, ${dayText()} at <b>${choice.time}</b>` : `<b>${choice.reason}</b>. Now choose a time.`; }
  if (step === 3) { nextBtn.disabled = false; summary.innerHTML = `<b>${choice.reason}</b>, ${dayText()} at <b>${choice.time}</b>`; }
};
form.addEventListener("change", (e) => {
  if (e.target.name === "reason") choice.reason = e.target.value;
  if (e.target.name === "day") { choice.day = Number(e.target.value); choice.time = null; drawSlots(); }
  if (e.target.name === "time") choice.time = e.target.value;
  refresh();
});
nextBtn.addEventListener("click", () => {
  if (step < 3) { step++; refresh(); steps[step - 1].querySelector("input")?.focus({ preventScroll: true }); return; }
  // step 3: check the required fields, then show the confirmation
  const required = [...steps[2].querySelectorAll("[required]")];
  let ok = true;
  required.forEach((f) => { const bad = !f.value.trim(); f.classList.toggle("bad", bad); if (bad && ok) { f.focus(); ok = false; } });
  if (!ok) { summary.textContent = "Please fill in your name, date of birth and phone."; return; }
  document.querySelector(".booked-detail").textContent = `${choice.reason} · ${dayText()} at ${choice.time}`;
  form.hidden = true;
  document.querySelector(".booked").hidden = false;
  progress.forEach((p) => { p.classList.remove("on"); p.classList.add("done"); });
});
backBtn.addEventListener("click", () => { if (step > 1) { step--; refresh(); } });
document.querySelector("[data-restart]").addEventListener("click", () => {
  form.reset(); Object.assign(choice, { reason: null, day: null, time: null }); drawSlots();
  step = 1; form.hidden = false; document.querySelector(".booked").hidden = true; refresh();
});

// "Book →" links in the services table pre-select the reason
document.querySelectorAll("[data-reason]").forEach((a) => a.addEventListener("click", () => {
  const input = form.querySelector(`input[name="reason"][value="${a.dataset.reason}"]`);
  if (input && !form.hidden) { input.checked = true; choice.reason = input.value; step = 1; refresh(); }
}));
refresh();
