// ---------- SITE SETTINGS ----------
// Web3Forms access key for the booking form. It is PUBLIC BY DESIGN: Web3Forms expects it
// to sit in the website's code, and all it can do is deliver form messages to your own inbox.
// It is not a password. To change it, make a new key at web3forms.com and paste it here.
const WEB3FORMS_ACCESS_KEY = "c2568fcd-ce91-485b-be5a-00adbe076d3f";

// Clean addresses: links say "portfolio", not "portfolio.html", and the web host serves
// portfolio.html for them. That only works on a real host, so when the site is opened
// straight from the files on a computer (file://), add ".html" back (and "index.html"
// for folders) so every link and redirect still works while previewing.
const pageHref = (href) => {
  if (location.protocol !== "file:") return href;
  const url = new URL(href, location.href);
  if (url.protocol !== "file:") return href;
  if (url.pathname.endsWith("/")) url.pathname += "index.html";
  else if (!/\.[a-z0-9]+$/i.test(url.pathname.split("/").pop())) url.pathname += ".html";
  return url.href;
};
if (location.protocol === "file:") {
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.("a[href]");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.target === "_blank") return;
    const raw = a.getAttribute("href");
    if (raw.startsWith("#") || /^[a-z]+:/i.test(raw)) return; // same-page jumps, mailto:, https://
    const fixed = pageHref(raw);
    if (fixed !== a.href) { e.preventDefault(); location.href = fixed; }
  });
}

document.getElementById("year").textContent = new Date().getFullYear();

// Always start fresh on load/refresh, even if the URL ends in #work etc.
// The exception: links from other pages use ?go=section (e.g. ?go=contact)
const params = new URLSearchParams(location.search);
const goTo = params.get("go");
params.delete("go"); // keep anything else, like ?tab=web for the Portfolio page
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
if (location.hash || goTo) history.replaceState(null, "", location.pathname + (params.toString() ? `?${params}` : ""));

// Each page remembers how far the reader had scrolled. Going Back returns them to
// that spot instead of the top (a normal visit or a refresh still starts at the top).
const pageKey = "scroll:" + location.pathname + location.search;
const cameBack = performance.getEntriesByType?.("navigation")[0]?.type === "back_forward";
let savedY = NaN;
try { savedY = Number(sessionStorage.getItem(pageKey)); } catch (e) {}
// The homepage opens a little way down, so the whole first screen of text is in view.
// Change HOME_START to open higher or lower. Other pages open at the very top.
const HOME_START = 100;
const startY = () => {
  const first = document.querySelector(".hero .eyebrow"); // only the homepage has this
  if (!first) return 0;
  // never so far that the first line slides under the top bar (it's taller on phones)
  const room = first.getBoundingClientRect().top + scrollY - document.querySelector(".nav").offsetHeight - 16;
  return Math.round(Math.max(0, Math.min(HOME_START, room)));
};
const openAtStart = () => window.scrollTo({ top: startY(), behavior: "instant" });
const returning = cameBack && Number.isFinite(savedY) && savedY > startY() && !goTo;
if (!returning) openAtStart();
addEventListener("pagehide", () => {
  try { sessionStorage.setItem(pageKey, String(scrollY)); } catch (e) {}
});
// The page can still be growing as pictures and the featured cards load, so keep
// nudging it to the saved spot until it's reached, or until the reader scrolls themselves
const restoreScroll = (y) => {
  let tries = 0, done = false;
  const stop = () => { done = true; };
  ["wheel", "touchstart", "keydown", "mousedown"].forEach((t) => addEventListener(t, stop, { once: true, passive: true }));
  const step = () => {
    if (done || tries++ > 15) return;
    window.scrollTo({ top: y, behavior: "instant" });
    if (Math.abs(scrollY - y) > 2) setTimeout(step, 100);
  };
  step();
};
window.addEventListener("load", () => {
  const target = goTo && document.getElementById(goTo);
  if (target) target.scrollIntoView();
  else if (returning) restoreScroll(savedY);
  else openAtStart();
});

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
if (viewMore) { // home page only; the work page has its own tabs (work.js)
  document.querySelectorAll(".filter").forEach((btn) => {
    btn.addEventListener("click", () => showCategory(btn, true));
  });
  showCategory(document.querySelector(".filter.active"), false);

  // Clicking a card's picture opens the matching page: websites go to Examples,
  // videos and design open that tab of the Portfolio. It uses the same
  // address as each tab's "View more" link (data-more on the tab buttons)
  const moreFor = {};
  document.querySelectorAll(".filter[data-filter]").forEach((b) => (moreFor[b.dataset.filter] = b.dataset.more));
  const names = { video: "videos", design: "brand logos", graphic: "graphic design" };
  document.querySelectorAll(".grid .card").forEach((card) => {
    const type = card.dataset.kind || card.dataset.type; // favourites say their category in data-kind
    const media = card.querySelector(":scope > .thumb, :scope > img");
    if (!moreFor[type] || !media) return;
    const link = document.createElement("a");
    link.className = "card-media";
    link.href = moreFor[type];
    link.setAttribute("aria-label", type === "web" ? "See all website examples" : `See more ${names[type] || "work"} in my portfolio`);
    media.replaceWith(link);
    link.append(media);
  });
}

// The home page reads portfolio.html once, for both the featured stack and Selected work.
// Browsers won't let a page read other files when it's opened straight from your
// computer, so this only works once the site is online.
let workPage = null;
const getWorkPage = () => {
  if (!workPage) {
    workPage = location.protocol === "file:" ? Promise.resolve(null) :
      fetch("portfolio.html") // the real file: visitors never see this address
        .then((res) => (res.ok ? res.text() : null))
        .then((html) => (html ? new DOMParser().parseFromString(html, "text/html") : null))
        .catch(() => null);
  }
  return workPage;
};

