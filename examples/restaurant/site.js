// Vela — quiet interactions
document.documentElement.classList.add("js");

// sections settle into place as you read down the page
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
}, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
document.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));

// the reservation card: no sending, just a stamped thank-you
const card = document.querySelector(".card");
card.addEventListener("submit", (e) => {
  e.preventDefault();
  card.querySelector(".done").textContent = card.dataset.thanks;
  card.classList.add("sent");
});
