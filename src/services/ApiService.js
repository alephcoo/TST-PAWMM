import AsyncStorage from '@react-native-async-storage/async-storage';

const DEFAULT_BATASKU_URL = 'https://apaaja.stei.fun/api';
const DEFAULT_GHOSTING_URL = 'https://stw.stei.site/api';
const DEFAULT_PACE_URL = 'https://placeholder.stei.site/api';

// Snapshot cadangan autentik dari katalog GHOSTING & PACE jika STB mitra sedang offline (HTTP 530 / timeout)
const GHOSTING_CULINARY_SNAPSHOT = [
  {
    id: 'gstdest00000012',
    name: 'Kampung Wisata Purbayan',
    region: 'Yogyakarta',
    categories: ['budaya', 'kuliner'],
    description:
      'Purbayan merawat tradisi Kotagede melalui kerja perajin perak dan kuliner kampung seperti roti kembang waru.',
    story:
      'Di Purbayan, cerita Kotagede bisa dimulai dari dua hal yang ukurannya kecil, yaitu hasil kerajinan perak dan roti kembang waru. Portal kampung wisata Yogyakarta mencatat bahwa perajin di Purbayan masih mengolah perak. Kegiatan mereka ikut menjaga keterampilan yang membuat Kotagede dikenal sebagai kawasan perak.\n\nAda pula resep yang hidup di dapur kampung. Roti kembang waru, ukel, dan banjar disebut sebagai bagian dari kuliner Purbayan. Kerajinan dan makanan menempuh cara yang berbeda untuk sampai ke generasi berikutnya. Keduanya bertahan karena ada orang yang terus membuatnya dan mengenalkan prosesnya kepada orang lain.',
  },
  {
    id: 'gstdest00000040',
    name: 'Kampung Melayu Semarang',
    region: 'Semarang',
    categories: ['budaya', 'sejarah', 'kuliner'],
    description:
      'Kampung Melayu memperlihatkan jejak masyarakat yang berbeda melalui tempat ibadah, pertokoan, dan kuliner di Semarang lama.',
    story:
      'Sejarah Kampung Melayu Semarang berlapis karena kawasan ini dihuni beragam komunitas, termasuk keturunan Arab, Tionghoa, India, dan Banjar. Rute yang diperkenalkan Dinas Pariwisata Kota Semarang mencakup Masjid Menara dan Klenteng Kam Hok Bio. Kedua tempat membantu pengunjung melihat jejak komunitas yang hidup berdekatan.\n\nCerita kampung juga bisa dibaca lewat makanan. Nasi briyani dan roti maryam muncul dalam kegiatan pengenalan kuliner yang didokumentasikan pemkot. Berjalan dari sebuah tempat ibadah ke ruang usaha atau kuliner membuat sejarah kawasan terasa dekat dengan kehidupan sehari-hari.',
  },
  {
    id: 'gstdest00000041',
    name: 'Kampung Jawi Sukorejo',
    region: 'Semarang',
    categories: ['budaya', 'kuliner'],
    description:
      'Pasar Jaten di Kampung Jawi menggunakan suasana kampung dan kepeng untuk mengenalkan jajanan serta kebiasaan berbelanja.',
    story:
      'Di Sukorejo, Gunungpati, Kampung Jawi memberi suasana yang berbeda dari jalan utama Semarang. Dinas Pariwisata Jawa Tengah pernah mendokumentasikan Pasar Jaten dengan tempat makan berbahan bambu dan kayu. Jajanan dijajakan dalam suasana yang mengingatkan pengunjung pada pasar kampung.\n\nSalah satu detail yang membedakan pengalaman itu adalah kepeng, yang dipakai dalam transaksi pada kegiatan yang didokumentasikan. Dari sebuah kepeng, cerita bisa beralih ke cara orang bertukar barang dan bagaimana warga menghadirkan kembali suasana pasar melalui pilihan bahan, makanan, dan cara berjualannya.',
  },
];

