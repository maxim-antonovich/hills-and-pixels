// Runs in the <head>, before anything is drawn, so saved choices apply with no flash:
// the light/dark theme and the visitor's accessibility settings (a11y.js).
// Everything is read from this browser only. Nothing is ever sent anywhere.
(function () {
  var root = document.documentElement;
  try {
    if (localStorage.getItem("theme") === "light") root.dataset.theme = "light";
    var a = JSON.parse(localStorage.getItem("a11y") || "{}");
    if (a.text && a.text !== "default") root.dataset.text = a.text;
    ["contrast", "motion", "dyslexic", "links", "cursor"].forEach(function (k) {
      if (a[k]) root.classList.add("a11y-" + k);
    });
  } catch (e) {}
})();