// Selected work: a new random set on every load, taken from the Work page like the
// featured stack. Each category tab gets 3 random pieces. Favourites (the star tab) is
// fixed in index.html and never changes, so it isn't touched here.
// The cards written in index.html stay if the Work page can't be read (for
// example when the file is opened straight from your computer).
const shuffleSelectedWork = async () => {
  const doc = await getWorkPage();
  if (!doc) return;

  const tilesFor = (topic, poolId) => [
    ...doc.querySelectorAll(`.mosaic[data-topic="${topic}"] .tile`),
    ...(doc.getElementById(poolId)?.content.querySelectorAll(".tile") || []),
  ];
  const kinds = {
    web: { tiles: tilesFor("web"), picture: ".ex-preview" },
    design: { tiles: tilesFor("design", "logo-pool"), picture: "img", link: ["portfolio?tab=design&go=work", "See all logos"] },
    graphic: { tiles: tilesFor("graphic", "graphic-pool"), picture: "img", link: ["portfolio?tab=graphic&go=work", "See all graphic design"] },
  };
  const text = (t, sel) => t.querySelector(sel)?.textContent.trim() || "";

  Object.entries(kinds).forEach(([type, kind]) => {
    const cards = [...document.querySelectorAll(".grid .card")].filter((c) => c.dataset.type === type);
    const pool = kind.tiles.filter((t) => t.querySelector(`.tile-media ${kind.picture}`));
    if (pool.length < cards.length) return;
    for (let i = pool.length - 1; i > 0; i--) {
      const k = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[k]] = [pool[k], pool[i]];
    }
    cards.forEach((card, i) => {
      const tile = pool[i];
      const picture = document.importNode(tile.querySelector(`.tile-media ${kind.picture}`), true);
      let media = picture;
      if (type === "web") picture.classList.add("thumb");
      if (type === "design" || type === "graphic") { // shown whole, on its own background colour
        picture.className = "logo-img";
        picture.style.setProperty("--logo-bg", tile.style.getPropertyValue("--logo-bg"));
      }
      card.querySelector(".card-media > *, :scope > .thumb, :scope > img").replaceWith(media);

      // the button wording comes from the Portfolio tile ("View concept" or "View project")
      const [href, label] = kind.link ||
        [tile.querySelector(".desc-link").getAttribute("href"), text(tile, ".desc-link").replace(/\s*→$/, "")];
      const desc = card.querySelector(".card-desc");
      desc.firstChild.textContent = `${text(tile, ".tile-more p")} `;
      const button = desc.querySelector(".desc-btn") || desc.appendChild(Object.assign(document.createElement("a"), { className: "desc-btn" }));
      button.setAttribute("href", href);
      button.textContent = label;

      const body = card.querySelector(".card-body");
      body.querySelector("h3").textContent = text(tile, ".tile-label h3");
      body.querySelector("p").textContent = text(tile, ".tile-meta");
      const link = body.querySelector(".card-link") || body.appendChild(Object.assign(document.createElement("a"), { className: "card-link" }));
      link.setAttribute("href", href);
      link.textContent = `${label} →`;
    });
  });
  // show the right cards for whichever tab is open by now
  showCategory(document.querySelector(".filter.active"), false);
};
if (viewMore) shuffleSelectedWork();

// Booking form (/book) and thank-you page (/thank-you).
// Submitting opens the thank-you page straight away. The answers travel with the
// visitor in this tab's sessionStorage (nowhere else, and gone when the tab closes).
// The thank-you page shows them on the side, sends them to Web3Forms, and starts
// the countdown home once Web3Forms confirms. If sending fails it says so plainly
// and offers "Try again" and "Edit my request" (which puts the answers back).
const BOOKING_KEY = "booking:pending"; // answers on their way to the thank-you page
const DRAFT_KEY = "booking:draft";     // answers to put back in the form after a failed send
const store = {
  get(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
  drop(k) { try { sessionStorage.removeItem(k); } catch {} },
};

// Send one request to Web3Forms: every answer as-is, plus the subject and the reply
// address. Resolves once Web3Forms confirms it arrived; throws otherwise.
const sendBooking = async (fields) => {
  const data = new FormData();
  Object.entries(fields).forEach(([k, v]) => data.set(k, v));
  data.set("access_key", WEB3FORMS_ACCESS_KEY);
  data.set("subject", `New consultation request from ${fields.name}`);
  data.set("replyto", fields.email); // "Reply" in your inbox goes to the visitor
  const res = await fetch("https://api.web3forms.com/submit", {
    method: "POST",
    body: data, // form data, not JSON: this is the format Web3Forms documents for the spam check
    headers: { Accept: "application/json" },
  });
  const result = await res.json();
  if (!res.ok || !result.success) throw new Error(result.message);
};

const form = document.getElementById("booking");
if (form) {
  // Free website check: book?want=check (or the link on this page) picks it in the form.
  // For a check, the website link is the one thing I need, so that box becomes required.
  const type = form.elements.namedItem("type");
  const links = form.elements.namedItem("links");
  const submitBtn = form.querySelector('button[type="submit"]');
  const callTime = form.elements.namedItem("availability").closest("label"); // no call for a check
  const CHECK = "Free website check (video)";
  const syncCheck = () => {
    const isCheck = type.value === CHECK;
    links.required = isCheck;
    callTime.hidden = isCheck;
    links.placeholder = isCheck ? "Your website's address, e.g. yourbusiness.ca" : "Links, handles…";
    submitBtn.textContent = isCheck ? "Get my free website check" : "Book my free call";
  };
  const pickCheck = () => { type.value = CHECK; syncCheck(); links.focus(); };
  type.addEventListener("change", syncCheck);
  document.querySelectorAll(".check-pick").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); pickCheck(); }));
  if (new URLSearchParams(location.search).get("want") === "check") pickCheck();
  const status = form.querySelector(".form-status");
  const sendBtn = form.querySelector('button[type="submit"]');
  // back from a failed send ("Edit my request"): put their answers back in the form
  const refill = () => {
    const draft = store.get(DRAFT_KEY);
    if (!draft) return;
    store.drop(DRAFT_KEY);
    Object.entries(draft).forEach(([k, v]) => {
      const field = form.elements.namedItem(k);
      if (field && "value" in field) field.value = v;
    });
  };
  refill();
  // returning with the Back button: the button works again
  window.addEventListener("pageshow", (e) => { if (e.persisted) { sendBtn.disabled = false; status.textContent = ""; refill(); } });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    // spam bots tick every box, including the hidden one people never see: pretend it worked
    if (data.get("botcheck")) { form.reset(); location.assign(pageHref("thank-you")); return; }
    data.delete("botcheck");
    const fields = Object.fromEntries(data); // name, email, about, type, budget, availability, links
    sendBtn.disabled = true; // a double click can't send it twice
    if (store.set(BOOKING_KEY, fields)) {
      form.reset();
      location.assign(pageHref("thank-you")); // straight away: the thank-you page sends it
      return;
    }
    // this browser won't hand the answers on (its storage is switched off): send from here instead
    status.textContent = "Sending…";
    try {
      await sendBooking(fields);
      form.reset();
      location.assign(pageHref("thank-you"));
    } catch {
      status.textContent = "Something went wrong. Please email me at maxim.antonovich@icloud.com.";
      sendBtn.disabled = false;
    }
  });
}

