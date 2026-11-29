// EDIT: your email — used as a fallback if the form service isn't set up yet
const MY_EMAIL = "maxim.antonovich@icloud.com";

document.getElementById("year").textContent = new Date().getFullYear();

// Always open at the top on load/refresh, even if the URL ends in #work etc.
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
if (location.hash) history.replaceState(null, "", location.pathname + location.search);
window.scrollTo(0, 0);
window.addEventListener("load", () => window.scrollTo(0, 0));

// Portfolio tabs: show the 3 cards for the chosen category
const viewMore = document.querySelector(".view-more");
const showCategory = (btn, animate) => {
  document.querySelectorAll(".filter").forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
  const f = btn.dataset.filter;
  viewMore.href = btn.dataset.more || "#";
  let i = 0;
  document.querySelectorAll(".grid .card").forEach((card) => {
    card.hidden = !card.dataset.type.split(" ").includes(f);
    if (!animate) return;
    card.classList.remove("pop", "reveal");
    if (!card.hidden) {
      void card.offsetWidth; // restart the animation
      card.style.setProperty("--d", `${i++ * 0.07}s`);
      card.classList.add("pop");
    }
  });
  // replay the little entrance on the "View more" link too
  if (animate) { viewMore.classList.remove("pop"); void viewMore.offsetWidth; viewMore.classList.add("pop"); }
};
document.querySelectorAll(".filter").forEach((btn) => {
  btn.addEventListener("click", () => showCategory(btn, true));
});
showCategory(document.querySelector(".filter.active"), false);

// Booking form
const form = document.getElementById("booking");
const status = form.querySelector(".form-status");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = new FormData(form);

  // Not connected to Formspree yet → open the visitor's email app instead
  if (form.action.includes("YOUR_FORM_ID")) {
    const body = [...data.entries()].map(([k, v]) => `${k}: ${v}`).join("\n");
    window.location.href =
      `mailto:${MY_EMAIL}?subject=${encodeURIComponent("Website call request — " + data.get("name"))}` +
      `&body=${encodeURIComponent(body)}`;
    return;
  }

  status.textContent = "Sending…";
  try {
    const res = await fetch(form.action, {
      method: "POST",
      body: data,
      headers: { Accept: "application/json" },
    });
    if (!res.ok) throw new Error();
    form.reset();
    status.textContent = "Thanks! I'll email you within 48 hours to book your call.";
  } catch {
    status.textContent = `Something went wrong — please email me directly at ${MY_EMAIL}.`;
  }
});

// ---------- MOTION ----------
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Scroll reveal, with a slight stagger inside each group
const groups = [
  ".section h2", ".section-head .filters", ".grid .card", ".split > div",
  ".timeline li", ".steps .step", ".services-intro", ".service", ".services-cta",
  ".contact-intro > *", ".form > *",
];
const observer = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) {
      const el = e.target;
      el.classList.add("in");
      observer.unobserve(el);
      // once revealed, drop the reveal classes so hover transitions aren't overridden
      setTimeout(() => el.classList.remove("reveal", "in"), 1600);
    }
  });
}, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

if (!reduceMotion) {
  groups.forEach((sel) => {
    document.querySelectorAll(sel).forEach((el, i) => {
      el.classList.add("reveal");
      el.style.setProperty("--d", `${Math.min(i, 6) * 0.08}s`);
      observer.observe(el);
    });
  });
}

// Compact nav on scroll
const nav = document.querySelector(".nav");
let ticking = false;
window.addEventListener("scroll", () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    nav.classList.toggle("scrolled", scrollY > 20);
    ticking = false;
  });
}, { passive: true });

// Portfolio hover panel: copy each card's title, subtitle and link into it,
// above the longer description written in the HTML
document.querySelectorAll(".grid .card").forEach((card) => {
  const desc = card.querySelector(".card-desc");
  if (!desc) return;
  const title = document.createElement("span");
  title.className = "desc-title";
  title.textContent = card.querySelector(".card-body h3")?.textContent || "";
  const meta = document.createElement("span");
  meta.className = "desc-meta";
  meta.textContent = card.querySelector(".card-body p")?.textContent || "";
  desc.prepend(title, meta);
  const link = card.querySelector(".card-body .card-link");
  if (link) {
    const copy = link.cloneNode(true);
    copy.className = "desc-link";
    desc.append(document.createElement("br"), copy);
  }
});

