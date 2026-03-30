// ═══════════════════════════════════════════════════
// BlackKalpak — Frontend App.js
// Telegram Mini App + Booking logic
// ═══════════════════════════════════════════════════

const API_BASE = window.location.origin;
const tg = window.Telegram?.WebApp;

// ── Init Telegram WebApp ─────────────────────────────
if (tg) {
  tg.ready();
  tg.expand();
  tg.enableClosingConfirmation();
  // Apply Telegram theme colors
  document.documentElement.style.setProperty('--tg-bg', tg.backgroundColor || '#000');
}

// ── State ────────────────────────────────────────────
const state = {
  currentStep: 1,
  selectedService: null,
  selectedServiceName: '',
  selectedServicePrice: 0,
  selectedServiceDuration: 0,
  selectedDate: '',
  selectedTime: '',
  bookedSlots: [],
};

// ── Loader ───────────────────────────────────────────
window.addEventListener('load', () => {
  setTimeout(() => {
    document.getElementById('loader')?.classList.add('hidden');
  }, 1800);
  initApp();
});

function initApp() {
  setupNavbar();
  animateStats();
  setupDateInput();
  setupServiceOptions();
  setupNavLinks();

  // Pre-fill name from Telegram if available
  if (tg?.initDataUnsafe?.user) {
    const u = tg.initDataUnsafe.user;
    const nameInput = document.getElementById('nameInput');
    if (nameInput && u.first_name) {
      nameInput.value = [u.first_name, u.last_name].filter(Boolean).join(' ');
    }
  }
}

// ── Navbar scroll effect ─────────────────────────────
function setupNavbar() {
  const navbar = document.getElementById('navbar');
  if (!navbar) return;
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 20);
  }, { passive: true });
}

// ── Nav links active state ────────────────────────────
function setupNavLinks() {
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-link');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        navLinks.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + e.target.id));
      }
    });
  }, { threshold: 0.4 });
  sections.forEach(s => observer.observe(s));
}

// ── Animate counters ─────────────────────────────────
function animateStats() {
  const counters = document.querySelectorAll('.stat-num[data-target]');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const target = parseInt(el.dataset.target);
        let current = 0;
        const step = Math.ceil(target / 60);
        const timer = setInterval(() => {
          current = Math.min(current + step, target);
          el.textContent = current.toLocaleString();
          if (current >= target) clearInterval(timer);
        }, 25);
        observer.unobserve(el);
      }
    });
  }, { threshold: 0.5 });
  counters.forEach(c => observer.observe(c));
}

// ── Service card click (hero section) ────────────────
function selectService(card) {
  document.querySelectorAll('.service-card').forEach(c => c.classList.remove('selected'));
  card.classList.add('selected');
  state.selectedServiceName = card.dataset.service;
  state.selectedServicePrice = parseInt(card.dataset.price);
  state.selectedServiceDuration = parseInt(card.dataset.duration);

  // Sync with form radio buttons
  const radio = document.querySelector(`input[name="service"][value="${state.selectedServiceName}"]`);
  if (radio) {
    radio.checked = true;
    radio.closest('.service-option')?.classList.add('selected');
  }

  // Show preview
  const preview = document.getElementById('selectedPreview');
  if (preview) {
    preview.style.display = 'block';
    document.getElementById('previewName').textContent = state.selectedServiceName;
    document.getElementById('previewPrice').textContent = formatPrice(state.selectedServicePrice);
  }

  setTimeout(() => scrollToBooking(), 600);
}

// ── Form service options setup ────────────────────────
function setupServiceOptions() {
  document.querySelectorAll('.service-option').forEach(option => {
    option.addEventListener('click', () => {
      document.querySelectorAll('.service-option').forEach(o => o.classList.remove('selected'));
      option.classList.add('selected');
      state.selectedServiceName = option.dataset.service;
      state.selectedServicePrice = parseInt(option.dataset.price);
      state.selectedServiceDuration = parseInt(option.dataset.duration);
    });
  });
}

// ── Date input setup ─────────────────────────────────
function setupDateInput() {
  const dateInput = document.getElementById('dateInput');
  if (!dateInput) return;

  // Set min date to today
  const today = new Date();
  const maxDate = new Date(today);
  maxDate.setDate(today.getDate() + 30);
  dateInput.min = formatDate(today);
  dateInput.max = formatDate(maxDate);

  dateInput.addEventListener('change', () => {
    state.selectedDate = dateInput.value;
    state.selectedTime = '';
    document.getElementById('timeInput').value = '';
    loadTimeSlots(dateInput.value);
  });
}