// Thank-you page. The countdown runs from data-seconds, then goes back to data-to
// (the home page); the ring and the number move on together each second. "Stay on
// this page" stops it, so nobody is rushed away mid-read (screen reader users especially).
const countdown = document.querySelector(".countdown");
if (countdown) {
  const total = Number(countdown.dataset.seconds) || 6;
  const to = countdown.dataset.to || "./";
  const nums = countdown.querySelectorAll(".countdown-num, .countdown-secs");
  const unit = countdown.querySelector(".countdown-unit");
  const fill = countdown.querySelector(".cd-fill");
  const text = countdown.querySelector(".countdown-text");
  const sr = document.getElementById("countdown-sr");
  const stopBtn = document.querySelector(".countdown-stop");
  const goLink = document.querySelector(".countdown-go");
  let end = 0, timer = null, started = false;

  const tick = () => {
    const ms = end - performance.now(); // timed from the clock, so it never drifts
    const left = Math.max(0, Math.ceil(ms / 1000 - 0.001)); // whole seconds still to go
    nums.forEach((n) => { n.textContent = String(left); });
    unit.textContent = left === 1 ? "second" : "seconds";
    // glide the ring to where it should be at the next whole second
    fill.style.setProperty("--p", String(Math.max(0, left - 1) / total));
    if (left === 0) { location.replace(pageHref(to)); return; } // replace: Back won't land here again
    timer = setTimeout(tick, ms - (left - 1) * 1000);
  };
  const startCountdown = () => {
    started = true;
    countdown.hidden = false;
    stopBtn.hidden = false;
    end = performance.now() + total * 1000;
    sr.textContent = `You'll be taken back to the home page in ${total} seconds. Choose "Stay on this page" to stop this.`;
    // start full, then begin emptying on the next frame (so the first glide animates)
    requestAnimationFrame(() => requestAnimationFrame(tick));
  };
  const stop = () => {
    clearTimeout(timer);
    // freeze the ring exactly where it is mid-glide
    fill.style.transition = "none";
    fill.style.strokeDashoffset = getComputedStyle(fill).strokeDashoffset;
    countdown.classList.add("stopped");
    text.textContent = "Staying here. Head back whenever you're ready.";
    sr.textContent = "Staying on this page.";
    stopBtn.hidden = true;
    goLink.textContent = "Go to the home page";
    goLink.focus(); // the button that had focus is gone
  };
  stopBtn.addEventListener("click", stop);
  // coming back to this page with the Back button: don't bounce the visitor away again
  window.addEventListener("pageshow", (e) => { if (e.persisted && started) stop(); });

  // the request waiting from the booking form, if there is one
  const fields = store.get(BOOKING_KEY);
  store.drop(BOOKING_KEY); // taken, so a refresh can't send it twice
  if (!fields) {
    startCountdown(); // visited on its own: a plain thank-you
  } else {
    const grid = document.querySelector(".thanks-grid");
    const summary = document.querySelector(".booking-summary");
    const state = summary.querySelector(".send-state");
    const label = summary.querySelector(".send-label");
    const eyebrow = document.querySelector(".thanks-eyebrow");
    const title = document.querySelector(".thanks-title");
    const lede = document.querySelector(".thanks-lede");
    const thanksText = lede.textContent;
    const retryBtn = document.querySelector(".send-retry");
    const editLink = document.querySelector(".send-edit");

    // show what they sent. textContent: their words appear as plain text, never as code
    summary.querySelectorAll("[data-field]").forEach((dd) => {
      const value = String(fields[dd.dataset.field] ?? "").trim();
      if (value) dd.textContent = value;
      else dd.parentElement.hidden = true; // an optional question they skipped
    });
    summary.hidden = false;
    grid.classList.add("has-summary");

    const setState = (s, words) => { state.dataset.state = s; label.textContent = words; };
    const attempt = async () => {
      setState("sending", "Sending…");
      sr.textContent = "Sending your request…";
      retryBtn.hidden = true;
      try {
        await sendBooking(fields);
        store.drop(DRAFT_KEY);
        setState("sent", "Sent");
        eyebrow.textContent = "Request sent";
        title.textContent = "Thank you";
        lede.textContent = thanksText;
        editLink.hidden = true;
        goLink.hidden = false;
        startCountdown();
      } catch {
        setState("failed", "Not sent");
        store.set(DRAFT_KEY, fields); // "Edit my request" brings their answers back
        eyebrow.textContent = "Not sent yet";
        title.textContent = "Almost there";
        const mail = document.createElement("a");
        mail.href = "mailto:maxim.antonovich@icloud.com";
        mail.textContent = "maxim.antonovich@icloud.com";
        lede.replaceChildren("Your request didn't go through, so it hasn't reached me yet. Check your connection and try again, or email me at ", mail, ".");
        goLink.hidden = true;
        retryBtn.hidden = false;
        editLink.hidden = false;
        sr.textContent = "Your request wasn't sent. Choose Try again, or Edit my request.";
        retryBtn.focus();
      }
    };
    retryBtn.addEventListener("click", attempt);
    attempt();
  }
}

// ---------- MOTION ----------
// true when the device asks for less motion, or the visitor turns on "Reduce motion" in the
// accessibility menu. Read live, so the menu switch applies straight away.
const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
Object.defineProperty(globalThis, "reduceMotion", {
  get: () => motionQuery.matches || document.documentElement.classList.contains("a11y-motion"),
  configurable: true,
});

// Tiles (portfolio cards, steps, services): the liquid-glass highlight follows
// the cursor
const finePointer = matchMedia("(hover: hover)").matches;
const clampHalf = (v) => Math.max(-0.5, Math.min(0.5, v));
// run a mouse-move handler at most once per drawn frame
const onFrame = (fn) => {
  let raf = 0, last = null;
  return (e) => { last = e; if (!raf) raf = requestAnimationFrame(() => { raf = 0; fn(last); }); };
};
const setGlass = (el, x, y) => {
  el.style.setProperty("--mx", `${((clampHalf(x) + 0.5) * 100).toFixed(1)}%`);
  el.style.setProperty("--my", `${((clampHalf(y) + 0.5) * 100).toFixed(1)}%`);
};

if (finePointer) {
  document.querySelectorAll(".step, .service").forEach((tile) => {
    tile.addEventListener("pointermove", onFrame((e) => {
      const r = tile.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      setGlass(tile, x, y);
    }));
  });
}

// Portfolio: focus the hovered card, blur the rest, and let it drift + tilt
// slowly toward the cursor (mouse/trackpad only)
const grid = document.querySelector(".grid");
if (grid && !reduceMotion && finePointer) {
  const MOVE = 6;   // max px the card drifts toward the cursor
  const TILT = 5;   // max degrees of perspective tilt
  const PAN = 8;    // max px the picture slides the other way inside its frame, for depth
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
      card.style.transform = !cur.tx && !cur.ty && !cur.rx && !cur.ry ? "" :
        `perspective(900px) translate(${cur.tx.toFixed(2)}px, ${cur.ty.toFixed(2)}px) ` +
        `rotateX(${cur.rx.toFixed(2)}deg) rotateY(${cur.ry.toFixed(2)}deg)`;
      const pic = card.querySelector(".card-media > *"); // looked up each time: Selected work swaps pictures
      if (pic) pic.style.translate = !cur.px && !cur.py ? "" : `${cur.px.toFixed(2)}px ${cur.py.toFixed(2)}px`;
    });
    if (moving) raf = requestAnimationFrame(tick);
  };
  const run = () => { if (!raf) raf = requestAnimationFrame(tick); };

  document.querySelectorAll(".grid .card").forEach((card) => {
    const rest = () => ({ tx: 0, ty: 0, rx: 0, ry: 0, px: 0, py: 0 });
    const s = { cur: rest(), tgt: rest() };
    state.set(card, s);

    card.addEventListener("pointerenter", () => {
      clearTimeout(unfocusTimer);
      card.classList.add("active");
      grid.classList.add("focusing");
    });
    card.addEventListener("pointermove", onFrame((e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;  // -0.5 … 0.5
      const y = (e.clientY - r.top) / r.height - 0.5;
      s.tgt.tx = x * MOVE * 2;
      s.tgt.ty = y * MOVE * 2;
      s.tgt.rx = -y * TILT * 2;
      s.tgt.ry = x * TILT * 2;
      s.tgt.px = -x * PAN * 2;
      s.tgt.py = -y * PAN * 2;
      setGlass(card, x, y);
      run();
    }));
    card.addEventListener("pointerleave", () => {
      card.classList.remove("active");
      Object.assign(s.tgt, rest());
      run();
      // short delay so moving between cards doesn't flash everything sharp
      unfocusTimer = setTimeout(() => grid.classList.remove("focusing"), 120);
    });
  });
}

