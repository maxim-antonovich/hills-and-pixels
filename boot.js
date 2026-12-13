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

// Pictures are AVIF (about half the size of JPEG) with the original kept in
// data-fallback. A browser that can't show AVIF gets the original instead. Listening
// here, in the <head>, catches every picture on the page, even before site.js runs.
document.addEventListener("error", function (e) {
  var img = e.target;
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