// ── Load time slots ───────────────────────────────────
async function loadTimeSlots(date) {
  const container = document.getElementById('timeSlots');
  if (!container) return;
  container.innerHTML = '<div class="time-loading">⏳ Vaqtlar yuklanmoqda...</div>';

  const slots = generateTimeSlots();
  let bookedTimes = [];

  try {
    const resp = await fetch(`${API_BASE}/api/bookings/public?date=${date}`);
    if (resp.ok) {
      const data = await resp.json();
      bookedTimes = data.map(b => b.booking_time.substring(11, 16));
    }
  } catch (e) {
    console.warn('Could not load booked slots:', e);
  }

  const selectedDow = new Date(date).getDay(); // 0=Sun
  if (selectedDow === 0) {
    container.innerHTML = '<div class="time-loading" style="color:#ef4444">❌ Yakshanba — dam olish kuni</div>';
    return;
  }

  container.innerHTML = '';
  slots.forEach(time => {
    const div = document.createElement('div');
    const isBooked = bookedTimes.includes(time);
    div.className = `time-slot${isBooked ? ' booked' : ''}`;
    div.textContent = time;
    if (!isBooked) {
      div.addEventListener('click', () => {
        document.querySelectorAll('.time-slot').forEach(s => s.classList.remove('selected'));
        div.classList.add('selected');
        state.selectedTime = time;
        document.getElementById('timeInput').value = time;
        updateSummary();
      });
    }
    container.appendChild(div);
  });
}

function generateTimeSlots() {
  const slots = [];
  for (let h = 9; h <= 20; h++) {
    slots.push(`${String(h).padStart(2,'0')}:00`);
    if (h < 20) slots.push(`${String(h).padStart(2,'0')}:30`);
  }
  return slots;
}

// ── Multi-step form ───────────────────────────────────
function nextStep(step) {
  if (step === 2) {
    // Validate service selection
    const selectedOption = document.querySelector('.service-option.selected');
    if (!selectedOption && !state.selectedServiceName) {
      showToast('❗ Xizmatni tanlang!', 'error');
      document.querySelectorAll('.service-option').forEach(o => {
        o.style.animation = 'shake 0.4s ease';
        setTimeout(() => o.style.animation = '', 400);
      });
      return;
    }
    // Set from selected option if not already
    if (selectedOption && !state.selectedServiceName) {
      state.selectedServiceName = selectedOption.dataset.service;
      state.selectedServicePrice = parseInt(selectedOption.dataset.price);
      state.selectedServiceDuration = parseInt(selectedOption.dataset.duration);
    }
  }

  if (step === 3) {
    const nameInput = document.getElementById('nameInput');
    const phoneInput = document.getElementById('phoneInput');
    let valid = true;

    if (!nameInput.value.trim() || nameInput.value.trim().length < 2) {
      showFieldError('nameError', 'Ism kamida 2 ta harf bo\'lishi kerak');
      nameInput.classList.add('error');
      valid = false;
    } else {
      clearFieldError('nameError');
      nameInput.classList.remove('error');
    }

    const phone = phoneInput.value.trim();
    if (!phone || !validatePhone(phone)) {
      showFieldError('phoneError', 'To\'g\'ri telefon raqam kiriting');
      phoneInput.classList.add('error');
      valid = false;
    } else {
      clearFieldError('phoneError');
      phoneInput.classList.remove('error');
    }

    if (!valid) return;
    updateSummary();
  }

  goToStep(step);
}

function prevStep(step) {
  goToStep(step);
}

function goToStep(step) {
  // Hide all steps
  document.querySelectorAll('.form-step').forEach(s => s.classList.add('hidden'));
  // Show target
  document.getElementById(`formStep${step}`)?.classList.remove('hidden');
  state.currentStep = step;

  // Update indicators
  for (let i = 1; i <= 3; i++) {
    const ind = document.getElementById(`step${i}-ind`);
    if (!ind) continue;
    ind.classList.remove('active', 'done');
    if (i < step) ind.classList.add('done');
    else if (i === step) ind.classList.add('active');
  }

  // Update step lines
  const lines = document.querySelectorAll('.step-line');
  lines.forEach((line, idx) => {
    line.classList.toggle('done', idx + 1 < step);
  });
}

// ── Update booking summary ────────────────────────────
function updateSummary() {
  const summary = document.getElementById('bookingSummary');
  if (!summary) return;

  const date = document.getElementById('dateInput')?.value;
  const time = state.selectedTime;

  if (state.selectedServiceName && date && time) {
    summary.style.display = 'block';
    document.getElementById('sumService').textContent = state.selectedServiceName;
    document.getElementById('sumPrice').textContent = formatPrice(state.selectedServicePrice);
    document.getElementById('sumTime').textContent = `${formatDisplayDate(date)} — ${time}`;
    document.getElementById('sumName').textContent = document.getElementById('nameInput')?.value || '—';
    document.getElementById('sumPhone').textContent = document.getElementById('phoneInput')?.value || '—';
  }
}

