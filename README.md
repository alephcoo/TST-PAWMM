# BatasKu — Aplikasi Mobile & Microservice Pemantau Batas Asupan Harian

**Kelompok:** Kyan Saktya Diraya (18224105) & Herlambang Setiaji Prabowo (18224113)  
**Tema:** Health & Wellbeing (TST × PAWM)

Repositori ini memuat dua komponen utama:
1. **Aplikasi Mobile React Native (Expo)** di direktori root (`App.js`, `src/`).
2. **Backend Microservice PocketBase + Nginx + Cloudflare Tunnel** di folder [`batasku-backend/`](batasku-backend/README.md).

---

## Layanan Publik & Integrasi Mitra

| Layanan | Base URL | Peran |
|---|---|---|
| **BatasKu (Microservice Sendiri)** | `https://apaaja.stei.fun/api` | Auth pengguna, profil kesehatan, batas harian otomatis, katalog pangan (`/foods`), pencatatan asupan (`/intakes`) |
| **GHOSTING (Mitra Wisata Budaya)** | `https://stw.stei.site/api` | Daftar destinasi kategori kuliner (`Kampung Wisata Purbayan`, `Kampung Melayu Semarang`, `Kampung Jawi Sukorejo`) & cerita kuliner |
| **PACE (Mitra Edukasi Bahasa)** | Dikonfigurasi melalui `EXPO_PUBLIC_PACE_API_URL` atau menu **Mitra → Atur URL** | Materi pembelajaran kosakata gizi & porsi bahasa Inggris (`food-vocabulary`) |

---

## Cara Menjalankan Aplikasi Mobile (Expo)

1. Salin konfigurasi environment:
   ```powershell
   Copy-Item .env.example .env
   ```
   Pastikan isi `.env` mengarah ke API publik:
   ```dotenv
   EXPO_PUBLIC_API_URL=https://apaaja.stei.fun/api
   EXPO_PUBLIC_GHOSTING_API_URL=https://stw.stei.site/api
   EXPO_PUBLIC_PACE_API_URL=https://placeholder.stei.site/api
   ```
2. Pasang dependensi dan jalankan server Expo:
   ```powershell
   npm install
   npx expo start
   ```
3. Pindai QR code menggunakan aplikasi **Expo Go** di perangkat Android/iOS, atau tekan `a` untuk membuka di emulator Android.

### Akun Uji / Demo
Pengguna atau penguji dapat langsung membuat akun baru melalui tombol **"Belum punya akun? Daftar sekarang"** pada layar Login (minimal password 8 karakter), atau memakai akun demo yang didaftarkan pada server `https://apaaja.stei.fun`.

---

## Struktur Layar & Navigasi (`Stack` + `Bottom Tabs`)

- `LoginScreen`: Login & registrasi akun dengan validasi format email dan panjang password.
- `MainTabs` (4 Tab Utama):
  1. **Beranda (`HomeScreen`)**: Progress bar konsumsi harian (Gula, Garam, Lemak, Kafein, Alkohol), status peringatan (Aman / Mendekati Batas 80%+ / Melebihi Batas), dan riwayat asupan hari ini.
  2. **Catat (`IntakeScreen`)**: Pencarian katalog pangan `/api/foods` dan form pencatatan porsi dengan validasi angka.
  3. **Mitra (`PartnerScreen`)**: Daftar destinasi kuliner nyata dari API **GHOSTING** serta materi `food-vocabulary` dari API **PACE**.
  4. **Profil (`ProfileScreen`)**: Form profil kesehatan (usia, berat, tinggi, diabetes, hipertensi, kehamilan) dengan validasi rentang nilai yang otomatis memicu perhitungan batas harian di server.
- `DestinationDetail` (`Stack Screen`): Detail cerita budaya kuliner dari GHOSTING beserta pencocokan acuan gizi makanan di katalog BatasKu.
