// ═══════════════════════════════════════════════════
// BlackKalpak — Admin Panel JS
// Real-time polling, charts, bookings CRUD
// ═══════════════════════════════════════════════════

const API = window.location.origin;
let authToken = localStorage.getItem('bk_admin_token') || '';
let allBookings = [];
let lastSyncTime = null;
let pollingInterval = null;
let isPolling = false;
const POLL_INTERVAL = 3000; // 3 seconds

// ═══════════════════
//  AUTH
// ═══════════════════
async function doLogin(e) {
  e.preventDefault();
  const pass = document.getElementById('adminPassword').value;
  const loginBtn = document.getElementById('loginBtn');
  const loginText = document.getElementById('loginText');
  const loginSpinner = document.getElementById('loginSpinner');

  loginBtn.disabled = true;
  loginText.classList.add('hidden');
  loginSpinner.classList.remove('hidden');

  try {
    const resp = await fetch(`${API}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: pass }),
    });

    if (resp.ok) {
      const data = await resp.json();
      authToken = data.access_token;
      localStorage.setItem('bk_admin_token', authToken);
      showAdminApp();
    } else {
      document.getElementById('loginError').classList.remove('hidden');
      document.getElementById('adminPassword').value = '';
      document.getElementById('adminPassword').focus();
    }
  } catch (err) {
    showToast('❌ Server bilan ulanishda xatolik', 'error');
  } finally {
    loginBtn.disabled = false;
    loginText.classList.remove('hidden');
    loginSpinner.classList.add('hidden');
  }
}

function doLogout() {
  authToken = '';
  localStorage.removeItem('bk_admin_token');
  stopPolling();
  document.getElementById('adminApp').classList.add('hidden');
  document.getElementById('loginScreen').classList.remove('hidden');
  document.getElementById('loginError').classList.add('hidden');
}

// ═══════════════════
//  APP INIT
// ═══════════════════
window.addEventListener('DOMContentLoaded', () => {
  if (authToken) {
    verifyToken();
  }
});

async function verifyToken() {
  try {
    const resp = await fetch(`${API}/api/stats`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (resp.ok) {
      showAdminApp();
    } else {
      authToken = '';
      localStorage.removeItem('bk_admin_token');
    }
  } catch {
    // Server might be down, still let user in with stored token
    showAdminApp();
  }
}

function showAdminApp() {
  document.getElementById('loginScreen').classList.add('hidden');
  document.getElementById('adminApp').classList.remove('hidden');
  initAdmin();
}

async function initAdmin() {
  await loadStats();
  await loadBookings();
  drawCharts();
  startPolling();
}

// ═══════════════════
//  PAGES
// ═══════════════════
function showPage(page, navEl) {
  document.querySelectorAll('.page').forEach(p => { p.classList.remove('active'); p.classList.add('hidden'); });
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  const pageEl = document.getElementById(`${page}Page`);
  if (pageEl) { pageEl.classList.remove('hidden'); pageEl.classList.add('active'); }
  if (navEl) navEl.classList.add('active');

  const titles = { dashboard: 'Dashboard', bookings: 'Bronlar', calendar: 'Kalendar' };
  document.getElementById('headerTitle').textContent = titles[page] || page;

  if (page === 'bookings') renderBookingsTable(allBookings);
  if (page === 'calendar') renderCalendar();
  if (page === 'dashboard') drawCharts();

  // Close sidebar on mobile
  if (window.innerWidth < 768) {
    document.getElementById('sidebar').classList.remove('open');
  }
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('sidebar').classList.toggle('collapsed');
}

// ═══════════════════
//  STATS
// ═══════════════════
async function loadStats() {
  try {
    const resp = await fetch(`${API}/api/stats`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (!resp.ok) return;
    const stats = await resp.json();
    updateStatsUI(stats);
    return stats;
  } catch (e) { console.error('Stats error:', e); }
}

function updateStatsUI(stats) {
  animateNumber('statTotal', stats.total);
  animateNumber('statPending', stats.pending);
  animateNumber('statConfirmed', stats.confirmed);
  animateNumber('statToday', stats.today);
  document.getElementById('statRevenue').textContent = formatPrice(stats.revenue || 0);

  // Pending badge
  const badge = document.getElementById('pendingBadge');
  if (stats.pending > 0) {
    badge.textContent = stats.pending;
    badge.classList.add('visible');
  } else {
    badge.classList.remove('visible');
  }
}

function animateNumber(id, target) {
  const el = document.getElementById(id);
  if (!el) return;
  const start = parseInt(el.textContent) || 0;
  const diff = target - start;
  if (diff === 0) return;
  const frames = 30;
  let f = 0;
  const timer = setInterval(() => {
    f++;
    const v = Math.round(start + (diff * f / frames));
    el.textContent = v.toLocaleString();
    if (f >= frames) clearInterval(timer);
  }, 16);
}

// ═══════════════════
//  BOOKINGS
// ═══════════════════
async function loadBookings(since = null) {
  try {
    let url = `${API}/api/bookings?limit=200`;
    if (since) url += `&since=${since.toISOString()}`;

    const resp = await fetch(url, {
      headers: { Authorization: `Bearer ${authToken}` },
    });

    if (resp.status === 401) { doLogout(); return; }
    if (!resp.ok) return;

    const bookings = await resp.json();

    if (since) {
      // Merge new/updated bookings
      bookings.forEach(newB => {
        const idx = allBookings.findIndex(b => b.id === newB.id);
        if (idx >= 0) allBookings[idx] = newB;
        else {
          allBookings.unshift(newB);
          showNewBookingAlert(newB);
        }
      });
    } else {
      allBookings = bookings;
    }

    lastSyncTime = new Date();
    updateLastSyncUI();
    renderRecentBookings();

    // Re-render table if on bookings page
    const bookingsPage = document.getElementById('bookingsPage');
    if (bookingsPage?.classList.contains('active')) {
      filterBookings();
    }
  } catch (e) {
    console.error('Bookings load error:', e);
    setPollingStatus(false);
  }
}

function renderBookingsTable(bookings) {
  const tbody = document.getElementById('bookingsBody');
  const empty = document.getElementById('tableEmpty');
  const count = document.getElementById('bookingsCount');

  count.textContent = `${bookings.length} ta bron`;

  if (!bookings.length) {
    tbody.innerHTML = '';
    empty?.classList.remove('hidden');
    return;
  }
  empty?.classList.add('hidden');

  tbody.innerHTML = bookings.map(b => {
    const statusMap = { pending: '⏳ Kutmoqda', confirmed: '✅ Tasdiqlangan', cancelled: '❌ Bekor' };
    const serviceIcon = { 'Soch kesish': '✂️', 'Saqol olish': '🪒', 'Kompleks': '💈' };
    const dt = new Date(b.booking_time);
    const dateStr = dt.toLocaleDateString('uz-UZ', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const timeStr = dt.toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' });

    return `
      <tr>
        <td><strong>#${b.id}</strong></td>
        <td>
          <div style="font-weight:600">${escHtml(b.name)}</div>
          <div style="font-size:12px;color:var(--white-60)">${b.user_id ? '🤖 TG' : '🌐 Web'}</div>
        </td>
        <td><a href="tel:${b.phone}" style="color:var(--orange)">${escHtml(b.phone)}</a></td>
        <td>${serviceIcon[b.service] || '✂️'} ${escHtml(b.service)}</td>
        <td style="color:var(--orange);font-weight:700">${formatPrice(b.service_price)}</td>
        <td>
          <div>${dateStr}</div>
          <div style="font-size:12px;color:var(--white-60)">${timeStr}</div>
        </td>
        <td><span class="status-badge ${b.status}">${statusMap[b.status] || b.status}</span></td>
        <td>
          <div class="action-btns">
            <button class="btn-action btn-view" onclick="openBookingModal(${b.id})">👁</button>
            ${b.status === 'pending' ? `
              <button class="btn-action btn-confirm" onclick="updateStatus(${b.id}, 'confirmed')">✅</button>
              <button class="btn-action btn-cancel" onclick="updateStatus(${b.id}, 'cancelled')">❌</button>
            ` : ''}
            <button class="btn-action btn-delete" onclick="deleteBookingConfirm(${b.id})">🗑</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function renderRecentBookings() {
  const container = document.getElementById('recentBookings');
  if (!container) return;
  const recent = allBookings.slice(0, 8);

  if (!recent.length) {
    container.innerHTML = '<p style="color:var(--white-60);text-align:center;padding:20px">Hali bron yo\'q</p>';
    return;
  }

  const serviceIcon = { 'Soch kesish': '✂️', 'Saqol olish': '🪒', 'Kompleks': '💈' };
  container.innerHTML = recent.map(b => {
    const dt = new Date(b.booking_time);
    const timeStr = dt.toLocaleString('uz-UZ', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' });
    return `
      <div class="recent-item" onclick="openBookingModal(${b.id})">
        <div class="recent-avatar">${serviceIcon[b.service] || '✂️'}</div>
        <div class="recent-info">
          <div class="recent-name">${escHtml(b.name)}</div>
          <div class="recent-meta">${escHtml(b.service)} · ${b.phone}</div>
        </div>
        <div class="recent-right">
          <div class="recent-price">${formatPrice(b.service_price)}</div>
          <div class="recent-time">${timeStr}</div>
        </div>
      </div>
    `;
  }).join('');
}

// ═══════════════════
//  FILTERS
// ═══════════════════
function filterBookings() {
  const search = document.getElementById('searchInput')?.value.toLowerCase() || '';
  const status = document.getElementById('statusFilter')?.value || '';
  const date = document.getElementById('dateFilter')?.value || '';
  const service = document.getElementById('serviceFilter')?.value || '';

  let filtered = allBookings.filter(b => {
    const matchSearch = !search || b.name.toLowerCase().includes(search) || b.phone.includes(search);
    const matchStatus = !status || b.status === status;
    const matchService = !service || b.service === service;
    const matchDate = !date || b.booking_time.startsWith(date);
    return matchSearch && matchStatus && matchService && matchDate;
  });

  renderBookingsTable(filtered);
}

function clearFilters() {
  document.getElementById('searchInput').value = '';
  document.getElementById('statusFilter').value = '';
  document.getElementById('dateFilter').value = '';
  document.getElementById('serviceFilter').value = '';
  renderBookingsTable(allBookings);
}

// ═══════════════════
//  CRUD ACTIONS
// ═══════════════════
async function updateStatus(id, newStatus) {
  try {
    const resp = await fetch(`${API}/api/update/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
      body: JSON.stringify({ status: newStatus }),
    });
    if (resp.ok) {
      const updated = await resp.json();
      const idx = allBookings.findIndex(b => b.id === id);
      if (idx >= 0) allBookings[idx] = updated;
      filterBookings();
      renderRecentBookings();
      await loadStats();
      drawCharts();
      closeModal();
      const statusLabels = { confirmed: '✅ Tasdiqlandi', cancelled: '❌ Bekor qilindi' };
      showToast(statusLabels[newStatus] || 'Yangilandi', 'success');
    } else {
      showToast('❌ Xatolik yuz berdi', 'error');
    }
  } catch (e) {
    showToast('❌ Server xatosi', 'error');
  }
}

async function deleteBookingConfirm(id) {
  const b = allBookings.find(b => b.id === id);
  if (!b) return;

  if (!confirm(`#${id} — ${b.name} — bron o'chirilsinmi?`)) return;
  await deleteBooking(id);
}

async function deleteBooking(id) {
  try {
    const resp = await fetch(`${API}/api/delete/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (resp.ok) {
      allBookings = allBookings.filter(b => b.id !== id);
      filterBookings();
      renderRecentBookings();
      await loadStats();
      drawCharts();
      closeModal();
      showToast('🗑 Bron o\'chirildi', 'success');
    } else {
      showToast('❌ O\'chirishda xatolik', 'error');
    }
  } catch (e) {
    showToast('❌ Server xatosi', 'error');
  }
}

// ═══════════════════
//  MODAL
// ═══════════════════
function openBookingModal(id) {
  const b = allBookings.find(b => b.id === id);
  if (!b) return;

  const statusLabels = { pending: '⏳ Kutmoqda', confirmed: '✅ Tasdiqlangan', cancelled: '❌ Bekor qilingan' };
  const serviceIcon = { 'Soch kesish': '✂️', 'Saqol olish': '🪒', 'Kompleks': '💈' };
  const dt = new Date(b.booking_time);

  document.getElementById('modalTitle').textContent = `Bron #${b.id}`;
  document.getElementById('modalBody').innerHTML = `
    <div class="modal-detail-row"><span>👤 Ism</span><span>${escHtml(b.name)}</span></div>
    <div class="modal-detail-row"><span>📞 Telefon</span><span><a href="tel:${b.phone}" style="color:var(--orange)">${b.phone}</a></span></div>
    <div class="modal-detail-row"><span>${serviceIcon[b.service]} Xizmat</span><span>${b.service}</span></div>
    <div class="modal-detail-row"><span>💰 Narx</span><span style="color:var(--orange);font-weight:700">${formatPrice(b.service_price)}</span></div>
    <div class="modal-detail-row"><span>⏱ Davomiylik</span><span>${b.service_duration} daq</span></div>
    <div class="modal-detail-row"><span>📅 Vaqt</span><span>${dt.toLocaleString('uz-UZ', {dateStyle:'full', timeStyle:'short'})}</span></div>
    <div class="modal-detail-row"><span>📊 Status</span><span class="status-badge ${b.status}">${statusLabels[b.status]}</span></div>
    ${b.notes ? `<div class="modal-detail-row"><span>📝 Izoh</span><span>${escHtml(b.notes)}</span></div>` : ''}
    <div class="modal-detail-row"><span>🕐 Yaratilgan</span><span>${new Date(b.created_at).toLocaleString('uz-UZ')}</span></div>
    ${b.user_id ? `<div class="modal-detail-row"><span>🤖 Telegram ID</span><span>${b.user_id}</span></div>` : ''}
  `;

  const footer = document.getElementById('modalFooter');
  footer.innerHTML = '';

  if (b.status === 'pending') {
    const confirmBtn = document.createElement('button');
    confirmBtn.className = 'btn-action btn-confirm';
    confirmBtn.style.padding = '10px 20px';
    confirmBtn.innerHTML = '✅ Tasdiqlash';
    confirmBtn.onclick = () => updateStatus(id, 'confirmed');
    footer.appendChild(confirmBtn);

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'btn-action btn-cancel';
    cancelBtn.style.padding = '10px 20px';
    cancelBtn.innerHTML = '❌ Bekor qilish';
    cancelBtn.onclick = () => updateStatus(id, 'cancelled');
    footer.appendChild(cancelBtn);
  }

  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'btn-action btn-delete';
  deleteBtn.style.padding = '10px 20px';
  deleteBtn.innerHTML = '🗑 O\'chirish';
  deleteBtn.onclick = () => deleteBookingConfirm(id);
  footer.appendChild(deleteBtn);

  document.getElementById('modalOverlay').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('modalOverlay').classList.add('hidden');
}

// ═══════════════════
//  CHARTS (Plotly)
// ═══════════════════
function drawCharts() {
  if (typeof Plotly === 'undefined') return;
  drawStatusChart();
  drawServiceChart();
}

function drawStatusChart() {
  const pending = allBookings.filter(b => b.status === 'pending').length;
  const confirmed = allBookings.filter(b => b.status === 'confirmed').length;
  const cancelled = allBookings.filter(b => b.status === 'cancelled').length;

  const data = [{
    type: 'pie',
    labels: ['⏳ Kutmoqda', '✅ Tasdiqlangan', '❌ Bekor'],
    values: [pending, confirmed, cancelled],
    hole: 0.5,
    marker: {
      colors: ['#f59e0b', '#22c55e', '#ef4444'],
      line: { color: '#111', width: 2 },
    },
    textinfo: 'label+percent',
    textfont: { family: 'Outfit', size: 12, color: '#fff' },
    hovertemplate: '<b>%{label}</b><br>%{value} ta<extra></extra>',
  }];

  const layout = {
    paper_bgcolor: 'transparent', plot_bgcolor: 'transparent',
    margin: { t: 0, b: 0, l: 0, r: 0 },
    showlegend: false,
    font: { family: 'Outfit', color: '#fff' },
  };

  Plotly.react('statusChart', data, layout, { responsive: true, displayModeBar: false });
}

function drawServiceChart() {
  const services = {};
  allBookings.forEach(b => { services[b.service] = (services[b.service] || 0) + 1; });
  const labels = Object.keys(services);
  const values = Object.values(services);

  if (!labels.length) {
    document.getElementById('serviceChart').innerHTML = '<p style="color:var(--white-40);text-align:center;padding:80px 0">Ma\'lumot yo\'q</p>';
    return;
  }

  const data = [{
    type: 'bar',
    x: labels,
    y: values,
    marker: {
      color: ['rgba(255,107,53,0.8)', 'rgba(255,107,53,0.6)', 'rgba(255,107,53,0.4)'],
      line: { color: '#ff6b35', width: 1 },
    },
    hovertemplate: '<b>%{x}</b><br>%{y} ta bron<extra></extra>',
    text: values.map(String),
    textposition: 'auto',
    textfont: { color: '#fff', family: 'Outfit', size: 14 },
  }];

  const layout = {
    paper_bgcolor: 'transparent', plot_bgcolor: 'transparent',
    margin: { t: 10, b: 40, l: 30, r: 10 },
    xaxis: { gridcolor: 'rgba(255,255,255,0.05)', tickfont: { color: 'rgba(255,255,255,0.6)', family: 'Outfit' } },
    yaxis: { gridcolor: 'rgba(255,255,255,0.05)', tickfont: { color: 'rgba(255,255,255,0.6)', family: 'Outfit' } },
    font: { family: 'Outfit', color: '#fff' },
  };

  Plotly.react('serviceChart', data, layout, { responsive: true, displayModeBar: false });
}

// ═══════════════════
//  CALENDAR
// ═══════════════════
function renderCalendar() {
  const container = document.getElementById('calendarContent');
  if (!container) return;

  const today = new Date().toISOString().split('T')[0];
  const todayBookings = allBookings
    .filter(b => b.booking_time.startsWith(today) && b.status !== 'cancelled')
    .sort((a, b) => new Date(a.booking_time) - new Date(b.booking_time));

  if (!todayBookings.length) {
    container.innerHTML = '<div class="timeline-empty">📭 Bugun bron yo\'q</div>';
    return;
  }

  const serviceIcon = { 'Soch kesish': '✂️', 'Saqol olish': '🪒', 'Kompleks': '💈' };
  container.innerHTML = todayBookings.map(b => {
    const dt = new Date(b.booking_time);
    const timeStr = dt.toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' });
    return `
      <div class="timeline-item" onclick="openBookingModal(${b.id})">
        <div class="timeline-time">${timeStr}</div>
        <div class="timeline-content">
          <div class="timeline-name">${escHtml(b.name)} — ${b.phone}</div>
          <div class="timeline-service">${serviceIcon[b.service] || ''} ${b.service} · ${b.service_duration} daq · ${formatPrice(b.service_price)}</div>
        </div>
        <span class="status-badge ${b.status}" style="font-size:11px;padding:3px 10px">
          ${{ pending:'⏳', confirmed:'✅', cancelled:'❌' }[b.status]}
        </span>
      </div>
    `;
  }).join('');
}

// ═══════════════════
//  REAL-TIME POLLING
// ═══════════════════
function startPolling() {
  if (pollingInterval) clearInterval(pollingInterval);
  setPollingStatus(true);
  pollingInterval = setInterval(async () => {
    if (!authToken) return;
    await loadBookings(lastSyncTime);
    await loadStats();
    const bookingsPage = document.getElementById('bookingsPage');
    if (bookingsPage?.classList.contains('active')) drawCharts();
  }, POLL_INTERVAL);
}

function stopPolling() {
  if (pollingInterval) { clearInterval(pollingInterval); pollingInterval = null; }
  setPollingStatus(false);
}

function setPollingStatus(active) {
  const dot = document.getElementById('pulseDot');
  const text = document.getElementById('realtimeText');
  if (dot) dot.classList.toggle('inactive', !active);
  if (text) text.textContent = active ? 'Real-time' : 'Ulanmagan';
}

function updateLastSyncUI() {
  const el = document.getElementById('lastUpdateTime');
  if (el && lastSyncTime) {
    el.textContent = lastSyncTime.toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
}

function manualRefresh() {
  loadStats();
  loadBookings();
  drawCharts();
  showToast('🔄 Yangilandi', 'info');
}

// ═══════════════════
//  NEW BOOKING ALERT
// ═══════════════════
function showNewBookingAlert(booking) {
  const div = document.createElement('div');
  div.className = 'new-booking-alert';
  div.innerHTML = `
    <div class="alert-title">🔔 Yangi Bron!</div>
    <div class="alert-body">
      <b>${escHtml(booking.name)}</b> — ${booking.service}<br />
      📅 ${new Date(booking.booking_time).toLocaleString('uz-UZ', { dateStyle: 'short', timeStyle: 'short' })}
    </div>
  `;
  div.onclick = () => { openBookingModal(booking.id); div.remove(); };
  document.body.appendChild(div);
  setTimeout(() => div.remove(), 8000);

  // Notification sound (if permission granted)
  try { new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10...').play().catch(()=>{}); } catch {}
}

// ═══════════════════
//  EXPORT CSV
// ═══════════════════
function exportCSV() {
  const cols = ['ID', 'Ism', 'Telefon', 'Xizmat', 'Narx', 'Vaqt', 'Status', 'Yaratilgan'];
  const rows = allBookings.map(b => [
    b.id, b.name, b.phone, b.service, b.service_price,
    new Date(b.booking_time).toLocaleString(), b.status, new Date(b.created_at).toLocaleString(),
  ]);
  const csv = [cols, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `blackkalpak_bronlar_${new Date().toISOString().split('T')[0]}.csv`;
  a.click(); URL.revokeObjectURL(url);
  showToast('📥 CSV yuklab olindi', 'success');
}

// ═══════════════════
//  HELPERS
// ═══════════════════
function formatPrice(amount) {
  return new Intl.NumberFormat('uz-UZ').format(amount || 0) + ' so\'m';
}

function escHtml(str) {
  if (!str) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function showToast(msg, type = 'info') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.className = `toast ${type} show`;
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), 3500);
}

// Handle visibility change to pause/resume polling
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopPolling();
  else if (authToken) startPolling();
});
