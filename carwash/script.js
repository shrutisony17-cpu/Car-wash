const STORAGE = { theme: "freshwave-theme", bookings: "freshwave-bookings" };

function safeGet(key) { try { return localStorage.getItem(key); } catch (_) { return null; } }
function safeSet(key, value) { try { localStorage.setItem(key, value); return true; } catch (_) { return false; } }

const themeToggle = document.getElementById("themeToggle");
const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");
const backToTop = document.getElementById("backToTop");

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  if (themeToggle) themeToggle.textContent = theme === "dark" ? "☀" : "☾";
}

if (themeToggle) {
  const saved = safeGet(STORAGE.theme);
  applyTheme(saved || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  themeToggle.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(next); safeSet(STORAGE.theme, next);
  });
}

function closeMenu() {
  navLinks?.classList.remove("open");
  menuToggle?.setAttribute("aria-expanded", "false");
  document.body.classList.remove("menu-open");
  if (menuToggle) menuToggle.textContent = "☰";
}
if (menuToggle) menuToggle.addEventListener("click", () => {
  const open = navLinks.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.textContent = open ? "×" : "☰";
  document.body.classList.toggle("menu-open", open);
});
navLinks?.querySelectorAll("a").forEach(link => link.addEventListener("click", closeMenu));
addEventListener("resize", () => { if (innerWidth > 900) closeMenu(); });

window.addEventListener("scroll", () => backToTop?.classList.toggle("visible", scrollY > 300), { passive: true });
backToTop?.addEventListener("click", () => scrollTo({ top: 0, behavior: "smooth" }));

const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add("visible"); observer.unobserve(entry.target); } });
}, { threshold: .12 });
document.querySelectorAll(".reveal").forEach(element => observer.observe(element));

window.addEventListener("load", () => {
  setTimeout(() => document.querySelector(".page-loader")?.classList.add("done"), 220);
});

document.querySelectorAll("[data-count]").forEach(element => {
  const target = Number(element.dataset.count);
  const suffix = element.dataset.suffix ?? (element.textContent.includes("%") ? "%" : "+");
  element.textContent = `${target}${suffix}`;
});

function getBookings() {
  try { const value = JSON.parse(safeGet(STORAGE.bookings) || "[]"); return Array.isArray(value) ? value : []; } catch (_) { return []; }
}
function formatDate(value) { return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { year:"numeric", month:"short", day:"numeric" }); }
function todayString() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; }

const bookingForm = document.getElementById("bookingForm");
if (bookingForm) {
  const dateInput = document.getElementById("date");
  const packageSelect = document.getElementById("package");
  const successMessage = document.getElementById("successMessage");
  const submitBooking = document.getElementById("submitBooking");
  const container = document.getElementById("bookingsContainer");
  dateInput.min = todayString();

  const requestedPackage = new URLSearchParams(location.search).get("package");
  if (requestedPackage) packageSelect.value = requestedPackage;

  function setError(field, message) {
    const input = document.getElementById(field);
    const error = document.getElementById(`${field}Error`);
    input?.classList.toggle("invalid", Boolean(message));
    input?.setAttribute("aria-invalid", String(Boolean(message)));
    if (error) error.textContent = message;
  }
  function validate() {
    const name = document.getElementById("name").value.trim();
    const phone = document.getElementById("phone").value.trim();
    let valid = true;
    if ((name.match(/[A-Za-z]/g) || []).length < 3) { setError("name","Enter at least 3 letters."); valid=false; } else setError("name","");
    if (!/^\d{10}$/.test(phone)) { setError("phone","Enter exactly 10 digits."); valid=false; } else setError("phone","");
    if (!packageSelect.value) { setError("package","Please choose a package."); valid=false; } else setError("package","");
    if (!dateInput.value) { setError("date","Please choose a date."); valid=false; } else if (dateInput.value < todayString()) { setError("date","Date cannot be in the past."); valid=false; } else setError("date","");
    return valid;
  }
  function renderBookings() {
    const bookings = getBookings();
    if (!bookings.length) { container.innerHTML = '<p class="empty-state">No bookings yet.</p>'; return; }
    container.innerHTML = `<ul class="booking-list">${bookings.map(b => `<li class="booking-item"><div><strong>${b.packageName}</strong><span>${b.name} • ${formatDate(b.date)} • ${b.phone}</span></div><button type="button" class="cancel-btn" data-id="${b.id}" aria-label="Cancel ${b.packageName} booking">Cancel booking</button></li>`).join("")}</ul>`;
  }
  container?.addEventListener("click", event => {
    const button = event.target.closest(".cancel-btn");
    if (!button) return;
    const remaining = getBookings().filter(b => b.id !== button.dataset.id);
    safeSet(STORAGE.bookings, JSON.stringify(remaining));
    renderBookings();
    successMessage.textContent = "Booking canceled.";
    successMessage.classList.add("show");
  });
  bookingForm.addEventListener("submit", event => {
    event.preventDefault(); successMessage.classList.remove("show");
    if (!validate()) { bookingForm.querySelector(".invalid")?.focus(); return; }
    submitBooking.disabled=true; submitBooking.classList.add("loading"); submitBooking.setAttribute("aria-busy","true");
    setTimeout(() => {
      const booking = { id:`${Date.now()}-${Math.random().toString(16).slice(2)}`, name:document.getElementById("name").value.trim(), phone:document.getElementById("phone").value.trim(), packageName:packageSelect.value, date:dateInput.value };
      const bookings=getBookings(); bookings.unshift(booking); safeSet(STORAGE.bookings, JSON.stringify(bookings));
      renderBookings();
      successMessage.textContent = "Booking confirmed! We look forward to seeing you.";
      successMessage.classList.add("show");
      submitBooking.disabled=false; submitBooking.classList.remove("loading"); submitBooking.removeAttribute("aria-busy"); bookingForm.reset();
      if (requestedPackage) packageSelect.value=requestedPackage;
    }, 900);
  });
  renderBookings();
}

const contactForm = document.getElementById("contactForm");
if (contactForm) contactForm.addEventListener("submit", event => {
  event.preventDefault();
  const name=document.getElementById("contactName").value.trim();
  const email=document.getElementById("contactEmail").value.trim();
  const message=document.getElementById("message").value.trim();
  const success=document.getElementById("contactSuccess");
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length<10) {
    success.textContent="Please enter your name, a valid email, and a message of at least 10 characters.";
  } else {
    success.textContent="Message sent! The FreshWave team will get back to you soon.";
    contactForm.reset();
  }
  success.classList.add("show");
});
