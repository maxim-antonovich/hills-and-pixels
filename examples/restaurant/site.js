// Vela: quiet interactions
document.documentElement.classList.add("js");

// the reservation card: no sending, just a stamped thank-you
const card = document.querySelector(".card");
card.addEventListener("submit", (e) => {
  e.preventDefault();
  card.querySelector(".done").textContent = card.dataset.thanks;
  card.classList.add("sent");
});