// Buttons: when the cursor comes near, they swell like a bubble and stretch a
// few px toward it. They never move or tilt: they only scale left/right and
// up/down, then wobble gently back when it leaves (mouse/trackpad only)
if (!reduceMotion && matchMedia("(hover: hover) and (pointer: fine)").matches) {
  const RANGE = 30;    // px around a button where it starts reaching for the cursor
  const GROW = 0.035;  // how much it swells while the cursor is on it
  const REACH_X = 5;   // px it stretches toward the cursor, left or right
  const REACH_Y = 3;   // px it stretches toward the cursor, up or down
  const SPRING = 0.18, DAMP = 0.7; // lower damping = more wobble

  const magnets = [...document.querySelectorAll(".btn, .nav-cta, .nav-home, .filter, .view-more, .theme-toggle, .stack-arrow")].map((el) => {
    el.classList.add("magnetic");
    // sx/sy: current scale, vx/vy: its speed, ox/oy: the side it stretches from (%)
    const m = { el, sx: 1, sy: 1, vx: 0, vy: 0, ox: 50, oy: 50, down: false };
    el.addEventListener("pointerdown", () => { m.down = true; kick(); });
    return m;
  });
  let px = -1e5, py = -1e5, raf = null;
  const clamp1 = (v) => Math.max(-1, Math.min(1, v));

  const frame = () => {
    raf = null;
    let busy = false;
    // read every button's position first, then move them, so the browser
    // doesn't have to redo the layout between each one
    const rects = magnets.map((m) => m.el.getBoundingClientRect());
    magnets.forEach((m, i) => {
      const r = rects[i];
      if (!r.width) return; // hidden
      // far away and already at rest: nothing to do
      if (m.sx === 1 && m.sy === 1 && !m.vx && !m.vy && !m.down &&
          (px < r.left - RANGE || px > r.right + RANGE || py < r.top - RANGE || py > r.bottom + RANGE)) return;
      const w = m.el.offsetWidth, h = m.el.offsetHeight;
      // undo our own scaling to find where the button really sits
      const left = r.left - (m.ox / 100) * w * (1 - m.sx);
      const top = r.top - (m.oy / 100) * h * (1 - m.sy);
      const dx = px - (left + w / 2), dy = py - (top + h / 2);
      const gap = Math.hypot(Math.max(Math.abs(dx) - w / 2, 0), Math.max(Math.abs(dy) - h / 2, 0));
      const f = Math.max(0, 1 - gap / RANGE); // 1 on the button → 0 at the edge of the range
      const nx = clamp1(dx / (w / 2)), ny = clamp1(dy / (h / 2)); // which side the cursor is on

      const base = m.down ? 0.96 : 1 + GROW * (gap === 0 ? 1 : f * 0.4);
      const tsx = base + (REACH_X * Math.abs(nx) * f) / w;
      const tsy = base + (REACH_Y * Math.abs(ny) * f) / h;
      // anchor the far side, so the near side reaches out toward the cursor
      const tox = 50 - nx * 50 * f, toy = 50 - ny * 50 * f;

      m.vx = (m.vx + (tsx - m.sx) * SPRING) * DAMP; m.sx += m.vx;
      m.vy = (m.vy + (tsy - m.sy) * SPRING) * DAMP; m.sy += m.vy;
      m.ox += (tox - m.ox) * 0.2;
      m.oy += (toy - m.oy) * 0.2;

      const still = Math.abs(tsx - m.sx) < 0.0005 && Math.abs(tsy - m.sy) < 0.0005 &&
                    Math.abs(m.vx) < 0.0005 && Math.abs(m.vy) < 0.0005 &&
                    Math.abs(tox - m.ox) < 0.1 && Math.abs(toy - m.oy) < 0.1;
      if (still) { m.sx = tsx; m.sy = tsy; m.ox = tox; m.oy = toy; m.vx = m.vy = 0; } else busy = true;

      const t = m.sx === 1 && m.sy === 1 ? "none" : `scale(${m.sx.toFixed(4)}, ${m.sy.toFixed(4)})`;
      const o = `${m.ox.toFixed(1)}% ${m.oy.toFixed(1)}%`;
      if (t !== m.t) { m.el.style.transform = t; m.t = t; }
      if (t !== "none" && o !== m.o) { m.el.style.transformOrigin = o; m.o = o; }
    });
    if (busy) raf = requestAnimationFrame(frame);
  };
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  window.addEventListener("pointermove", (e) => { px = e.clientX; py = e.clientY; kick(); }, { passive: true });
  window.addEventListener("scroll", kick, { passive: true });
  window.addEventListener("pointerup", () => { magnets.forEach((m) => (m.down = false)); kick(); });
  window.addEventListener("pointercancel", () => { magnets.forEach((m) => (m.down = false)); kick(); });
  document.documentElement.addEventListener("pointerleave", () => { px = py = -1e5; kick(); });
}

// Hero clock: every 3s the rotating word and the featured-work stack move on
// together. Hovering the stack holds both, so they always stay in step. So does
// scrolling (see the end of the hero code).
const HERO_EVERY = 3000; // ms
const heroClock = (() => {
  const subs = [];
  const holds = new Set();
  let timer = null, due = 0, left = HERO_EVERY, running = false;
  const emit = (e) => subs.forEach((f) => f(e));
  const arm = (ms) => {
    clearTimeout(timer);
    left = ms;
    due = performance.now() + ms;
    if (!holds.size) timer = setTimeout(() => { emit("tick"); arm(HERO_EVERY); }, ms);
  };
  return {
    on: (f) => subs.push(f),
    start() { running = true; arm(HERO_EVERY); emit("restart"); },
    // start a fresh 3s (after someone clicks an arrow or a dot)
    restart() { if (running) { arm(HERO_EVERY); emit("restart"); } },
    hold(why) {
      if (!running || holds.has(why)) return;
      if (!holds.size) { clearTimeout(timer); left = Math.max(0, due - performance.now()); emit("pause"); }
      holds.add(why);
    },
    // atLeast: wait at least this long before the next change, even if one was nearly due
    release(why, atLeast = 0) {
      if (!holds.delete(why) || holds.size) return;
      arm(Math.max(left, atLeast));
      emit("resume");
    },
  };
})();

