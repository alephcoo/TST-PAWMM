# BatasKu Backend API

Microservice BatasKu: pemantau batas asupan harian (gula, garam, lemak, kafein, alkohol).
Dibangun dengan PocketBase + hook JavaScript, di belakang gateway Nginx dan Cloudflare Tunnel, berjalan di STB.

**Base URL:** `https://apaaja.stei.fun`

## Arsitektur

```
Klien (app / tim lain)
   -> Cloudflare Tunnel (https://apaaja.stei.fun)
   -> gateway (Nginx, port 80)  : routing /api/*
   -> core-service (PocketBase, port 8090) : data + hook /api/batasku/*
```

Tiga container (lihat `docker-compose.yml`), masing-masing dengan batas memori dan CPU:
- `core-service` (256 MB, 0.5 CPU): PocketBase, koleksi `users`, `profiles`, `daily_limits`, `foods`, `intakes`.
- `gateway` (64 MB): Nginx, routing.
- `tunnel`: cloudflared, mengekspos gateway tanpa membuka port.

## Cara mendapat akses

| Kebutuhan | Cara |
|---|---|
| Katalog makanan (`/api/foods`) | Publik, tanpa autentikasi. Cukup panggil endpoint-nya. |
| Data pengguna (profil, asupan, summary) | Login dulu, lalu kirim header `Authorization: <token>`. |

## Endpoint

| Method | Path | Auth | Keterangan |
|---|---|---|---|
| GET | `/api/health` | - | Cek layanan hidup |
| GET | `/api/foods` | - | Daftar makanan dan kandungan zat |
| GET | `/api/foods/{id}` | - | Detail satu makanan |
| POST | `/api/auth/records` | - | Registrasi pengguna |
| POST | `/api/auth/auth-with-password` | - | Login, mengembalikan `token` |
| GET/POST/PATCH | `/api/profiles`, `/api/profiles/{id}` | Token | Profil kesehatan pengguna |
| GET | `/api/limits` | Token | Batas harian hasil hitung |
| GET/POST/PATCH/DELETE | `/api/intakes`, `/api/intakes/{id}` | Token | Catatan asupan pengguna |
| GET | `/api/batasku/summary` | Token | Total asupan hari ini, sisa jatah, peringatan |

Query PocketBase standar (`?page=1&perPage=20&filter=category="Minuman"&sort=name`) berlaku untuk endpoint daftar.

## Contoh request dan response

### Daftar makanan

```
curl "https://apaaja.stei.fun/api/foods?perPage=2"
```

Response (contoh data dari katalog):

```json
{
  "items": [
    {
      "id": "wscxzmnjbgphivr",
      "name": "Nasi Goreng",
      "category": "Makanan Berat",
      "portion_label": "1 piring",
      "sugar": 3,
      "salt": 2.1,
      "fat": 18,
      "caffeine": 0,
      "alcohol": 0,
      "is_verified": true
    },
    {
      "id": "1akrg52i3ov83xp",
      "name": "Es Teh Manis",
      "category": "Minuman",
      "portion_label": "1 gelas",
      "sugar": 22,
      "salt": 0,
      "fat": 0,
      "caffeine": 30,
      "alcohol": 0,
      "is_verified": true
    }
  ],
  "page": 1,
  "perPage": 2,
  "totalItems": 3,
  "totalPages": 2
}
```

Satuan: gula, garam, lemak dalam gram; kafein dalam mg; alkohol dalam gram alkohol murni; semua per satu porsi (`portion_label`). Item dengan `is_verified: false` adalah perkiraan.

### Login

```
curl -X POST https://apaaja.stei.fun/api/auth/auth-with-password \
  -H "Content-Type: application/json" \
  -d '{"identity":"user@example.com","password":"password123"}'
```
Response berisi `token` dan `record`.

### Ringkasan harian

```
curl https://apaaja.stei.fun/api/batasku/summary -H "Authorization: <TOKEN>"
```
Response berisi `summary` per zat (`consumed`, `max`, `remaining`, `percentage`, `level` = aman / peringatan / terlampaui) dan daftar `warnings`.

## Menjalankan (STB)

```
git clone https://github.com/alephcoo/TST-PAWMM.git
cd TST-PAWMM/batasku-backend
cp .env.example .env                           # isi TUNNEL_TOKEN
docker compose --profile tunnel up -d --build
```

Buat admin PocketBase:
```
docker compose exec core-service pocketbase superuser upsert <email> <password> --dir=/pb_data
```
Impor `pb_schema/pb_schema.json` lewat Settings > Import collections. Katalog tambahan bisa dimasukkan dengan `scripts/seed-foods.ps1`.

## Catatan

- `.env` berisi rahasia (token tunnel) dan tidak di-commit.
- Disclaimer: informasi bersifat umum dan tidak menggantikan saran medis dokter.
