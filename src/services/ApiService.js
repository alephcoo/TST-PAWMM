import AsyncStorage from '@react-native-async-storage/async-storage';

const DEFAULT_BATASKU_URL = 'https://apaaja.stei.fun/api';
const DEFAULT_GHOSTING_URL = 'https://stw.stei.site/api';
const DEFAULT_PACE_URL = 'https://placeholder.stei.site/api';

export function normalizeApiBase(rawUrl, fallback) {
  const base = (rawUrl && rawUrl.trim() ? rawUrl.trim() : fallback).replace(/\/+$/, '');
  return base.endsWith('/api') ? base : `${base}/api`;
}

export function sanitizeLearnerRef(rawId) {
  const cleaned = String(rawId || 'batasku-user')
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 80);
  return cleaned || 'batasku-user';
}

export const BATASKU_BASE_URL = normalizeApiBase(
  process.env.EXPO_PUBLIC_API_URL,
  DEFAULT_BATASKU_URL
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
      const detailMsg = Array.isArray(data?.detail)
        ? data.detail.map((d) => d.msg).join(', ')
        : typeof data?.detail === 'object' && data?.detail?.message
          ? data.detail.message
          : data?.detail;
      const field = data?.data ? Object.values(data.data)[0] : null;
      throw new Error(
        field?.message || data?.message || detailMsg || `Permintaan gagal (HTTP ${res.status})`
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
    ? `?filter=${encodeURIComponent(`(name~'${search.replace(/'/g, '')}' || category~'${search.replace(/'/g, '')}')`)}&perPage=50`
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
export async function getSavedGhostingUrl() {
  const saved = await AsyncStorage.getItem('ghosting_api_url');
  return normalizeApiBase(
    saved || process.env.EXPO_PUBLIC_GHOSTING_API_URL,
    DEFAULT_GHOSTING_URL
  );
}

export async function saveGhostingUrl(url) {
  const normalized = normalizeApiBase(url, DEFAULT_GHOSTING_URL);
  await AsyncStorage.setItem('ghosting_api_url', normalized);
  return normalized;
}

export async function getGhostingCulinaryDestinations(overrideBaseUrl = null) {
  const baseUrl = overrideBaseUrl
    ? normalizeApiBase(overrideBaseUrl, DEFAULT_GHOSTING_URL)
    : await getSavedGhostingUrl();
  const data = await fetchJsonWithTimeout(
    `${baseUrl}/ghosting/destinations?dataset=real&perPage=100`
  );
  const items = Array.isArray(data?.items) ? data.items : [];
  return items.filter(
    (d) => Array.isArray(d.categories) && d.categories.includes('kuliner')
  );
}

export async function getGhostingDestinationDetail(destinationId) {
  const baseUrl = await getSavedGhostingUrl();
  return fetchJsonWithTimeout(
    `${baseUrl}/ghosting/destinations/${encodeURIComponent(destinationId)}`
  );
}

// ---- 6. INTEGRASI MITRA 2: PACE (Materi & Kuis Interaktif food-vocabulary) ----
export async function getSavedPaceConfig() {
  const [savedUrl, savedKey] = await Promise.all([
    AsyncStorage.getItem('pace_api_url'),
    AsyncStorage.getItem('pace_api_key'),
  ]);
  return {
    paceUrl: normalizeApiBase(savedUrl || process.env.EXPO_PUBLIC_PACE_API_URL, DEFAULT_PACE_URL),
    paceApiKey: (savedKey || process.env.EXPO_PUBLIC_PACE_API_KEY || '').trim(),
  };
}

export async function savePaceConfig(url, apiKey = '') {
  const normalized = normalizeApiBase(url, DEFAULT_PACE_URL);
  const cleanKey = String(apiKey || '').trim();
  await Promise.all([
    AsyncStorage.setItem('pace_api_url', normalized),
    AsyncStorage.setItem('pace_api_key', cleanKey),
  ]);
  return { paceUrl: normalized, paceApiKey: cleanKey };
}

export async function getPaceFoodLearning(overrideBaseUrl = null) {
  const { paceUrl } = await getSavedPaceConfig();
  const paceBase = overrideBaseUrl
    ? normalizeApiBase(overrideBaseUrl, DEFAULT_PACE_URL)
    : paceUrl;

  if (paceBase.includes('placeholder.stei.site')) {
    throw new Error(
      'Alamat domain PACE belum diisi. Tekan "Atur Mitra" untuk mengisi URL API PACE & X-API-Key.'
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

export async function getPacePartnerProgress(userId) {
  const { paceUrl, paceApiKey } = await getSavedPaceConfig();
  if (paceUrl.includes('placeholder.stei.site') || !paceApiKey) {
    return null;
  }
  const learnerRef = sanitizeLearnerRef(userId);
  const [progRes, recRes] = await Promise.all([
    fetchJsonWithTimeout(`${paceUrl}/partner/learners/${learnerRef}/progress`, {
      headers: { 'X-API-Key': paceApiKey },
    }),
    fetchJsonWithTimeout(`${paceUrl}/partner/learners/${learnerRef}/recommendations`, {
      headers: { 'X-API-Key': paceApiKey },
    }),
  ]);
  const foodProg = (progRes?.items || []).find((i) => i.concept_id === 'food-vocabulary') || null;
  const nextRec = (recRes?.items || [])[0] || null;
  return { foodProg, nextRec, allMastered: Boolean(recRes?.all_mastered) };
}

export async function startPaceFoodQuiz(userId) {
  const { paceUrl, paceApiKey } = await getSavedPaceConfig();
  if (paceUrl.includes('placeholder.stei.site')) {
    throw new Error('Isi Base URL API PACE terlebih dahulu di menu Atur Mitra.');
  }
  if (!paceApiKey) {
    throw new Error(
      'X-API-Key PACE belum diisi. Masukkan API key mitra dari tim PACE di menu Atur Mitra.'
    );
  }
  const learnerRef = sanitizeLearnerRef(userId);
  return fetchJsonWithTimeout(`${paceUrl}/partner/learners/${learnerRef}/assessments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': paceApiKey,
    },
    body: JSON.stringify({ concept_id: 'food-vocabulary' }),
  });
}

export async function submitPaceFoodQuiz(userId, assessmentId, answersMap) {
  const { paceUrl, paceApiKey } = await getSavedPaceConfig();
  const learnerRef = sanitizeLearnerRef(userId);
  const answers = Object.entries(answersMap).map(([question_id, selected_index]) => ({
    question_id,
    selected_index: Number(selected_index),
  }));
  return fetchJsonWithTimeout(
    `${paceUrl}/partner/learners/${learnerRef}/assessments/${encodeURIComponent(assessmentId)}/submit`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': paceApiKey,
      },
      body: JSON.stringify({ answers }),
    }
  );
}