// Hero: every 3s flip the first word to the next discipline, in the next of
// 5 related fonts. 3 words and 5 fonts, so the pairings keep changing.
const flip = document.querySelector(".flip");
if (flip && !reduceMotion) {
  const word = flip.querySelector(".flip-word");
  const words = ["Websites", "Graphics", "Designs"]; // add "Videos" back here to bring it back
  // EDIT: the fonts are loaded in fonts/fonts.css. size scales a font that looks
  // smaller or bigger than the rest, without changing the line height
  const fonts = [
    { family: '"DM Serif Display"', weight: 400 },                                     // the site's heading font
    { family: '"Instrument Serif"', weight: 400, style: "italic", size: 1.12, spacing: "-.01em" }, // elegant, slightly cursive
    { family: '"Fraunces"', weight: 600, style: "italic", spacing: "-.02em",
      fvs: '"SOFT" 100, "WONK" 1' },                                                   // soft, curly italic
    { family: '"Bricolage Grotesque"', weight: 800, stretch: "75%" },                  // condensed and quirky
    { family: '"Playfair Display"', weight: 700, style: "italic", spacing: "-.015em" }, // high-contrast, editorial
  ];
  let w = 0, fi = 0;

  const setFont = (f) => {
    const size = f.size || 1;
    word.style.fontFamily = `${f.family}, var(--sans)`;
    word.style.fontWeight = f.weight;
    word.style.fontStyle = f.style || "normal";
    word.style.fontStretch = f.stretch || "normal";
    word.style.fontSize = `${size}em`;
    word.style.lineHeight = (1 / size).toFixed(3); // keeps the line the same height
    word.style.letterSpacing = f.spacing || "";
    word.style.fontVariationSettings = f.fvs || "normal";
    word.style.setProperty("--slant", f.style === "italic" ? ".05em" : "0em"); // room for the slant
  };

  // keep the rest of the line sliding smoothly as the word changes length.
  // Measures the space the word takes up in the line (its padding is cancelled
  // out by its negative margins, see .flip-word in styles.css)
  const fit = () => {
    const cs = getComputedStyle(word);
    const width = word.offsetWidth + parseFloat(cs.marginLeft) + parseFloat(cs.marginRight);
    flip.style.width = `${width}px`;
  };
  document.fonts.ready.then(fit);
  document.fonts.addEventListener("loadingdone", fit);
  window.addEventListener("resize", fit);
  // fetch all five fonts up front, so the first swap to each isn't blank or jumpy
  fonts.forEach((f) => document.fonts.load(`${f.style || "normal"} ${f.weight} 100px ${f.family}`).catch(() => {}));

  // The old and new words overlap: the old one rolls up and blurs away while
  // the new one rolls in from below and sharpens. The blur plus a slight
  // vertical stretch reads as motion blur. Meanwhile the width eases (CSS) so
  // "that" glides to fit, and the line below never moves.
  const BLUR = "10px";
  const OUT_MS = 550;
  // Browsers pause animations in background tabs, so never wait on them:
  // clear any leftovers before each change, and remove the old word on a timer
  const tidy = () => {
    flip.querySelectorAll(".flip-word.leaving").forEach((el) => el.remove());
    word.getAnimations().forEach((a) => a.cancel());
  };
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { tidy(); fit(); } });

  heroClock.on((e) => {
    if (e !== "tick") return;
    tidy();
    const show = !document.hidden; // no animation if nobody can see it
    if (show) {
      const leaving = word.cloneNode(true);
      leaving.classList.add("leaving");
      flip.appendChild(leaving);
      leaving.animate(
        [
          { transform: "none", opacity: 1, filter: "blur(0px)" },
          { transform: "translateY(-45%) rotateX(75deg) scaleY(1.2)", opacity: 0, filter: `blur(${BLUR})` },
        ],
        { duration: OUT_MS, easing: "cubic-bezier(.55, 0, .8, .4)", fill: "forwards" }
      );
      setTimeout(() => leaving.remove(), OUT_MS + 50);
    }

    w = (w + 1) % words.length;
    fi = (fi + 1) % fonts.length;
    word.textContent = words[w];
    setFont(fonts[fi]);
    fit();
    if (show) word.animate(
      [
        { transform: "translateY(45%) rotateX(-75deg) scaleY(1.2)", opacity: 0, filter: `blur(${BLUR})` },
        { transform: "none", opacity: 1, filter: "blur(0px)" },
      ],
      { duration: 750, delay: 120, easing: "cubic-bezier(.2, .8, .2, 1)", fill: "backwards" }
    );
  });
}

