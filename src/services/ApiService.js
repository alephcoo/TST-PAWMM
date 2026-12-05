import AsyncStorage from '@react-native-async-storage/async-storage';

const DEFAULT_BATASKU_URL = 'https://apaaja.stei.fun/api';
const DEFAULT_GHOSTING_URL = 'https://stw.stei.site/api';
const DEFAULT_PACE_URL = 'https://placeholder.stei.site/api';

function normalizeApiBase(rawUrl, fallback) {
  const base = (rawUrl && rawUrl.trim() ? rawUrl.trim() : fallback).replace(/\/+$/, '');
  return base.endsWith('/api') ? base : `${base}/api`;
}

export const BATASKU_BASE_URL = normalizeApiBase(
  process.env.EXPO_PUBLIC_API_URL,
  DEFAULT_BATASKU_URL
);
export const GHOSTING_BASE_URL = normalizeApiBase(
  process.env.EXPO_PUBLIC_GHOSTING_API_URL,
  DEFAULT_GHOSTING_URL
);

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (res.status === 204) return null;
    const text = await res.text();
    let data = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      throw new Error(`Respons bukan JSON dari server (HTTP ${res.status}).`);
    }
    if (!res.ok) {
      const field = data?.data ? Object.values(data.data)[0] : null;
      throw new Error(
        field?.message || data?.message || data?.detail || `Permintaan gagal (HTTP ${res.status})`
      );
    }
    return data;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Server terlalu lama merespons. Periksa koneksi internet.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function request(path, options = {}) {
  const { method = 'GET', body, auth = false } = options;
  const token = auth ? await AsyncStorage.getItem('pb_token') : null;

  return fetchJsonWithTimeout(`${BATASKU_BASE_URL}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}

// ---- 1. AUTH BATASKU (users) ----
export async function registerUser(name, email, password) {
  return request('/auth/records', {
    method: 'POST',
    body: { name, email, password, passwordConfirm: password },
  });
}

export async function loginUser(email, password) {
  const data = await request('/auth/auth-with-password', {
    method: 'POST',
    body: { identity: email, password },
  });
  await AsyncStorage.setItem('pb_token', data.token);
  await AsyncStorage.setItem('pb_user', JSON.stringify(data.record));
  return data;
}

export async function logoutUser() {
  await AsyncStorage.removeItem('pb_token');
  await AsyncStorage.removeItem('pb_user');
}

export async function getCurrentUser() {
  const raw = await AsyncStorage.getItem('pb_user');
  return raw ? JSON.parse(raw) : null;
}

// ---- 2. PROFILES & DAILY LIMITS BATASKU ----
export async function getMyProfile(userId) {
  const filter = encodeURIComponent(`user='${userId}'`);
  const data = await request(`/profiles?filter=${filter}`, { auth: true });
  return data.items?.[0] || null;
}

export async function saveProfile(userId, payload, existingId = null) {
  if (existingId) {
    return request(`/profiles/${existingId}`, {
      method: 'PATCH',
      auth: true,
      body: payload,
    });
  }
  return request('/profiles', {
    method: 'POST',
    auth: true,
    body: { user: userId, ...payload },
  });
}

export async function getDailyLimit(userId) {
  const filter = encodeURIComponent(`user='${userId}'`);
  const data = await request(`/limits?filter=${filter}`, { auth: true });
  return data.items?.[0] || null;
}

export async function getDailySummary() {
  return request('/batasku/summary', { auth: true });
}

// ---- 3. FOODS (Katalog Makanan BatasKu) ----
export async function getFoods(search = '') {
  const query = search
    ? `?filter=${encodeURIComponent(`name~'${search.replace(/'/g, '')}'`)}&perPage=50`
    : '?perPage=50&sort=name';
  const data = await request(`/foods${query}`);
  return data.items || [];
}

// ---- 4. INTAKES (Catat & Ringkasan Asupan BatasKu) ----
export async function getTodayIntakes(userId) {
  const today = new Date().toISOString().slice(0, 10);
  const filter = encodeURIComponent(`user='${userId}' && consumed_date~'${today}'`);
  const data = await request(`/intakes?filter=${filter}`, { auth: true });
  return data.items || [];
}

export async function logIntake(userId, foodItem, portion = 1) {
  const today = new Date().toISOString().slice(0, 10);
  return request('/intakes', {
    method: 'POST',
    auth: true,
    body: {
      user: userId,
      food_name: foodItem.name || foodItem.food_name,
      portion: Number(portion),
      sugar: Number(foodItem.sugar || 0),
      salt: Number(foodItem.salt || 0),
      fat: Number(foodItem.fat || 0),
      caffeine: Number(foodItem.caffeine || 0),
      alcohol: Number(foodItem.alcohol || 0),
      consumed_date: today,
    },
  });
}

export async function deleteIntake(intakeId) {
  return request(`/intakes/${intakeId}`, {
    method: 'DELETE',
    auth: true,
  });
}

// ---- 5. INTEGRASI MITRA 1: GHOSTING (Destinasi Wisata & Kuliner) ----
export async function getGhostingCulinaryDestinations() {
  const data = await fetchJsonWithTimeout(
    `${GHOSTING_BASE_URL}/ghosting/destinations?dataset=real&perPage=100`
  );
  const items = Array.isArray(data?.items) ? data.items : [];
  return items.filter(
    (d) => Array.isArray(d.categories) && d.categories.includes('kuliner')
  );
}

export async function getGhostingDestinationDetail(destinationId) {
  return fetchJsonWithTimeout(
    `${GHOSTING_BASE_URL}/ghosting/destinations/${encodeURIComponent(destinationId)}`
  );
}

// ---- 6. INTEGRASI MITRA 2: PACE (Edukasi & Kosakata Makanan) ----
export async function getSavedPaceUrl() {
  const saved = await AsyncStorage.getItem('pace_api_url');
  return normalizeApiBase(saved || process.env.EXPO_PUBLIC_PACE_API_URL, DEFAULT_PACE_URL);
}

export async function savePaceUrl(url) {
  const normalized = normalizeApiBase(url, DEFAULT_PACE_URL);
  await AsyncStorage.setItem('pace_api_url', normalized);
  return normalized;
}

export async function getPaceFoodLearning(overrideBaseUrl = null) {
  const paceBase = overrideBaseUrl
    ? normalizeApiBase(overrideBaseUrl, DEFAULT_PACE_URL)
    : await getSavedPaceUrl();

  if (paceBase.includes('placeholder.stei.site')) {
    throw new Error(
      'Alamat domain PACE belum diisi. Masukkan URL API PACE (mis. https://nama-pace.stei.site/api) di pengaturan Mitra.'
    );
  }

  const [conceptsRes, materialsRes] = await Promise.all([
    fetchJsonWithTimeout(`${paceBase}/concepts?topic=food`),
    fetchJsonWithTimeout(`${paceBase}/concepts/food-vocabulary/materials`),
  ]);

  const concepts = Array.isArray(conceptsRes?.items) ? conceptsRes.items : [];
  const materials = Array.isArray(materialsRes?.items)
    ? materialsRes.items
    : Array.isArray(materialsRes)
      ? materialsRes
      : [];

  return { paceBase, concepts, materials };
}
