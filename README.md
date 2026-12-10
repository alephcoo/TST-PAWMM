# BatasKu — Aplikasi Mobile & Microservice Pemantau Batas Asupan Harian

**Kelompok:** `K01 - ApaAja` (`SET D`) — Kyan Saktya Diraya (`18224105`) & Herlambang Setiaji Prabowo (`18224113`)  
**Tema:** Health & Wellbeing (II3160 TST × II3140 PAWM)

Repositori ini memuat dua komponen utama:
1. **Aplikasi Mobile React Native (Expo)** di direktori root (`App.js`, `src/`, `eas.json`).
2. **Backend Microservice PocketBase + Nginx + Cloudflare Tunnel** di folder [`batasku-backend/`](batasku-backend/README.md).

---

## Layanan Publik & Kesepakatan Integrasi Mitra (`SET D`)

| Layanan | Kelompok | Base URL | Peran dalam Integrasi |
|---|---|---|---|
| **BatasKu (Microservice Sendiri)** | `k01-ApaAja` | `https://apaaja.stei.fun/api` | Auth JWT pengguna, profil kesehatan, kalkulasi batas harian otomatis, katalog pangan publik (`/foods`) & mitra ber-`X-API-Key` (`/partner/foods`), pencatatan asupan (`/intakes`) |
| **GHOSTING (Mitra 1 — Wisata Budaya)** | `k02-STOPTHEWEDDING` | `https://stw.stei.site/api` | Daftar destinasi kategori kuliner (`Kampung Wisata Purbayan`, `Kampung Melayu Semarang`, `Kampung Jawi Sukorejo`) & cerita budaya kuliner |
| **PACE (Mitra 2 — Edukasi Adaptif)** | `k02-Placeholder` | `https://placeholder.stei.site/api` | Materi pembelajaran kosakata gizi & kuis interaktif 15 soal (`food-vocabulary`) menggunakan header `X-API-Key` |

---

## Cara Menjalankan Aplikasi Mobile (Expo) & Unit Test

1. Salin konfigurasi environment:
   ```powershell
   Copy-Item .env.example .env
   ```
   Isi `.env` (jangan commit kunci rahasia ke repositori):
   ```dotenv
   EXPO_PUBLIC_API_URL=https://apaaja.stei.fun/api
   EXPO_PUBLIC_GHOSTING_API_URL=https://stw.stei.site/api
   EXPO_PUBLIC_PACE_API_URL=https://placeholder.stei.site/api
   EXPO_PUBLIC_PACE_API_KEY=<X-API-Key dari tim PACE>
   ```
2. Pasang dependensi dan jalankan server Expo:
   ```powershell
   npm install
   npx expo start -c
   ```
   *(Gunakan `npx expo start --tunnel -c` bila laptop dan HP berada pada jaringan Wi-Fi berbeda).*
3. Jalankan pengujian unit (14 skenario logika domain, API key mitra, cache/fallback, & penggabungan porsi):
   ```powershell
   node --test tests/domain.test.mjs
   ```

## Build APK Release (EAS Build)

Untuk membangun berkas `.apk` Android yang siap diinstal langsung di perangkat:
```powershell
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile preview
```

### Akun Uji / Demo (`https://apaaja.stei.fun`)
- **Email:** `demo@batasku.id`
- **Password:** `BatasKu2026!`
*(Penguji juga dapat langsung mendaftarkan akun baru melalui tombol **"Belum punya akun? Daftar sekarang"** di layar Login).*

---

## Struktur Layar & Navigasi (`Stack` + `Bottom Tabs`)

- `LoginScreen`: Login & registrasi akun dengan validasi format email, panjang password, dan penanganan otomatis kedaluwarsa sesi (`HTTP 401`).
- `MainTabs` (4 Tab Utama):
  1. **Beranda (`HomeScreen`)**: Progress bar 5 zat harian (Gula, Garam, Lemak, Kafein, Alkohol), warna status peringatan (`<80%` Aman, `80–100%` Peringatan, `>100%` Melebihi Batas), penggabungan otomatis porsi makanan yang sama, dan tombol `−/+` porsi.
  2. **Catat (`IntakeScreen`)**: Pencarian katalog pangan `/api/foods` (dilengkapi cache lokal & toleransi ejaan) dan panel pencatatan porsi.
  3. **Mitra (`PartnerScreen`)**: Destinasi kuliner dari **GHOSTING** serta materi + kuis 15 soal `food-vocabulary` dari **PACE**, dilengkapi isolasi `try-catch`, cache `AsyncStorage`, dan snapshot fallback saat server mitra offline (`HTTP 530` / timeout).
  4. **Profil (`ProfileScreen`)**: Form profil kesehatan (usia, berat, tinggi, diabetes, hipertensi, kehamilan) yang otomatis memperbarui kuota batas harian sesuai acuan Permenkes RI No. 30/2013, WHO, dan FDA/EFSA.
- `DestinationDetail` (`Stack Screen`): Cerita budaya kuliner dari GHOSTING yang dipadukan dengan acuan gizi katalog BatasKu + navigasi cepat ke tab **Catat**.