// Featured work stack (home page hero, and the logo, graphic and website design
// pages, which show only their own kind): three random projects from the Work
// page, shown as a stack of cards. Moves on with the rotating word, has arrows
// and progress dots, and hovering the front card works like the Work page.
const stackEl = document.querySelector(".hero-stack");
const buildStack = async () => {
  const text = (e) => e?.textContent.trim() || "";
  const linkOf = (a) => a && { href: a.getAttribute("href"), text: text(a), external: a.target === "_blank" };
  const thumbOf = (e) => [...(e?.classList || [])].find((c) => /^t\d+$/.test(c));
  // a tile on the Work page
  const fromTile = (t) => ({
    thumb: thumbOf(t.querySelector(".thumb")),
    poster: t.querySelector(".ex-preview")?.outerHTML, // website examples use a mini poster
    img: t.querySelector(".tile-media img")?.getAttribute("src"),
    alt: t.querySelector(".tile-media img")?.getAttribute("alt"),
    title: text(t.querySelector(".tile-label h3")),
    meta: text(t.querySelector(".tile-meta")),
    desc: text(t.querySelector(".tile-more p")),
    link: linkOf(t.querySelector(".tile-more .desc-link")),
    logo: t.classList.contains("logo-tile"), // graphics use the same tile style as logos
    graphic: t.classList.contains("graphic-tile"),
    bg: t.style.getPropertyValue("--logo-bg").trim(),
  });
  // a card in "Selected work" on this page (used if the Work page can't be read)
  const fromCard = (c) => ({
    thumb: thumbOf(c.querySelector(".thumb")),
    poster: c.querySelector(".ex-preview")?.outerHTML,
    img: c.querySelector("img")?.getAttribute("src"),
    alt: c.querySelector("img")?.getAttribute("alt"),
    title: text(c.querySelector(".card-body h3")),
    meta: text(c.querySelector(".card-body p")),
    desc: [...(c.querySelector(".card-desc")?.childNodes || [])]
      .filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent).join(" ").trim(),
    link: linkOf(c.querySelector(".card-body .card-link")),
    logo: !!c.querySelector("img.logo-img"),
    bg: c.querySelector("img.logo-img")?.style.getPropertyValue("--logo-bg").trim() || "",
  });

  let pool = [];
  const doc = await getWorkPage(); // null when the file is opened straight from your computer
  if (doc) {
    try {
      const waiting = ["logo-pool", "graphic-pool"].flatMap((id) => [...(doc.getElementById(id)?.content.querySelectorAll(".tile") || [])]);
      pool = [...doc.querySelectorAll(".mosaic .tile"), ...waiting].map(fromTile);
    } catch {}
  }
  const real = (p) => p.img || p.poster;
  const kind = (p) => (p.graphic ? "graphic" : p.logo ? "logo" : "web");
  // service pages: data-kind="logo", "graphic" or "web" on .hero-stack shows only that kind
  const only = stackEl.dataset.kind;
  pool = pool.filter((p) => real(p) && (!only || kind(p) === only));
  if (pool.length < 3 && !only) pool = [...document.querySelectorAll(".grid .card")].map(fromCard).filter(real);
  if (pool.length < 3) { if (only) stackEl.hidden = true; return false; } // a service page with too few: no empty stack

  // pick 3 at random, with different pictures where possible
  for (let i = pool.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[k]] = [pool[k], pool[i]];
  }
  const picks = [], seen = new Set();
  const take = (p) => {
    const key = p.img || p.poster || p.thumb;
    if (picks.length < 3 && !seen.has(key)) { seen.add(key); picks.push(p); }
  };
  // one of each kind (a website, a logo and a graphic) when there are all three
  ["web", "logo", "graphic"].forEach((k) => { const p = pool.find((q) => kind(q) === k); if (p) take(p); });
  pool.forEach(take);
  for (const p of pool) if (picks.length < 3 && !picks.includes(p)) picks.push(p);
  picks.sort(() => Math.random() - 0.5); // so the same kind isn't always the front card

  const el = (tag, cls, txt) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  };
  const makeCard = (p) => {
    const card = el("article", "tile stack-card" + (p.logo ? " logo-card" : ""));
    const media = el("div", "tile-media");
    if (p.img) {
      const img = el("img"); img.src = p.img; img.alt = p.alt || "";
      if (p.logo) { img.className = "logo-img"; img.style.setProperty("--logo-bg", p.bg); }
      media.append(img);
    } else if (p.poster) media.insertAdjacentHTML("beforeend", p.poster);
    else media.append(el("div", `thumb ${p.thumb || "t10"}`));
    if (p.logo && !p.link) p.link = p.graphic ? { href: "portfolio?tab=graphic&go=work", text: "See all graphic design →" }
      : { href: "portfolio?tab=design&go=work", text: "See all logos →" };
    const info = el("div", "tile-info"), label = el("div", "tile-label");
    label.append(el("p", "tile-title", p.title), el("p", "tile-meta", p.meta)); // not a heading: these cards sit inside the page intro
    info.append(label);
    media.append(info);
    const more = el("div", "tile-more"), head = el("span", "more-head");
    head.setAttribute("aria-hidden", "true"); // already read out from the label
    head.append(el("span", "more-title", p.title), el("span", "more-meta", p.meta));
    more.append(head, el("p", null, p.desc));
    if (p.link) {
      const a = el("a", "desc-link", p.link.text);
      a.href = p.link.href;
      if (p.link.external) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
      more.append(a);
    }
    card.append(media, more);
    return card;
  };

  const cards = picks.map(makeCard);
  stackEl.querySelector(".stack-cards").replaceChildren(...cards);
  stackEl.style.setProperty("--every", `${HERO_EVERY}ms`);
  const n = cards.length;
  let front = 0, busy = false;
  const posOf = (i) => (i - front + n) % n;
  const offs = new Map(); // each card's "stop hovering" function

  // dots, with a progress bar in the current one
  const dots = picks.map((p, i) => {
    const b = el("button", "stack-dot");
    b.type = "button";
    b.setAttribute("aria-label", `Project ${i + 1}: ${p.title}`);
    b.append(el("span"));
    b.addEventListener("click", () => {
      const pos = posOf(i);
      if (pos === 0) return;
      go(pos === 1 ? 1 : -1);
      heroClock.restart();
    });
    return b;
  });
  stackEl.querySelector(".stack-dots").replaceChildren(...dots);
  const restartFill = () => dots.forEach((d, i) => {
    d.classList.remove("run");
    if (i === front) { void d.offsetWidth; d.classList.add("run"); }
  });

  const settle = () => {
    cards.forEach((card, i) => {
      const isFront = posOf(i) === 0;
      card.inert = !isFront; // only the front card can be hovered, tabbed to or read out
      card.tabIndex = isFront ? 0 : -1;
    });
    dots.forEach((d, i) => {
      d.classList.toggle("active", i === front);
      d.setAttribute("aria-current", String(i === front));
      if (i !== front) d.classList.remove("run");
    });
  };

  // Shuffling: the moving card follows a path out to the left, lifts a
  // little, then once it's clear of the deck drops back and swings in behind
  // the others (next), or the reverse (previous). The path is sampled into
  // small steps with a sine ease in and out, so it stays smooth throughout.
  const SHUFFLE_MS = 1000;
  // front and back slots: keep in step with data-pos="0" / "2" in styles.css
  const FRONT = { x: 0, y: 0, z: 0, r: 0, s: 1 };
  const BACK = { x: 8, y: -9, z: -120, r: 6, s: 0.9 };
  const OUT_X = 88, DIP_Y = 5, LIFT_Z = 30, TURN = 9, SHRINK = 0.08; // how far it swings out
  const lerp = (p, q, t) => p + (q - p) * t;
  const smooth = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
  const toBack = [];
  for (let i = 0, STEPS = 32; i <= STEPS; i++) {
    const offset = i / STEPS;
    const t = 0.5 - 0.5 * Math.cos(Math.PI * offset); // sine ease in/out
    const out = Math.sin(Math.PI * t);               // 0 → 1 → 0: how far off to the side
    const k = smooth(t);
    const drop = smooth((t - 0.3) / 0.7);            // only goes behind once it's out
    toBack.push({
      offset,
      translate: `${(lerp(FRONT.x, BACK.x, k) - OUT_X * out).toFixed(2)}% ` +
                 `${(lerp(FRONT.y, BACK.y, k) + DIP_Y * out).toFixed(2)}% ` +
                 `${(lerp(FRONT.z, BACK.z, drop) + LIFT_Z * out).toFixed(1)}px`,
      rotate: `${(lerp(FRONT.r, BACK.r, k) - TURN * out).toFixed(2)}deg`,
      scale: (lerp(FRONT.s, BACK.s, k) - SHRINK * out).toFixed(3),
    });
  }
  const toFront = toBack.map((f, i, all) => ({ ...all[all.length - 1 - i], offset: f.offset }));

  const go = (dir) => {
    if (busy) return;
    busy = true;
    offs.forEach((off) => off());
    const mover = dir > 0 ? cards[front] : cards[(front - 1 + n) % n];
    front = (front + dir + n) % n;
    if (!reduceMotion) mover.classList.add("shuffling"); // its path below replaces its CSS glide
    cards.forEach((c, i) => { c.dataset.pos = String(posOf(i)); }); // the others glide (CSS)
    settle();
    if (!reduceMotion) mover.animate(dir > 0 ? toBack : toFront, { duration: SHUFFLE_MS, easing: "linear" });
    // timers rather than the animation's own "finished", so a background tab
    // can never leave the stack stuck
    setTimeout(() => { mover.classList.remove("shuffling"); busy = false; }, reduceMotion ? 50 : SHUFFLE_MS + 20);
  };
  cards.forEach((c, i) => { c.dataset.pos = String(posOf(i)); });
  settle();

  // Hovering. The cards move and tilt, so hovering them directly made the
  // edge slip out from under the cursor and flicker on and off. Instead, a
  // still, invisible layer over the stack (.stack-hit) picks up the mouse and
  // tells the front card what to do. Each frame only changes transforms, which
  // the browser can do without repainting anything.
  const stage = stackEl.querySelector(".stack-stage");
  const hit = el("div", "stack-hit");
  hit.setAttribute("aria-hidden", "true");
  stage.querySelector(".stack-cards").after(hit);
  const TILT = 7, MOVE = 6, PAN = 14, GLARE = 60, EASE = 0.12;
  const aims = new Map(); // each card's "lean toward x, y" function
  cards.forEach((card) => {
    const media = card.querySelector(".tile-media");
    const pic = media.firstElementChild;          // the image or placeholder
    const glare = el("div", "stack-glare");
    media.append(glare);
    const zero = () => ({ tx: 0, ty: 0, rx: 0, ry: 0, px: 0, py: 0, gx: 0, gy: 0 });
    const cur = zero(), tgt = zero();
    let raf = null;
    const tick = () => {
      raf = null;
      let moving = false;
      for (const k in cur) {
        const d = tgt[k] - cur[k];
        if (Math.abs(d) > 0.02) { cur[k] += d * EASE; moving = true; } else cur[k] = tgt[k];
      }
      card.style.transform = `translate(${cur.tx.toFixed(2)}px, ${cur.ty.toFixed(2)}px) ` +
        `rotateX(${cur.rx.toFixed(2)}deg) rotateY(${cur.ry.toFixed(2)}deg)`;
      pic.style.translate = `${cur.px.toFixed(2)}px ${cur.py.toFixed(2)}px`;
      glare.style.translate = `${cur.gx.toFixed(1)}% ${cur.gy.toFixed(1)}%`;
      if (moving) raf = requestAnimationFrame(tick);
    };
    const run = () => { if (!raf) raf = requestAnimationFrame(tick); };
    aims.set(card, (x, y) => {
      Object.assign(tgt, { tx: x * MOVE * 2, ty: y * MOVE * 2, rx: -y * TILT * 2, ry: x * TILT * 2,
                           px: -x * PAN * 2, py: -y * PAN * 2, gx: x * GLARE, gy: y * GLARE });
      run();
    });
    offs.set(card, () => {
      card.classList.remove("active");
      heroClock.release("reading"); // a description opened by a tap is closed: the clock carries on
      Object.assign(tgt, zero());
      run();
    });
    // keyboard: the front card can be tabbed to
    card.addEventListener("focus", () => card.classList.add("active"));
    card.addEventListener("blur", () => offs.get(card)());
  });

  const frontCard = () => cards[front];
  let hitRect = null, mx = 0, my = 0, aimRaf = null;
  const activate = () => {
    hitRect = hit.getBoundingClientRect(); // measured once, not on every move
    frontCard().classList.add("active");
  };
  hit.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") activate(); });
  hit.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    // after a shuffle, the new front card takes over under the cursor
    if (!frontCard().classList.contains("active")) activate();
    mx = e.clientX; my = e.clientY;
    if (!finePointer || reduceMotion || aimRaf) return;
    aimRaf = requestAnimationFrame(() => {
      aimRaf = null;
      aims.get(frontCard())(
        clampHalf((mx - hitRect.left) / hitRect.width - 0.5),
        clampHalf((my - hitRect.top) / hitRect.height - 0.5));
    });
  });
  // moving between the card and its description panel keeps it open
  const leave = (e) => {
    const to = e.relatedTarget, panel = frontCard().querySelector(".tile-more");
    if (to && (to === hit || panel.contains(to))) return;
    offs.get(frontCard())();
  };
  hit.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") leave(e); });
  cards.forEach((c) => c.querySelector(".tile-more").addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") leave(e); }));
  // touch: tap the stack to open or close the front card's description. While it's
  // open the clock holds, so the cards don't shuffle away mid-read. (The "hover" hold
  // below can't do this on phones: the browser ends a touch's hover as soon as the
  // finger lifts.) Closing it in any way (tapping again, tapping elsewhere, an arrow
  // or a dot) lets the clock go on, through offs above.
  hit.addEventListener("pointerup", (e) => {
    if (e.pointerType === "mouse") return;
    if (frontCard().classList.contains("active")) offs.get(frontCard())();
    else { activate(); heroClock.hold("reading"); }
  });
  document.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" && !stage.contains(e.target)) offs.get(frontCard())();
  });

  // arrows, keyboard arrows, and holding the clock while someone's looking
  stage.querySelector(".stack-arrow.prev").addEventListener("click", () => { go(-1); heroClock.restart(); });
  stage.querySelector(".stack-arrow.next").addEventListener("click", () => { go(1); heroClock.restart(); });
  stage.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); go(e.key === "ArrowRight" ? 1 : -1); heroClock.restart(); }
  });
  stage.addEventListener("pointerenter", () => heroClock.hold("hover"));
  stage.addEventListener("pointerleave", () => heroClock.release("hover"));
  stackEl.addEventListener("focusin", () => heroClock.hold("focus"));
  stackEl.addEventListener("focusout", (e) => { if (!stackEl.contains(e.relatedTarget)) heroClock.release("focus"); });

  heroClock.on((e) => {
    if (e === "tick") { go(1); restartFill(); }
    else if (e === "restart") restartFill();
    else stackEl.classList.toggle("paused", e === "pause");
  });
  if (reduceMotion) stackEl.classList.add("static");
  return true;
};

