// Portfolio page: the Websites / Design tabs.
// The boxes are laid out by the stylesheet (styles.css, "The mosaic"), so there's
// nothing to measure or move here, and nothing runs while you scroll or resize.
(() => {
  const tabs = [...document.querySelectorAll(".work-page .filter[data-topic]")];
  const walls = [...document.querySelectorAll(".mosaic[data-topic]")];
  if (!tabs.length || !walls.length) return;

  const show = (topic) => {
    if (!walls.some((w) => w.dataset.topic === topic)) topic = walls[0].dataset.topic;
    tabs.forEach((t) => {
      const on = t.dataset.topic === topic;
      t.classList.toggle("active", on);
      t.setAttribute("aria-pressed", String(on));
    });
    walls.forEach((w) => { w.hidden = w.dataset.topic !== topic; });
    document.querySelectorAll(".work-page [data-for]").forEach((el) => { el.hidden = el.dataset.for !== topic; });
    document.querySelectorAll(".tile.open").forEach((t) => t.classList.remove("open"));
  };

  tabs.forEach((t) => t.addEventListener("click", () => show(t.dataset.topic)));
  // links like work.html?tab=design open on that tab
  show(new URLSearchParams(location.search).get("tab"));
})();
