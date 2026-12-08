// Runs in the <head>, before anything is drawn, so saved choices apply with no flash:
// the light/dark theme and the visitor's accessibility settings (a11y.js).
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

(function () {
  var root = document.documentElement;
  try {
    // a choice made with the switch wins; otherwise follow the device's light/dark setting
    var saved = localStorage.getItem("theme");
    var light = saved ? saved === "light" : window.matchMedia("(prefers-color-scheme: light)").matches;
    if (light) root.dataset.theme = "light";
    var a = JSON.parse(localStorage.getItem("a11y") || "{}");
    if (a.text && a.text !== "default") root.dataset.text = a.text;
    ["contrast", "motion", "dyslexic", "links", "cursor"].forEach(function (k) {
      if (a[k]) root.classList.add("a11y-" + k);
    });
  } catch (e) {}
})();