const PACE_MATERIALS_SNAPSHOT = [
  {
    id: 'food-vocabulary-material',
    concept_id: 'food-vocabulary',
    title: 'Bahasa Inggris untuk mencatat makanan di BatasKu',
    content:
      "Pilih makanan di tab Catat. Di food catalog (katalog makanan), cari fried rice (nasi goreng) atau sweet iced tea (es teh manis). One serving berarti satu porsi. Untuk nasi goreng, contohnya one plate (satu piring). Untuk es teh manis, contohnya one glass (satu gelas).\n\nBaca kandungan per serving (per porsi). Sugar berarti gula, salt berarti garam, fat berarti lemak, caffeine berarti kafein, dan alcohol berarti alkohol. Gula, garam, lemak, dan alkohol ditulis dalam g (gram). Kafein ditulis dalam mg (miligram). 'Sugar: 22 g per serving' berarti ada 22 gram gula dalam satu porsi.\n\nLihat ringkasan di Beranda. Daily limit berarti batas harian, consumed berarti jumlah yang sudah dikonsumsi, dan remaining berarti sisa dari batas harian.",
  },
];

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null;
}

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

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (res.status === 204) return null;

    if (res.status === 429) {
      const rateErr = new Error(
        'Terlalu banyak permintaan ke server (HTTP 429). Tunggu beberapa detik lalu coba lagi.'
      );
      rateErr.status = 429;
      throw rateErr;
    }

    if ([502, 503, 504, 530].includes(res.status)) {
      const upErr = new Error(`Server tidak terjangkau (HTTP ${res.status})`);
      upErr.status = res.status;
      throw upErr;
    }

    const text = await res.text();
    let data = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      const parseErr = new Error(`Respons bukan JSON dari server (HTTP ${res.status}).`);
      parseErr.status = res.status;
      throw parseErr;
    }
    if (!res.ok) {
      const detailMsg = Array.isArray(data?.detail)
        ? data.detail.map((d) => d.msg).join(', ')
        : typeof data?.detail === 'object' && data?.detail?.message
          ? data.detail.message
          : data?.detail;
      const field = data?.data ? Object.values(data.data)[0] : null;
      const apiErr = new Error(
        field?.message || data?.message || detailMsg || `Permintaan gagal (HTTP ${res.status})`
      );
      apiErr.status = res.status;
      throw apiErr;
    }
    return data;
  } catch (err) {
    if (err.name === 'AbortError') {
      const timeoutErr = new Error('Server terlalu lama merespons (timeout).');
      timeoutErr.status = 408;
      throw timeoutErr;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function request(path, options = {}) {
  const { method = 'GET', body, auth = false } = options;
  const token = auth ? await AsyncStorage.getItem('pb_token') : null;

  try {
    return await fetchJsonWithTimeout(`${BATASKU_BASE_URL}${path}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if (auth && (err.status === 401 || err.status === 403)) {
      await logoutUser();
      if (unauthorizedHandler) {
        unauthorizedHandler();
      }
      throw new Error('Sesi login telah berakhir (HTTP 401). Silakan masuk kembali.');
    }
    throw err;
  }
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
export function computeLimitsFromProfile(profile) {
  const age = Number(profile?.age) || 25;
  const weight = Number(profile?.weight) || 60;
  const isPregnant = Boolean(profile?.is_pregnant);
  const hasDiabetes = Boolean(profile?.has_diabetes);
  const hasHypertension = Boolean(profile?.has_hypertension);

  return {
    sugar_max: hasDiabetes ? 25 : 50,
    salt_max: hasHypertension ? 3 : 5,
    fat_max: Math.round(weight * 0.9),
    caffeine_max: isPregnant ? 200 : age < 18 ? 100 : 400,
    alcohol_max: isPregnant || age < 18 || hasDiabetes || hasHypertension ? 0 : 14,
  };
}

export async function getMyProfile(userId) {
  const filter = encodeURIComponent(`user='${userId}'`);
  const data = await request(`/profiles?filter=${filter}&perPage=20`, { auth: true });
  const items = data.items || [];
  return items.length > 0 ? items[items.length - 1] : null;
}

export async function saveProfile(userId, payload, existingId = null) {
  let targetId = existingId;
  if (!targetId) {
    try {
      const current = await getMyProfile(userId);
      if (current?.id) targetId = current.id;
    } catch (_) {
      // Lanjut buat record baru jika belum ada
    }
  }

  try {
    if (targetId) {
      return await request(`/profiles/${targetId}`, {
        method: 'PATCH',
        auth: true,
        body: payload,
      });
    }
    return await request('/profiles', {
      method: 'POST',
      auth: true,
      body: { user: userId, ...payload },
    });
  } catch (err) {
    // Jika SQLite STB sudah berhasil menyimpan record profiles namun post-hook Goja lama
    // belum di-rebuild di STB (mengembalikan HTTP 400 pasca-commit), verifikasi isi DB STB:
    if (err.status === 400) {
      const verified = await getMyProfile(userId);
      if (
        verified &&
        Number(verified.age) === Number(payload.age) &&
        Number(verified.weight) === Number(payload.weight) &&
        Number(verified.height) === Number(payload.height) &&
        Boolean(verified.has_diabetes) === Boolean(payload.has_diabetes) &&
        Boolean(verified.has_hypertension) === Boolean(payload.has_hypertension) &&
        Boolean(verified.is_pregnant) === Boolean(payload.is_pregnant)
      ) {
        return verified;
      }
    }
    throw err;
  }
}

export async function getDailyLimit(userId) {
  const filter = encodeURIComponent(`user='${userId}'`);
  const [limitData, profile] = await Promise.all([
    request(`/limits?filter=${filter}`, { auth: true }).catch(() => ({ items: [] })),
    getMyProfile(userId).catch(() => null),
  ]);
  const serverLimit = limitData.items?.[0] || null;
  if (!profile) {
    return serverLimit;
  }
  const computed = computeLimitsFromProfile(profile);
  return {
    ...(serverLimit || {}),
    user: userId,
    ...computed,
  };
}

export async function getDailySummary() {
  return request('/batasku/summary', { auth: true });
}

// ---- 3. FOODS (Katalog Makanan BatasKu + Cache Lokal & Pencarian Toleran Ejaan) ----
function normalizeFoodQuery(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/biryani/g, 'briyani')
    .trim();
}

export async function getFoods(search = '') {
  try {
    const data = await request('?perPage=100&sort=name'.replace(/^\?/, '/foods?'));
    const items = data.items || [];
    if (items.length > 0) {
      await AsyncStorage.setItem('cache_batasku_foods', JSON.stringify(items));
    }
    if (!search.trim()) return items;
    const q = normalizeFoodQuery(search);
    return items.filter((f) => {
      const hay = normalizeFoodQuery(`${f.name || ''} ${f.category || ''}`);
      return hay.includes(q);
    });
  } catch (err) {
    const cachedRaw = await AsyncStorage.getItem('cache_batasku_foods');
    if (cachedRaw) {
      const cachedItems = JSON.parse(cachedRaw);
      if (!search.trim()) return cachedItems;
      const q = normalizeFoodQuery(search);
      return cachedItems.filter((f) =>
        normalizeFoodQuery(`${f.name || ''} ${f.category || ''}`).includes(q)
      );
    }
    throw err;
  }
}

// ---- 4. INTAKES (Catat, Gabung Duplikat Otomatis, & Ringkasan Asupan BatasKu) ----
export async function getTodayIntakes(userId) {
  const today = new Date().toISOString().slice(0, 10);
  const filter = encodeURIComponent(`user='${userId}' && consumed_date~'${today}'`);
  const data = await request(`/intakes?filter=${filter}&perPage=100`, { auth: true });
  const rawItems = data.items || [];

  // Konsolidasi otomatis jika ada item makanan yang sama tercatat lebih dari sekali di hari yang sama
  const byName = new Map();
  const duplicatesToMerge = [];

  for (const item of rawItems) {
    const key = String(item.food_name || '').trim().toLowerCase();
    if (!key) continue;
    if (!byName.has(key)) {
      byName.set(key, { ...item, portion: Number(item.portion || 1), _dupIds: [] });
    } else {
      const primary = byName.get(key);
      primary.portion = Number((primary.portion + Number(item.portion || 1)).toFixed(2));
      primary._dupIds.push(item.id);
      duplicatesToMerge.push(primary);
    }
  }

  // Sinkronkan penggabungan ke database PocketBase agar tidak tersisa baris ganda
  if (duplicatesToMerge.length > 0) {
    const uniquePrimaries = [...new Set(duplicatesToMerge)];
    await Promise.all(
      uniquePrimaries.map(async (primary) => {
        try {
          await request(`/intakes/${primary.id}`, {
            method: 'PATCH',
            auth: true,
            body: { portion: primary.portion },
          });
          await Promise.all(
            primary._dupIds.map((dupId) =>
              request(`/intakes/${dupId}`, { method: 'DELETE', auth: true }).catch(() => null)
            )
          );
          primary._dupIds = [];
        } catch (_) {
          // Abaikan jika gagal sinkronisasi latar belakang, tampilan tetap tergabung
        }
      })
    );
  }

  return Array.from(byName.values());
}

export async function logIntake(userId, foodItem, portion = 1) {
  const today = new Date().toISOString().slice(0, 10);
  const targetName = String(foodItem.name || foodItem.food_name || '').trim();
  const addedPortion = Number(portion);

  // Cek apakah makanan yang sama sudah tercatat hari ini -> akumulasi porsinya dalam 1 baris
  const existingToday = await getTodayIntakes(userId).catch(() => []);
  const match = existingToday.find(
    (item) => String(item.food_name || '').trim().toLowerCase() === targetName.toLowerCase()
  );

  if (match) {
    const combinedPortion = Number((Number(match.portion || 1) + addedPortion).toFixed(2));
    const updated = await request(`/intakes/${match.id}`, {
      method: 'PATCH',
      auth: true,
      body: {
        portion: combinedPortion,
        sugar: Number(foodItem.sugar ?? match.sugar ?? 0),
        salt: Number(foodItem.salt ?? match.salt ?? 0),
        fat: Number(foodItem.fat ?? match.fat ?? 0),
        caffeine: Number(foodItem.caffeine ?? match.caffeine ?? 0),
        alcohol: Number(foodItem.alcohol ?? match.alcohol ?? 0),
      },
    });
    return {
      ...updated,
      _merged: true,
      _addedPortion: addedPortion,
      _totalPortion: combinedPortion,
    };
  }

  return request('/intakes', {
    method: 'POST',
    auth: true,
    body: {
      user: userId,
      food_name: targetName,
      portion: addedPortion,
      sugar: Number(foodItem.sugar || 0),
      salt: Number(foodItem.salt || 0),
      fat: Number(foodItem.fat || 0),
      caffeine: Number(foodItem.caffeine || 0),
      alcohol: Number(foodItem.alcohol || 0),
      consumed_date: today,
    },
  });
}

export async function updateIntakePortion(intakeId, nextPortion) {
  const cleanPortion = Number(Number(nextPortion).toFixed(2));
  if (cleanPortion <= 0) {
    return deleteIntake(intakeId);
  }
  return request(`/intakes/${intakeId}`, {
    method: 'PATCH',
    auth: true,
    body: { portion: cleanPortion },
  });
}

export async function deleteIntake(intakeId) {
  return request(`/intakes/${intakeId}`, {
    method: 'DELETE',
    auth: true,
  });
}

// ---- 5. INTEGRASI MITRA 1: GHOSTING (Destinasi Wisata & Kuliner + Cache & Fallback) ----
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
  try {
    const data = await fetchJsonWithTimeout(
      `${baseUrl}/ghosting/destinations?dataset=real&perPage=100`,
      {},
      8000
    );
    const items = (Array.isArray(data?.items) ? data.items : []).filter(
      (d) => Array.isArray(d.categories) && d.categories.includes('kuliner')
    );
    if (items.length > 0) {
      await AsyncStorage.setItem(
        'cache_ghosting_culinary',
        JSON.stringify({ items, savedAt: new Date().toISOString() })
      );
      await Promise.all(
        items.map((item) =>
          AsyncStorage.setItem(`cache_ghosting_detail_${item.id}`, JSON.stringify(item))
        )
      );
    }
    return { items, source: 'live', warning: '' };
  } catch (err) {
    try {
      const cachedRaw = await AsyncStorage.getItem('cache_ghosting_culinary');
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw);
        if (Array.isArray(parsed?.items) && parsed.items.length > 0) {
          return {
            items: parsed.items,
            source: 'cache',
            warning: `API GHOSTING sedang gangguan (${err.message}). Menampilkan data cache terakhir yang tersimpan di perangkat.`,
          };
        }
      }
    } catch (_) {
      // Abaikan error baca cache, lanjut ke snapshot cadangan
    }
    return {
      items: GHOSTING_CULINARY_SNAPSHOT,
      source: 'fallback',
      warning: `API GHOSTING sedang tidak aktif (${err.message}). Menampilkan data cadangan (fallback) agar eksplorasi kuliner tetap berjalan.`,
    };
  }
}

export async function getGhostingDestinationDetail(destinationId) {
  const baseUrl = await getSavedGhostingUrl();
  try {
    const detail = await fetchJsonWithTimeout(
      `${baseUrl}/ghosting/destinations/${encodeURIComponent(destinationId)}`,
      {},
      8000
    );
    await AsyncStorage.setItem(
      `cache_ghosting_detail_${destinationId}`,
      JSON.stringify(detail)
    );
    return { ...detail, _source: 'live', _warning: '' };
  } catch (err) {
    try {
      const cachedRaw = await AsyncStorage.getItem(`cache_ghosting_detail_${destinationId}`);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw);
        return {
          ...parsed,
          _source: 'cache',
          _warning: `Server GHOSTING sedang gangguan (${err.message}). Menampilkan cerita dari cache lokal.`,
        };
      }
    } catch (_) {
      // Lanjut ke snapshot cadangan
    }
    const snap = GHOSTING_CULINARY_SNAPSHOT.find((d) => d.id === destinationId);
    if (snap) {
      return {
        ...snap,
        _source: 'fallback',
        _warning: `Server GHOSTING sedang offline (${err.message}). Menampilkan cerita cadangan (fallback) terkurasi.`,
      };
    }
    throw err;
  }
}

// ---- 6. INTEGRASI MITRA 2: PACE (Materi & Kuis Interaktif food-vocabulary + Cache & Fallback) ----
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

  if (!paceBase) {
    throw new Error(
      'Alamat domain PACE belum diisi. Tekan "Atur Mitra" untuk mengisi URL API PACE.'
    );
  }

  try {
    const [conceptsRes, materialsRes] = await Promise.all([
      fetchJsonWithTimeout(`${paceBase}/concepts?topic=food`, {}, 8000),
      fetchJsonWithTimeout(`${paceBase}/concepts/food-vocabulary/materials`, {}, 8000),
    ]);

    const concepts = Array.isArray(conceptsRes?.items) ? conceptsRes.items : [];
    const materials = Array.isArray(materialsRes?.items)
      ? materialsRes.items
      : Array.isArray(materialsRes)
        ? materialsRes
        : [];

    if (materials.length > 0) {
      await AsyncStorage.setItem(
        'cache_pace_food_learning',
        JSON.stringify({ concepts, materials, savedAt: new Date().toISOString() })
      );
    }

    return { paceBase, concepts, materials, source: 'live', warning: '' };
  } catch (err) {
    try {
      const cachedRaw = await AsyncStorage.getItem('cache_pace_food_learning');
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw);
        if (Array.isArray(parsed?.materials) && parsed.materials.length > 0) {
          return {
            paceBase,
            concepts: parsed.concepts || [],
            materials: parsed.materials,
            source: 'cache',
            warning: `API PACE sedang gangguan (${err.message}). Menampilkan materi dari cache perangkat.`,
          };
        }
      }
    } catch (_) {
      // Lanjut ke snapshot cadangan
    }
    return {
      paceBase,
      concepts: [{ id: 'food-vocabulary', title: 'Food Vocabulary' }],
      materials: PACE_MATERIALS_SNAPSHOT,
      source: 'fallback',
      warning: `API PACE sedang offline (${err.message}). Menampilkan materi cadangan (fallback) lokal.`,
    };
  }
}

export async function getPacePartnerProgress(userId) {
  const { paceUrl, paceApiKey } = await getSavedPaceConfig();
  if (!paceUrl || !paceApiKey) {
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
  if (!paceUrl) {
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