// start the hero clock once the stack is ready (so the first card and the
// first word get their full 3 seconds together)
(async () => {
  if (stackEl) await buildStack();
  if (!reduceMotion && (flip || stackEl)) heroClock.start();
  // pause while the tab is in the background, so word and cards stay in step
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) heroClock.hold("hidden"); else heroClock.release("hidden");
  });
  // ...and while the top of the page is scrolled out of view
  const hero = document.querySelector(".hero") || stackEl?.closest("section"); // service pages: the page-head
  if (hero) {
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) heroClock.release("offscreen"); else heroClock.hold("offscreen");
    }).observe(hero);
  }
  // ...and while the page is being scrolled. Holding only stops the next change from
  // starting: a word or card that's already moving finishes its move, so nothing ever
  // freezes halfway. Once the page has been still for SCROLL_REST (this also covers
  // iPhone's momentum scrolling) the clock carries on, with at least RESUME_GAP before
  // the next change, so nothing jumps the moment scrolling stops.
  const SCROLL_REST = 250, RESUME_GAP = 600; // ms
  let lastScroll = 0, restTimer = null;
  const checkRest = () => {
    const wait = lastScroll + SCROLL_REST - performance.now();
    if (wait > 0) { restTimer = setTimeout(checkRest, wait); return; }
    restTimer = null;
    heroClock.release("scroll", RESUME_GAP);
  };
  window.addEventListener("scroll", () => {
    lastScroll = performance.now();
    heroClock.hold("scroll"); // does nothing if already held
    if (!restTimer) restTimer = setTimeout(checkRest, SCROLL_REST); // one timer, not one per scroll event
  }, { passive: true });
})();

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