// ── Submit booking ────────────────────────────────────
async function submitBooking(e) {
  e.preventDefault();

  const date = document.getElementById('dateInput')?.value;
  const time = state.selectedTime;

  if (!state.selectedServiceName) { showToast('❗ Xizmat tanlanmagan', 'error'); return; }
  if (!date) { showToast('❗ Sanani tanlang', 'error'); return; }
  if (!time) { showToast('❗ Vaqtni tanlang', 'error'); return; }

  const bookingTime = new Date(`${date}T${time}:00`);
  const userId = tg?.initDataUnsafe?.user?.id?.toString() || null;

  const payload = {
    user_id: userId,
    name: document.getElementById('nameInput').value.trim(),
    phone: document.getElementById('phoneInput').value.trim(),
    service: state.selectedServiceName,
    service_price: state.selectedServicePrice,
    service_duration: state.selectedServiceDuration,
    booking_time: bookingTime.toISOString(),
    notes: document.getElementById('notesInput')?.value.trim() || null,
  };

  // Show loading
  const submitBtn = document.getElementById('submitBtn');
  const submitText = document.getElementById('submitText');
  const submitSpinner = document.getElementById('submitSpinner');
  submitBtn.disabled = true;
  submitText.classList.add('hidden');
  submitSpinner.classList.remove('hidden');

  try {
    const resp = await fetch(`${API_BASE}/api/book`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await resp.json();

    if (resp.ok) {
      showSuccess(data);
    } else {
      const errMsg = data.detail || 'Xatolik yuz berdi';
      showToast(`❌ ${errMsg}`, 'error');
    }
  } catch (err) {
    showToast('❌ Server bilan ulanishda xatolik', 'error');
    console.error(err);
  } finally {
    submitBtn.disabled = false;
    submitText.classList.remove('hidden');
    submitSpinner.classList.add('hidden');
  }
}

function showSuccess(booking) {
  document.getElementById('bookingForm')?.classList.add('hidden');
  const ss = document.getElementById('successScreen');
  ss?.classList.remove('hidden');

  document.getElementById('successMessage').textContent =
    `Bron #${booking.id} qabul qilindi! Tez orada bog'lanamiz.`;

  document.getElementById('successDetails').innerHTML = `
    ✂️ <strong>${booking.service}</strong><br />
    📅 ${new Date(booking.booking_time).toLocaleString('uz-UZ', {dateStyle:'medium', timeStyle:'short'})}<br />
    💰 ${formatPrice(booking.service_price)}<br />
    📞 ${booking.phone}
  `;

  // Scroll to success
  document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' });

  // Notify Telegram WebApp
  if (tg) {
    tg.showAlert(`✅ Bron qabul qilindi!\nVaqt: ${booking.booking_time.substring(0,16).replace('T',' ')}`);
  }
}

function resetForm() {
  document.getElementById('bookingForm')?.classList.remove('hidden');
  document.getElementById('successScreen')?.classList.add('hidden');
  document.getElementById('bookingForm')?.reset();
  document.querySelectorAll('.service-option').forEach(o => o.classList.remove('selected'));
  document.getElementById('timeSlots').innerHTML = '<div class="time-loading">Sanani tanlang...</div>';
  document.getElementById('bookingSummary').style.display = 'none';
  Object.assign(state, { selectedService: null, selectedServiceName: '', selectedServicePrice: 0, selectedTime: '', selectedDate: '' });
  goToStep(1);
}

// ── Helpers ───────────────────────────────────────────
function scrollToBooking() {
  document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function scrollToSection(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
}

function formatPrice(amount) {
  return new Intl.NumberFormat('uz-UZ').format(amount) + ' so\'m';
}

function formatDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function formatDisplayDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('uz-UZ', { day:'numeric', month:'long', weekday:'short' });
}

function validatePhone(phone) {
  const clean = phone.replace(/\s|-/g, '');
  return /^(\+998|998|0)?[0-9]{9}$/.test(clean);
}

function showFieldError(id, msg) {
  const el = document.getElementById(id);
  if (el) { el.textContent = msg; el.classList.add('visible'); }
}

function clearFieldError(id) {
  const el = document.getElementById(id);
  if (el) { el.textContent = ''; el.classList.remove('visible'); }
}

function showToast(msg, type = 'info') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.className = `toast ${type} show`;
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), 3500);
}

// ── CSS Shake animation (dynamic) ─────────────────────
const shakeStyle = document.createElement('style');
shakeStyle.textContent = `
  @keyframes shake {
    0%,100% { transform: translateX(0); }
    25% { transform: translateX(-6px); }
    75% { transform: translateX(6px); }
  }
`;
document.head.appendChild(shakeStyle);
