import { login, logout, getCurrentUser } from './auth.js';
import { renderLgsModule } from './modules/lgs.js';
import { renderTytAytModule } from './modules/tyt_ayt.js';

const loginSection = document.getElementById('login-section');
const dashboardSection = document.getElementById('dashboard-section');
const loginForm = document.getElementById('login-form');
const loginBtn = document.getElementById('login-btn');
const errorMsg = document.getElementById('error-msg');
const logoutBtn = document.getElementById('logout-btn');

const welcomeText = document.getElementById('welcome-text');
const roleBadge = document.getElementById('role-badge');
const userInfo = document.getElementById('user-info');
const moduleContainer = document.getElementById('module-container');
const tabButtons = document.querySelectorAll('.tab-btn');

const ROLE_LABELS = {
  super_admin: 'Süper Admin',
  il: 'İl Hesabı',
  ilce: 'İlçe Hesabı',
  okul: 'Okul Hesabı'
};

let activeTab = 'lgs';

async function renderActiveModule(user) {
  moduleContainer.innerHTML = '<p class="muted">Modül yükleniyor...</p>';
  if (activeTab === 'tyt-ayt') {
    await renderTytAytModule(moduleContainer, user);
  } else {
    await renderLgsModule(moduleContainer, user);
  }
}

async function renderUI() {
  const user = getCurrentUser();
  if (user) {
    loginSection.classList.add('hidden');
    dashboardSection.classList.remove('hidden');

    welcomeText.textContent = user.full_name;
    roleBadge.textContent = ROLE_LABELS[user.role] || user.role;
    userInfo.innerHTML = `
      <strong>Kullanıcı Adı:</strong> ${user.username} |
      <strong>İlçe:</strong> ${user.district || '-'} |
      <strong>Kurum Kodu:</strong> ${user.school_code || '-'}
    `;

    await renderActiveModule(user);
  } else {
    loginSection.classList.remove('hidden');
    dashboardSection.classList.add('hidden');
    errorMsg.textContent = '';
  }
}

tabButtons.forEach((btn) => {
  btn.addEventListener('click', async () => {
    tabButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    activeTab = btn.dataset.tab;
    const user = getCurrentUser();
    if (user) await renderActiveModule(user);
  });
});

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorMsg.textContent = '';
  loginBtn.disabled = true;
  loginBtn.textContent = 'Kontrol ediliyor...';

  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;

  try {
    await login(username, password);
    await renderUI();
  } catch (err) {
    errorMsg.textContent = err.message;
  } finally {
    loginBtn.disabled = false;
    loginBtn.textContent = 'Giriş Yap';
  }
});

logoutBtn.addEventListener('click', () => {
  logout();
  renderUI();
});

renderUI();