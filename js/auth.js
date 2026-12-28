import { supabaseClient } from './config.js';

const STORAGE_KEY = 'sinav_portal_user';

export async function login(username, password) {
  const { data, error } = await supabaseClient
    .from('users')
    .select('id, username, role, full_name, district, school_code')
    .eq('username', username.trim())
    .eq('password', password.trim())
    .maybeSingle();

  if (error) {
    throw new Error('Veritabanı hatası: ' + error.message);
  }

  if (!data) {
    throw new Error('Kullanıcı adı veya şifre hatalı.');
  }

  // Oturumu tarayıcıda sakla
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  return data;
}

export function logout() {
  localStorage.removeItem(STORAGE_KEY);
}

export function getCurrentUser() {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : null;
}