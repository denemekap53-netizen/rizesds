import { login, logout, getCurrentUser } from './auth.js';

const loginSection = document.getElementById('login-section');
const dashboardSection = document.getElementById('dashboard-section');
const loginForm = document.getElementById('login-form');
const loginBtn = document.getElementById('login-btn');
const errorMsg = document.getElementById('error-msg');
const logoutBtn = document.getElementById('logout-btn');

const welcomeText = document.getElementById('welcome-text');
const roleBadge = document.getElementById('role-badge');
const userInfo = document.getElementById('user-info');

const ROLE_LABELS = {
  super_admin: 'Süper Admin',
  il: 'İl Hesabı',
  ilce: 'İlçe Hesabı',
  okul: 'Okul Hesabı'
};

function renderUI() {
  const user = getCurrentUser();
  if (user) {
    loginSection.classList.add('hidden');
    dashboardSection.classList.remove('hidden');

    welcomeText.textContent = user.full_name;
    roleBadge.textContent = ROLE_LABELS[user.role] || user.role;
    userInfo.innerHTML = `
      <strong>Kullanıcı Adı:</strong> ${user.username}<br>
      <strong>İlçe:</strong> ${user.district || '-'}<br>
      <strong>Kurum Kodu:</strong> ${user.school_code || '-'}
    `;
  } else {
    loginSection.classList.remove('hidden');
    dashboardSection.classList.add('hidden');
    errorMsg.textContent = '';
  }
}

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorMsg.textContent = '';
  loginBtn.disabled = true;
  loginBtn.textContent = 'Kontrol ediliyor...';

  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;

  try {
    await login(username, password);
    renderUI();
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

// Sayfa açıldığında oturum var mı kontrol et
renderUI();