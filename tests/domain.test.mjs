import test from 'node:test';
import assert from 'node:assert/strict';

function normalizeApiBase(rawUrl, fallback) {
  const base = (rawUrl && rawUrl.trim() ? rawUrl.trim() : fallback).replace(/\/+$/, '');
  return base.endsWith('/api') ? base : `${base}/api`;
}

function hitungBatasHarian({ age = 25, weight = 60, isPregnant = false, hasDiabetes = false, hasHypertension = false }) {
  const sugarMax = hasDiabetes ? 25 : 50;
  const saltMax = hasHypertension ? 3 : 5;
  const fatMax = Math.round(weight * 0.9);
  const caffeineMax = isPregnant ? 200 : age < 18 ? 100 : 400;
  const alcoholMax = isPregnant || age < 18 || hasDiabetes || hasHypertension ? 0 : 14;
  return { sugarMax, saltMax, fatMax, caffeineMax, alcoholMax };
}

function evaluasiStatusZat(consumed, max) {
  const c = Number(consumed.toFixed(2));
  const pct = max === 0 ? (c > 0 ? 100 : 0) : Math.round((c / max) * 100);
  let level = 'aman';
  if ((max === 0 && c > 0) || pct > 100) level = 'terlampaui';
  else if (pct >= 80) level = 'peringatan';
  return { consumed: c, max, remaining: Number(Math.max(0, max - c).toFixed(2)), percentage: pct, level };
}

test('1. normalizeApiBase menambahkan /api jika belum ada', () => {
  assert.equal(normalizeApiBase('https://apaaja.stei.fun/', 'https://x/api'), 'https://apaaja.stei.fun/api');
});

test('2. normalizeApiBase mempertahankan /api tanpa duplikasi', () => {
  assert.equal(normalizeApiBase('https://stw.stei.site/api/', 'https://x/api'), 'https://stw.stei.site/api');
});

test('3. normalizeApiBase memakai fallback saat kosong', () => {
  assert.equal(normalizeApiBase('   ', 'https://apaaja.stei.fun/api'), 'https://apaaja.stei.fun/api');
});

test('4. hitungBatasHarian dewasa sehat mengikuti acuan WHO/Kemenkes', () => {
  assert.deepEqual(hitungBatasHarian({ age: 21, weight: 65 }), {
    sugarMax: 50,
    saltMax: 5,
    fatMax: 59,
    caffeineMax: 400,
    alcoholMax: 14,
  });
});

test('5. hitungBatasHarian memperketat gula & alkohol=0 bagi penyandang diabetes', () => {
  const res = hitungBatasHarian({ age: 30, weight: 70, hasDiabetes: true });
  assert.equal(res.sugarMax, 25);
  assert.equal(res.alcoholMax, 0);
});

test('6. hitungBatasHarian memperketat garam & alkohol=0 bagi penderita hipertensi', () => {
  const res = hitungBatasHarian({ age: 40, weight: 60, hasHypertension: true });
  assert.equal(res.saltMax, 3);
  assert.equal(res.alcoholMax, 0);
});

test('7. hitungBatasHarian membatasi kafein 200mg & alkohol=0 bagi ibu hamil', () => {
  const res = hitungBatasHarian({ age: 28, weight: 58, isPregnant: true });
  assert.equal(res.caffeineMax, 200);
  assert.equal(res.alcoholMax, 0);
});

test('8. hitungBatasHarian membatasi kafein 100mg & alkohol=0 bagi usia < 18 tahun', () => {
  const res = hitungBatasHarian({ age: 16, weight: 50 });
  assert.equal(res.caffeineMax, 100);
  assert.equal(res.alcoholMax, 0);
});

test('9. evaluasiStatusZat mengembalikan peringatan pada ambang >= 80%', () => {
  const st = evaluasiStatusZat(42, 50);
  assert.equal(st.percentage, 84);
  assert.equal(st.level, 'peringatan');
  assert.equal(st.remaining, 8);
});

test('10. evaluasiStatusZat mengembalikan terlampaui jika konsumsi > 0 saat batas = 0', () => {
  const st = evaluasiStatusZat(0.5, 0);
  assert.equal(st.level, 'terlampaui');
  assert.equal(st.remaining, 0);
});