// Portfolio: focus the hovered card, blur the rest, and let it drift + tilt
// slowly toward the cursor (mouse/trackpad only)
const grid = document.querySelector(".grid");
if (grid && !reduceMotion && matchMedia("(hover: hover)").matches) {
  const MOVE = 6;   // max px the card drifts toward the cursor
  const TILT = 5;   // max degrees of perspective tilt
  const EASE = 0.06; // lower = slower, more delayed follow
  const state = new Map();
  let raf = null, unfocusTimer = null;

  const tick = () => {
    raf = null;
    let moving = false;
    state.forEach(({ cur, tgt }, card) => {
      for (const k in cur) {
        const d = tgt[k] - cur[k];
        if (Math.abs(d) > 0.01) { cur[k] += d * EASE; moving = true; } else cur[k] = tgt[k];
      }
      card.style.setProperty("--tx", `${cur.tx}px`);
      card.style.setProperty("--ty", `${cur.ty}px`);
      card.style.setProperty("--rx", `${cur.rx}deg`);
      card.style.setProperty("--ry", `${cur.ry}deg`);
    });
    if (moving) raf = requestAnimationFrame(tick);
  };
  const run = () => { if (!raf) raf = requestAnimationFrame(tick); };

  document.querySelectorAll(".grid .card").forEach((card) => {
    const s = { cur: { tx: 0, ty: 0, rx: 0, ry: 0 }, tgt: { tx: 0, ty: 0, rx: 0, ry: 0 } };
    state.set(card, s);

    card.addEventListener("pointerenter", () => {
      clearTimeout(unfocusTimer);
      card.classList.add("active");
      grid.classList.add("focusing");
    });
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;  // -0.5 … 0.5
      const y = (e.clientY - r.top) / r.height - 0.5;
      s.tgt.tx = x * MOVE * 2;
      s.tgt.ty = y * MOVE * 2;
      s.tgt.rx = -y * TILT * 2;
      s.tgt.ry = x * TILT * 2;
      run();
    });
    card.addEventListener("pointerleave", () => {
      card.classList.remove("active");
      Object.assign(s.tgt, { tx: 0, ty: 0, rx: 0, ry: 0 });
      run();
      // short delay so moving between cards doesn't flash everything sharp
      unfocusTimer = setTimeout(() => grid.classList.remove("focusing"), 120);
    });
  });
}

// Hero: every 1.5s flip the first word to the next discipline,
// then give it a short coloured glow that fades out over 0.5s
const flip = document.querySelector(".flip");
if (flip && !reduceMotion) {
  const word = flip.querySelector(".flip-word");
  const words = ["Websites", "Artwork", "Videos", "Design"];
  const css = getComputedStyle(document.documentElement);
  const colours = ["--accent", "--yellow", "--green"].map((v) => css.getPropertyValue(v).trim());
  let w = 0, c = -1;

  // keep the rest of the line sliding smoothly as the word changes length
  const fit = () => { flip.style.width = `${word.offsetWidth}px`; };
  document.fonts.ready.then(fit);
  window.addEventListener("resize", fit);

  setInterval(async () => {
    const out = word.animate(
      [{ transform: "none", opacity: 1 }, { transform: "translateY(-35%) rotateX(80deg)", opacity: 0 }],
      { duration: 250, easing: "cubic-bezier(.55, 0, 1, .45)", fill: "forwards" }
    );
    await out.finished;
    w = (w + 1) % words.length;
    word.textContent = words[w];
    fit();
    out.cancel();
    const into = word.animate(
      [{ transform: "translateY(35%) rotateX(-80deg)", opacity: 0 }, { transform: "none", opacity: 1 }],
      { duration: 450, easing: "cubic-bezier(.22, 1, .36, 1)" }
    );
    // glow starts as the new word flips in, so it's fully gone before the next flip
    c = (c + 1) % colours.length;
    const col = `color-mix(in srgb, ${colours[c]} 14%, transparent)`;
    word.animate(
      [{ textShadow: `0 0 40px ${col}, 0 0 110px ${col}` }, { textShadow: "0 0 0 transparent, 0 0 0 transparent" }],
      { duration: 2500, easing: "ease-out" }
    );
    await into.finished;
  }, 3000);
}

// Ripple on button click
document.querySelectorAll(".btn, .nav-cta").forEach((btn) => {
  btn.addEventListener("pointerdown", (e) => {
    if (reduceMotion) return;
    const r = btn.getBoundingClientRect();
    const dot = document.createElement("span");
    dot.className = "ripple";
    dot.style.left = `${e.clientX - r.left}px`;
    dot.style.top = `${e.clientY - r.top}px`;
    btn.appendChild(dot);
    dot.addEventListener("animationend", () => dot.remove());
  });
});
