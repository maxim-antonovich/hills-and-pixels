// Runs in the <head>, before anything is drawn, so saved choices apply with no flash:
// the visitor's accessibility settings (a11y.js).
// Everything is read from this browser only. Nothing is ever sent anywhere.
// Clean address in the bar: someone arriving through an old link like /services.html
// sees /services instead (and / for /index.html). Same page, so nothing reloads. Not
// when previewing from the files on a computer (file://), where .html is needed.
(function () {
  try {
    if (location.protocol === "file:") return;
    var path = location.pathname;
    var clean = path.replace(/\/index\.html$/, "/").replace(/\.html$/, "");
    if (clean !== path) history.replaceState(history.state, "", clean + location.search + location.hash);
  } catch (e) {}
})();

// Skeletons: a picture shows a grey shimmering placeholder until it arrives (site.css,
// "SKELETONS"). Listening here, in the <head>, sees every picture's load, even the first.
// This runs before the AVIF fallback below, so a picture that is switching to its
// fallback keeps its placeholder until the fallback arrives.
(function () {
  document.documentElement.classList.add("sk");
  var done = function (img) { img.classList.add("is-loaded"); };
  document.addEventListener("load", function (e) {
    if (e.target && e.target.tagName === "IMG") done(e.target);
  }, true);
  document.addEventListener("error", function (e) {
    var img = e.target;
    if (!img || img.tagName !== "IMG") return;
    if (img.hasAttribute("srcset")) return; // the full-size picture is next (below)
    if (img.dataset && img.dataset.fallback && img.getAttribute("src") !== img.dataset.fallback) return; // the fallback is on its way
    done(img); // nothing more is coming: stop the shimmer
  }, true);
  // anything that finished before a listener could hear it
  addEventListener("load", function () {
    [].forEach.call(document.images, function (img) { if (img.complete) done(img); });
  });
})();

// Pictures are AVIF (about half the size of JPEG) with the original kept in
// data-fallback. A browser that can't show AVIF gets the original instead. Listening
// here, in the <head>, catches every picture on the page, even before site.js runs.
document.addEventListener("error", function (e) {
  var img = e.target;
  // a smaller copy (srcset) that's missing or can't be shown: use the full-size picture
  if (img && img.tagName === "IMG" && img.hasAttribute("srcset")) { img.removeAttribute("srcset"); return; }
  if (img && img.tagName === "IMG" && img.dataset && img.dataset.fallback && img.getAttribute("src") !== img.dataset.fallback) {
    img.src = img.dataset.fallback;
  }
}, true);

(function () {
  var root = document.documentElement;
  try {
    var a = JSON.parse(localStorage.getItem("a11y") || "{}");
    if (a.text && a.text !== "default") root.dataset.text = a.text;
    ["contrast", "motion", "dyslexic", "links", "cursor"].forEach(function (k) {
      if (a[k]) root.classList.add("a11y-" + k);
    });
  } catch (e) {}
})();

// LITE MODE: older or slower computers get a lighter version of the effects (no
// frosted-glass blur, calmer ribbons). Decided here, before anything is drawn, from
// what this browser remembered last time (site.js measures and remembers it), or from
// a device that says it is low-powered. Test it with ?lite=1, turn it off with ?lite=0,
// and ?lite=auto goes back to measuring. Nothing is ever sent anywhere.
(function () {
  var root = document.documentElement;
  try {
    var q = /[?&]lite=(1|0|auto)\b/.exec(location.search);
    if (q) {
      if (q[1] === "auto") localStorage.removeItem("lite");
      else localStorage.setItem("lite", q[1] === "1" ? "on" : "off");
    }
    var v = localStorage.getItem("lite") || "";
    var n = navigator, weak = (n.hardwareConcurrency && n.hardwareConcurrency <= 2) || (n.deviceMemory && n.deviceMemory <= 2) || (n.connection && n.connection.saveData);
    // "auto:<time>" is a measurement from site.js, kept for 30 days and then re-checked
    var measured = v.indexOf("auto:") === 0 && +v.slice(5) > Date.now();
    if (v === "on" || (v !== "off" && (weak || measured))) root.classList.add("lite");
  } catch (e) {}
})();