function sanitizeLearnerRef(rawId) {
  const cleaned = String(rawId || 'batasku-user')
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 80);
  return cleaned || 'batasku-user';
}

test('11. sanitizeLearnerRef memenuhi pola regex LearnerRef PACE ^[a-zA-Z0-9_-]{1,80}$', () => {
  const ref = sanitizeLearnerRef('user@stei.itb.ac.id/123');
  assert.match(ref, /^[a-zA-Z0-9_-]{1,80}$/);
});

function validatePartnerApiKey(providedKey, envKeys) {
  const key = String(providedKey || '').trim();
  if (!key) return { status: 401, error: 'MISSING_API_KEY' };
  const ghosting = String(envKeys.PARTNER_KEY_GHOSTING || '').trim();
  const pace = String(envKeys.PARTNER_KEY_PACE || '').trim();
  if (ghosting && key === ghosting) return { status: 200, partner: 'k02-stopthewedding-ghosting' };
  if (pace && key === pace) return { status: 200, partner: 'k02-placeholder-pace' };
  return { status: 401, error: 'INVALID_OR_REVOKED_API_KEY' };
}

test('12. validatePartnerApiKey menerima key aktif per kelompok & menolak key kelompok yang telah dicabut', () => {
  const activeEnv = { PARTNER_KEY_GHOSTING: 'key-ghost-123', PARTNER_KEY_PACE: 'key-pace-456' };
  assert.equal(validatePartnerApiKey('key-ghost-123', activeEnv).status, 200);
  assert.equal(validatePartnerApiKey('key-pace-456', activeEnv).partner, 'k02-placeholder-pace');

  // Pencabutan akses (revocation) khusus satu mitra tanpa memutus mitra lain
  const revokedGhostingEnv = { PARTNER_KEY_GHOSTING: '', PARTNER_KEY_PACE: 'key-pace-456' };
  assert.equal(validatePartnerApiKey('key-ghost-123', revokedGhostingEnv).status, 401);
  assert.equal(validatePartnerApiKey('key-pace-456', revokedGhostingEnv).status, 200);
});

function resolvePartnerData({ liveItems, cachedItems, snapshotItems }) {
  if (Array.isArray(liveItems)) return { items: liveItems, source: 'live' };
  if (Array.isArray(cachedItems) && cachedItems.length > 0) return { items: cachedItems, source: 'cache' };
  return { items: snapshotItems, source: 'fallback' };
}

test('13. resolvePartnerData memilih cache terlebih dahulu lalu fallback saat API mitra HTTP 530/timeout', () => {
  const snap = [{ id: 'gstdest00000012' }];
  const cached = [{ id: 'gstdest00000040' }];
  assert.equal(resolvePartnerData({ liveItems: null, cachedItems: cached, snapshotItems: snap }).source, 'cache');
  assert.equal(resolvePartnerData({ liveItems: null, cachedItems: [], snapshotItems: snap }).source, 'fallback');
});

function consolidateIntakesByName(rawItems) {
  const byName = new Map();
  for (const item of rawItems) {
    const key = String(item.food_name || '').trim().toLowerCase();
    if (!key) continue;
    if (!byName.has(key)) {
      byName.set(key, { ...item, portion: Number(item.portion || 1) });
    } else {
      const existing = byName.get(key);
      existing.portion = Number((existing.portion + Number(item.portion || 1)).toFixed(2));
    }
  }
  return Array.from(byName.values());
}

test('14. consolidateIntakesByName menggabungkan entri makanan duplikat di hari yang sama menjadi akumulasi porsi', () => {
  const merged = consolidateIntakesByName([
    { id: '1', food_name: 'Nasi Briyani Kampung Melayu', portion: 1, sugar: 4, fat: 22 },
    { id: '2', food_name: 'Nasi Goreng', portion: 1, sugar: 3, fat: 18 },
    { id: '3', food_name: 'Nasi Briyani Kampung Melayu', portion: 2, sugar: 4, fat: 22 },
  ]);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].food_name, 'Nasi Briyani Kampung Melayu');
  assert.equal(merged[0].portion, 3);
});
