// Whitcombe Lyle LLP — restrained interactions
document.documentElement.classList.add("js");

// slow fades as the page is read
document.querySelectorAll(".opening h1, .office, .areas li, .quote blockquote, .person, .tenet, .letter").forEach((el) => el.setAttribute("data-fade", ""));
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
}, { threshold: 0.12 });
document.querySelectorAll("[data-fade]").forEach((el) => io.observe(el));

// the letter is dated today, and signs itself with the name you type
const toRoman = (n) => [["M", 1000], ["CM", 900], ["D", 500], ["CD", 400], ["C", 100], ["XC", 90], ["L", 50], ["XL", 40], ["X", 10], ["IX", 9], ["V", 5], ["IV", 4], ["I", 1]]
  .reduce((out, [r, v]) => { while (n >= v) { out += r; n -= v; } return out; }, "");
const today = new Date();
document.getElementById("letter-date").textContent =
  `${today.toLocaleDateString("en-CA", { month: "long", day: "numeric" })}, ${toRoman(today.getFullYear())}`;

const letter = document.querySelector(".letter");
const nameInput = letter.querySelector('input[name="name"]');
const signature = letter.querySelector(".signature");
nameInput.addEventListener("input", () => { signature.textContent = nameInput.value.trim() || "\u00a0"; });

letter.addEventListener("submit", (e) => {
  e.preventDefault();
  letter.querySelector(".done").textContent = letter.dataset.thanks;
  letter.classList.add("sent");
});
