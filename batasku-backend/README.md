# BatasKu Backend API

Microservice BatasKu: pemantau batas asupan harian (gula, garam, lemak, kafein, alkohol).
Dibangun dengan PocketBase + hook JavaScript, di belakang gateway Nginx dan Cloudflare Tunnel, berjalan di STB.

**Base URL:** `https://apaaja.stei.fun`

## Arsitektur

```
Klien (app / tim lain)
   -> Cloudflare Tunnel (https://apaaja.stei.fun)
   -> gateway (Nginx, port 80)  : routing + cek X-API-Key untuk katalog makanan
   -> core-service (PocketBase, port 8090) : data + hook /api/batasku/*
```

Tiga container (lihat `docker-compose.yml`), masing-masing dengan batas memori dan CPU:
- `core-service` (256 MB, 0.5 CPU): PocketBase, koleksi `users`, `profiles`, `daily_limits`, `foods`, `intakes`.
- `gateway` (64 MB): Nginx, routing dan pengecekan API key.
- `tunnel`: cloudflared, mengekspos gateway tanpa membuka port.

## Cara mendapat akses

| Kebutuhan | Cara |
|---|---|
| Katalog makanan (`/api/foods`) | Header `X-API-Key: <key mitra>`. Key diberikan oleh tim BatasKu per tim (GHOSTING, PACE). |
| Data pengguna (profil, asupan, summary) | Login dulu, lalu kirim header `Authorization: <token>`. |

## Endpoint

| Method | Path | Auth | Keterangan |
|---|---|---|---|
| GET | `/api/health` | - | Cek layanan hidup |
| GET | `/api/foods` | X-API-Key | Daftar makanan dan kandungan zat |
| GET | `/api/foods/{id}` | X-API-Key | Detail satu makanan |
| POST | `/api/auth/records` | - | Registrasi pengguna |
| POST | `/api/auth/auth-with-password` | - | Login, mengembalikan `token` |
| GET/POST/PATCH | `/api/profiles`, `/api/profiles/{id}` | Token | Profil kesehatan pengguna |
| GET | `/api/limits` | Token | Batas harian hasil hitung |
| GET/POST/PATCH/DELETE | `/api/intakes`, `/api/intakes/{id}` | Token | Catatan asupan pengguna |
| GET | `/api/batasku/summary` | Token | Total asupan hari ini, sisa jatah, peringatan |

Query PocketBase standar (`?page=1&perPage=20&filter=category="minuman"&sort=name`) berlaku untuk endpoint daftar.

## Contoh request dan response

### Daftar makanan

```
curl https://apaaja.stei.fun/api/foods?perPage=2 -H "X-API-Key: <KEY_MITRA>"
```

Response (struktur; nilai tergantung data katalog):

```json
{
  "page": 1,
  "perPage": 2,
  "totalItems": 16,
  "totalPages": 8,
  "items": [
    {
      "id": "abc123...",
      "name": "Teh manis",
      "category": "minuman",
      "portion_label": "1 gelas (250 ml)",
      "sugar": 20,
      "salt": 0,
      "fat": 0,
      "caffeine": 30,
      "alcohol": 0,
      "is_verified": false
    }
  ]
}
```

Satuan: gula, garam, lemak dalam gram; kafein dalam mg; alkohol dalam gram alkohol murni; semua per satu porsi (`portion_label`). Nilai berstatus `is_verified: false` adalah perkiraan.

### Tanpa key

```
curl https://apaaja.stei.fun/api/foods
```
```json
{"status":401,"message":"X-API-Key tidak ada atau tidak valid."}
```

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
```

Lalu:

```
cd TST-PAWMM/batasku-backend
cp .env.example .env                           # isi TUNNEL_TOKEN
cp gateway/api_keys.map.example gateway/api_keys.map   # ganti key
docker compose --profile tunnel up -d --build
```

Buat admin PocketBase:
```
docker compose exec core-service pocketbase superuser upsert <email> <password> --dir=/pb_data
```
Impor `pb_schema/pb_schema.json` lewat Settings > Import collections, lalu isi katalog:
```
.\scripts\seed-foods.ps1 -Email <email> -Password <password>
```

## Catatan

- `.env` dan `gateway/api_keys.map` berisi rahasia dan tidak di-commit.
- Disclaimer: informasi bersifat umum dan tidak menggantikan saran medis dokter.