// Light / dark switch. It starts on the device's own light/dark setting (and follows
// it if that changes), until the visitor uses the switch: after that their choice is
// remembered. boot.js in each page's <head> applies it before the page paints.
const themeToggle = document.querySelector(".theme-toggle");
if (themeToggle) {
  const root = document.documentElement;
  const sync = () => themeToggle.setAttribute("aria-pressed", String(root.dataset.theme === "light"));
  themeToggle.addEventListener("click", () => {
    const apply = () => {
      if (root.dataset.theme === "light") delete root.dataset.theme;
      else root.dataset.theme = "light";
      try { localStorage.setItem("theme", root.dataset.theme || "dark"); } catch {}
      sync();
    };
    // computers: a soft cross-fade between themes where the browser supports it.
    // Phones and tablets: one clean switch instead. The cross-fade takes a picture of the
    // whole page, and with dozens of colours fading at the same time iPhones stuttered.
    // .theme-switching (styles.css) turns those colour fades off for the switch, so the
    // page repaints once and only the knob slides. It's removed two frames later, once
    // the new colours are in place.
    if (document.startViewTransition && !reduceMotion && finePointer) {
      document.startViewTransition(apply);
    } else {
      root.classList.add("theme-switching");
      apply();
      requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("theme-switching")));
    }
  });
  sync();

  // no saved choice yet: follow the device when it switches between light and dark
  const device = window.matchMedia("(prefers-color-scheme: light)");
  device.addEventListener("change", () => {
    let saved = null;
    try { saved = localStorage.getItem("theme"); } catch {}
    if (saved) return;
    if (device.matches) root.dataset.theme = "light"; else delete root.dataset.theme;
    sync();
  });
}

// The services picker (in the dropdown, and its copy in the phone Menu): choose one
// service, then each town link goes to that town's page with the service highlighted
// (?go=svc-… scrolls to its card; see the "chosen" bit below)
const wirePicker = (root, onPick) => {
  const towns = root.querySelectorAll("a[data-town]");
  towns.forEach((a) => { a.dataset.base = a.getAttribute("href"); });
  root.addEventListener("change", (e) => {
    if (!e.target.matches('input[type="radio"]')) return;
    towns.forEach((a) => { a.href = `${a.dataset.base}?go=svc-${e.target.value}`; });
    onPick?.();
  });
};
// town pages: the card for the service picked in the menu stands out
if (goTo?.startsWith("svc-")) document.getElementById(goTo)?.classList.add("chosen");

// Services dropdown in the top bar (see .nav-drop in styles.css). Pointing at it opens
// it with CSS alone; the arrow button opens and closes it on a click, tap or Enter /
// Space, and Escape or clicking elsewhere closes it
document.querySelectorAll(".nav-drop").forEach((drop) => {
  const btn = drop.querySelector(".nav-drop-toggle");
  const setOpen = (open) => {
    drop.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", String(open));
  };
  // once a service is picked, the panel stays open (even if the pointer slips off)
  // until a town is clicked, or Escape or a click elsewhere
  wirePicker(drop, () => { drop.classList.remove("closed"); setOpen(true); });
  btn.addEventListener("click", () => {
    const open = !drop.classList.contains("open");
    drop.classList.remove("closed");
    setOpen(open);
    if (!open) drop.classList.add("closed"); // stays shut under the pointer until it leaves
  });
  drop.addEventListener("pointerleave", () => drop.classList.remove("closed"));
  drop.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (drop.classList.contains("open") || drop.matches(":hover")) {
      setOpen(false); drop.classList.add("closed"); btn.focus();
    }
  });
  document.addEventListener("pointerdown", (e) => { if (!drop.contains(e.target)) setOpen(false); });
  drop.addEventListener("focusout", (e) => { if (e.relatedTarget && !drop.contains(e.relatedTarget)) setOpen(false); });
});

// Phones: the page links don't fit in the top bar, so a Menu button opens them,
// with "Book a call", in a panel under the bar (see .nav-menu in styles.css)
const navList = document.querySelector(".nav nav");
if (navList) {
  const menuBtn = document.createElement("button");
  menuBtn.type = "button";
  menuBtn.className = "nav-menu";
  menuBtn.textContent = "Menu";
  menuBtn.setAttribute("aria-expanded", "false");
  menuBtn.setAttribute("aria-controls", "nav-panel");
  const panel = document.createElement("div");
  panel.className = "nav-panel";
  panel.id = "nav-panel";
  panel.hidden = true;
  navList.querySelectorAll(":scope > a, :scope > .nav-drop").forEach((el) => {
    if (!el.classList.contains("nav-drop")) { panel.append(el.cloneNode(true)); return; }
    // Services, then its services and towns indented underneath
    panel.append(el.querySelector(".nav-drop-link").cloneNode(true));
    const sub = document.createElement("div");
    sub.className = "nav-sub";
    const hint = document.createElement("span");
    hint.className = "nav-sub-hint";
    hint.textContent = el.querySelector(".nav-drop-hint").textContent;
    sub.append(hint);
    el.querySelectorAll(".nav-drop-col").forEach((col) => {
      const label = document.createElement("span");
      label.className = "nav-sub-label";
      label.textContent = col.querySelector(".nav-drop-label").textContent;
      sub.append(label);
      const body = col.querySelector(".svc-pick") || col.querySelector("ul");
      if (body.matches(".svc-pick")) {
        const pick = body.cloneNode(true);
        pick.removeAttribute("aria-labelledby");
        pick.setAttribute("aria-label", label.textContent);
        pick.querySelectorAll("input").forEach((i) => { i.name = "svc-menu"; i.checked = false; });
        sub.append(pick);
      } else body.querySelectorAll("a").forEach((a) => sub.append(a.cloneNode(true)));
    });
    wirePicker(sub);
    panel.append(sub);
  });
  navList.append(menuBtn, panel);
  navList.closest(".nav").classList.add("has-menu");
  const setMenu = (open) => {
    panel.hidden = !open;
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.textContent = open ? "Close" : "Menu";
  };
  menuBtn.addEventListener("click", () => setMenu(panel.hidden));
  panel.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !panel.hidden) { setMenu(false); menuBtn.focus(); }
  });
  document.addEventListener("pointerdown", (e) => { if (!panel.hidden && !navList.contains(e.target)) setMenu(false); });
  navList.addEventListener("focusout", (e) => {
    if (!panel.hidden && e.relatedTarget && !navList.contains(e.relatedTarget)) setMenu(false);
  });
  matchMedia("(min-width: 861px)").addEventListener("change", (e) => { if (e.matches) setMenu(false); });
}
