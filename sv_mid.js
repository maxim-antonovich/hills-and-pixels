document.documentElement.style.scrollBehavior = "auto";
await new Promise((r) => setTimeout(r, 500));
document.querySelectorAll(".reveal").forEach((e) => e.classList.remove("reveal"));
document.getAnimations().forEach((a) => { try { a.finish(); } catch {} });
scrollTo(0, 1000);
await new Promise((r) => setTimeout(r, 300));
document.getAnimations().forEach((a) => { try { a.finish(); } catch {} });
return [0, 0, 1280, 850];
