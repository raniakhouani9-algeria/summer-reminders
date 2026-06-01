/* =============================================
   SUMMER REMINDERS — script.js
   ============================================= */

// ── Constants ──────────────────────────────────────────────
const STORAGE_KEY   = 'summer_reminders';
const POPUP_DURATION = 7000; // ms before auto-dismiss

// 🎵 SOUND
const notificationSound = new Audio('notification.mp3');
notificationSound.preload = 'auto';

// ── State ──────────────────────────────────────────────────
let reminders = [];
let popupTimer  = null;
let activePopupId = null;

// ── DOM refs ───────────────────────────────────────────────
const titleInput   = document.getElementById('title');
const datetimeInput = document.getElementById('datetime');
const addBtn       = document.getElementById('addBtn');
const reminderList = document.getElementById('reminderList');
const emptyMsg     = document.getElementById('emptyMsg');

const popup        = document.getElementById('popup');
const popupTitle   = document.getElementById('popupTitle');
const popupTime    = document.getElementById('popupTime');
const popupClose   = document.getElementById('popupClose');
const popupProgress = document.getElementById('popupProgress');

// ── Init ───────────────────────────────────────────────────
function init() {
  loadFromStorage();
  renderAll();
  setDefaultDatetime();
  startPolling();
}

// ── Storage ────────────────────────────────────────────────
function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    reminders = raw ? JSON.parse(raw) : [];
  } catch {
    reminders = [];
  }
}

function saveToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(reminders));
}

// ── Helpers ────────────────────────────────────────────────
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function setDefaultDatetime() {
  const now = new Date(Date.now() + 60 * 60 * 1000);
  datetimeInput.min = new Date().toISOString().slice(0, 16);
  datetimeInput.value = now.toISOString().slice(0, 16);
}

function formatDatetime(isoStr) {
  const d = new Date(isoStr);
  return d.toLocaleString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

// ── Add Reminder ───────────────────────────────────────────
addBtn.addEventListener('click', addReminder);

titleInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') addReminder();
});

function addReminder() {
  const title = titleInput.value.trim();
  const datetime = datetimeInput.value;

  if (!title) return shake(titleInput);
  if (!datetime) return shake(datetimeInput);

  const reminder = {
    id: uid(),
    title,
    datetime,
    done: false,
    notified: false
  };

  reminders.unshift(reminder);
  saveToStorage();
  renderAll();

  titleInput.value = '';
  setDefaultDatetime();
  titleInput.focus();
}

function shake(el) {
  el.style.animation = 'none';
  el.offsetHeight;
  el.style.animation = 'shake .35s ease';
}

// ── Render ─────────────────────────────────────────────────
function renderAll() {
  reminderList.querySelectorAll('.reminder-item').forEach(e => e.remove());

  const sorted = [...reminders].sort(
    (a, b) => new Date(a.datetime) - new Date(b.datetime)
  );

  if (sorted.length === 0) {
    emptyMsg.style.display = '';
    return;
  }
  emptyMsg.style.display = 'none';

  sorted.forEach(r => {
    const item = document.createElement('div');
    item.className = 'reminder-item' + (r.done ? ' done' : '');
    item.dataset.id = r.id;

    item.innerHTML = `
      <div class="r-info">
        <div class="r-title">${r.title}</div>
        <div class="r-time">⏰ ${formatDatetime(r.datetime)}</div>
      </div>
      <div class="r-actions">
        <button class="btn-done">${r.done ? '↩ Undo' : '✔ Done'}</button>
        <button class="btn-delete">🗑 Delete</button>
      </div>
    `;

    item.querySelector('.btn-done').onclick = () => toggleDone(r.id);
    item.querySelector('.btn-delete').onclick = () => deleteReminder(r.id, item);

    reminderList.appendChild(item);
  });
}

// ── Toggle Done ────────────────────────────────────────────
function toggleDone(id) {
  const r = reminders.find(x => x.id === id);
  if (!r) return;
  r.done = !r.done;
  saveToStorage();
  renderAll();
}

// ── Delete ─────────────────────────────────────────────────
function deleteReminder(id, itemEl) {
  itemEl.remove();
  reminders = reminders.filter(r => r.id !== id);
  saveToStorage();
}

// ── Polling ────────────────────────────────────────────────
function startPolling() {
  checkDue();
  setInterval(checkDue, 15000);
}

function checkDue() {
  const now = Date.now();

  reminders.forEach(r => {
    if (r.done || r.notified) return;

    const due = new Date(r.datetime).getTime();

    if (now >= due && now - due < 30000) {
      r.notified = true;
      saveToStorage();
      showPopup(r);
    }
  });
}

// ── Popup + SOUND 🔊 ───────────────────────────────────────
function showPopup(reminder) {

  popupTitle.textContent = reminder.title;
  popupTime.textContent = formatDatetime(reminder.datetime);

  popup.classList.remove('hidden');

  // 🎵 PLAY SOUND
  notificationSound.currentTime = 0;
  notificationSound.play().catch(() => {
    console.log("Sound blocked until user interaction");
  });

  if (popupTimer) clearTimeout(popupTimer);
  popupTimer = setTimeout(dismissPopup, POPUP_DURATION);
}

function dismissPopup() {
  popup.classList.add('hidden');
  activePopupId = null;
}

popupClose.addEventListener('click', dismissPopup);

// ── Start ──────────────────────────────────────────────────
init();