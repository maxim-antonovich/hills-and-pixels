// Hills & Pixels: the booking form (/book) and the thank-you page (/thank-you).
// Loaded on those two pages only, alongside site.js.
(() => {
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
  const want = new URLSearchParams(location.search).get("want");
  if (want === "check") pickCheck();
  // from a price or a service page: book?want=web|logo|graphic picks that service
  const WANT = { web: "Website design", logo: "Logo design", graphic: "Graphic design" };
  if (WANT[want]) { type.value = WANT[want]; syncCheck(); }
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
})();
