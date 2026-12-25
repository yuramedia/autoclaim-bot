# Discord Auto-Claim Bot

Bot Discord untuk auto-claim daily rewards dan notifikasi feed:

- **Hoyolab**: Genshin Impact, Honkai Star Rail, Honkai Impact 3rd, Tears of Themis, Zenless Zone Zero, Petit Planet
- **SKPORT/Endfield**: Arknights: Endfield
- **Silver Palace**: redeem kode gift (akun Elementa Games)
- **Crunchyroll**: episode terbaru, rilis, lineup, dan subtitle (butuh `CR_ETP_RT`)
- **Feed lain**: U2 BDMV dan YouTube
- **Utilitas**: KBBI, Jisho, embed, antihack

## Requirements

- [Bun](https://bun.sh) runtime
- MongoDB database

## Setup

1. Copy `.env.example` ke `.env` dan isi dengan value yang benar:

    ```bash
    cp .env.example .env
    ```

2. Install dependencies:

    ```bash
    bun install
    ```

3. Register slash commands:

    ```bash
    bun run deploy
    ```

4. Start bot:

    ```bash
    bun start
    ```

### User yang sudah terdaftar sebelum Petit Planet

Tidak perlu token baru. Semua 6 game (termasuk Petit Planet) kini aktif secara default. Jika sebuah game tidak punya character/akun yang terikat, bot akan menonaktifkannya otomatis setelah percobaan pertama agar tidak gagal setiap hari — user bisa mengaktifkannya lagi lewat `/setup-hoyolab-games`. Untuk menyamakan bentuk dokumen di database, owner bot bisa menjalankan migrasi opsional:

```bash
bun run migrate:hoyolab-games
```

Script ini menulis keenam flag game ke `true` untuk user yang sudah punya token; penonaktifan game tanpa akun tetap dilakukan otomatis saat claim.

## Commands

### 🔧 Setup

| Command                | Description                                           |
| ---------------------- | ----------------------------------------------------- |
| `/setup-hoyolab`       | Simpan token Hoyolab dan pilih game                   |
| `/setup-hoyolab-games` | Ubah daftar game Hoyolab tanpa mengulang token        |
| `/setup-endfield`      | Simpan token SKPORT/Endfield                          |
| `/setup-silverpalace`  | Simpan kredensial Elementa untuk redeem Silver Palace |

### 🎮 Claim & Redeem

| Command                              | Description                                    |
| ------------------------------------ | ---------------------------------------------- |
| `/claim`                             | Manual claim semua reward (Hoyolab + Endfield) |
| `/claim hoyolab`                     | Manual claim Hoyolab saja                      |
| `/claim endfield`                    | Manual claim Endfield saja                     |
| `/redeem <game> <code>`              | Redeem gift code (HoYoLAB atau `silverpalace`) |
| `/redeem manual silverpalace <kode>` | Redeem kode Silver Palace pakai akun Elementa  |

### 📊 Info

| Command      | Description                        |
| ------------ | ---------------------------------- |
| `/status`    | Lihat status token & riwayat claim |
| `/statistic` | Statistik claim keseluruhan bot    |
| `/ping`      | Cek latency bot                    |
| `/help`      | Tampilkan panduan penggunaan bot   |

### ⚙️ Settings

| Command           | Description                                         |
| ----------------- | --------------------------------------------------- |
| `/settings`       | Toggle notifikasi DM claim                          |
| `/embed-settings` | Kustomisasi tampilan embed (warna, layout)          |
| `/remove`         | Hapus token dari database (termasuk `silverpalace`) |
| `/antihack`       | Kelola kanal jebakan akun compromise                |

`/embed-settings color` membuka **color picker** Discord untuk mengatur warna embed auto-fix server; `/embed-settings color-reset` mengembalikan ke warna default tiap platform.

### 📺 Crunchyroll & Anime Feed

| Command             | Description                                  |
| ------------------- | -------------------------------------------- |
| `/subcr`            | Subscribe notifikasi episode Crunchyroll     |
| `/crunchyroll-feed` | Lihat episode terbaru Crunchyroll            |
| `/cr`               | Atur pengumuman lineup Crunchyroll           |
| `/crrelease`        | Cari rilis Crunchyroll                       |
| `/bestrelease`      | Rekomendasi best encode untuk anime tertentu |

### 🗂️ Utilitas

| Command              | Description                                      |
| -------------------- | ------------------------------------------------ |
| `/embed`             | Kirim ulang link sebagai embed Discord           |
| `/u2-feed`           | Lihat torrent terbaru dari U2 BDMV feed          |
| `/youtube`           | Atur notifikasi channel YouTube                  |
| `/kbbi`              | Cari kata di Kamus Besar Bahasa Indonesia        |
| `/jisho`             | Cari kata dalam kamus Jepang–Indonesia           |
| `/choice`            | Pilih satu opsi secara acak (maks 10)            |
| `!choice` / `!pilih` | Pilih acak dari daftar dipisah koma (juga di DM) |

## Environment Variables

| Variable                     | Required | Description                                                                                               |
| ---------------------------- | :------: | --------------------------------------------------------------------------------------------------------- |
| `DISCORD_TOKEN`              |    ✅    | Bot token dari Discord Developer Portal                                                                   |
| `DISCORD_CLIENT_ID`          |    ✅    | Application ID dari Discord Developer Portal                                                              |
| `MONGODB_URI`                |    ✅    | MongoDB connection string                                                                                 |
| `NODE_ENV`                   |    —     | Runtime environment (`development` or `production`). Default: `development`                               |
| `CLAIM_HOUR`                 |    —     | Jam claim otomatis, format 24 jam (0–23). Default: `0`                                                    |
| `CLAIM_MINUTE`               |    —     | Menit claim otomatis (0–59). Default: `0`                                                                 |
| `CR_ETP_RT`                  |    —     | `etp_rt` cookie from a logged-in browser (preferred account auth; UUID-shaped, optional `etp_rt=` prefix) |
| `CR_BASIC_AUTH`              |    —     | Optional AndroidTV Basic auth override. Leave empty to use auto-synced constants                          |
| `CR_USER_AGENT`              |    —     | Optional AndroidTV User-Agent override. Leave empty to use auto-synced constants                          |
| `CR_AUTO_UPDATE_CREDENTIALS` |    —     | Set `false` to disable daily AndroidTV credential sync. Default: `true`                                   |
| `U2_RSS_URL`                 |    —     | Full RSS URL dari U2 BDMV (termasuk passkey). Feed dinonaktifkan jika kosong                              |
| `AMENZB_API_KEY`             |    —     | API key dari [amenzb.moe](https://amenzb.moe/profile)                                                     |
| `TOKEN_ENCRYPTION_KEY`       |    ✅    | Kunci enkripsi token di database. Generate dengan: `openssl rand -hex 32`                                 |

> Waktu claim menggunakan timezone **UTC+8 (Asia/Singapore)**. `CLAIM_HOUR=0` dan `CLAIM_MINUTE=0` berarti pukul **00:00 UTC+8** (tengah malam).

## Cara Mendapatkan Token

### Hoyolab Token

1. **PENTING:** `cookie_token` bersifat **HttpOnly**, jadi tidak muncul di `document.cookie`.
2. Buka halaman redeem (contoh: [Genshin Gift](https://genshin.hoyoverse.com/en/gift)).
3. Tekan F12 → **Application** (Chrome) atau **Storage** (Firefox) → **Cookies**.
4. Cari dan copy value dari:
    - `ltoken_v2` (atau `ltoken`)
    - `ltuid_v2` (atau `ltuid`)
    - `cookie_token_v2` (atau `cookie_token`) — opsional, diperlukan untuk `/redeem`
    - `account_id_v2` (atau `account_id`)
5. Gabungkan formatnya:
   `ltoken_v2=...; ltuid_v2=...; cookie_token_v2=...; account_id_v2=...;`

Catatan **Petit Planet**: memakai cookie HoYoLAB yang sama. Pilih `Petit Planet` di `/setup-hoyolab` (maksimal 6 game). Reward login harian diklaim lewat check-in HoYoLAB; kode redeem ditukar lewat halaman [Petit Planet Redeem](https://planet.hoyoverse.com/en-us/redeem). Jika server meminta verifikasi risiko/CAPTCHA, bot akan mengembalikan pesan agar kode ditukar manual di halaman tersebut.

### Endfield/SKPORT Token

1. Buka [Endfield Sign-in Page](https://game.skport.com/endfield/sign-in) dan login
2. Buka tab baru: `https://web-api.skport.com/cookie_store/account_token`
3. Copy bagian `code` dari JSON yang muncul
4. Paste di `/setup-endfield`

### Token Silver Palace (Elementa)

**Silver Palace bukan game HoYoLAB.** Akun, endpoint, dan sistem kode-nya berbeda. Kode HoYoLAB / Hashblen tidak bisa dipakai di sini, dan `/redeem auto` sengaja tidak mengirim kode game lain ke Silver Palace.

1. Login di [Silver Palace Gift](https://silverpalace.elementagames.com/special/gift/) dengan akun Elementa Anda.
2. Salin isi [`docs/silverpalace-payload-snippet.js`](docs/silverpalace-payload-snippet.js) ke Console browser (F12) — pasang **sebelum** klik Redeem. Kalau interceptor lama masih aktif, refresh halaman dulu.
3. Isi kode dummy (mis. `INVALIDCODE`) lalu klik **Redeem**. Snippet akan otomatis menyalin payload `/gift/exchange` ke clipboard; kalau clipboard diblokir, klik tombol biru **Salin payload Silver Palace** di pojok kanan bawah.
4. Di Discord jalankan `/setup-silverpalace payload:` lalu tempel hasil clipboard. Bot akan mengambil `channelToken`, `channelName`, `heiToken`, `passportId`, `roleId`, dan `worldId` otomatis.
5. Alternatif tanpa snippet: buka DevTools → **Network**, klik request `POST /gift/exchange`, lalu salin seluruh isi tab **Payload** (JSON). Atau jalankan `/setup-silverpalace` dan isi modal:
    - 4 kredensial di atas
    - kolom **Role UID:Server ID** dengan format `<roleId>:<worldId>` (contoh `[REDACTED]:[REDACTED]`)
6. Setelah tersimpan (terenkripsi), pakai `/redeem manual silverpalace <kode>`.

Contoh format (nilai ** placeholder, jangan pakai kredensial asli di docs/chat):

```text
channelToken=[REDACTED]
channelName=[REDACTED]
heiToken=[REDACTED]
passportId=[REDACTED]
role=[REDACTED]:[REDACTED]
```

Kode akan otomatis diubah ke huruf kapital dan spasi dihapus oleh bot, mengikuti perilaku halaman resmi. Hadiah diambil dari mailbox karakter di game. `/status` menampilkan Role UID & Server (kredensial tetap tersembunyi); `/remove silverpalace` menghapus kredensial. Jika server menolak dengan `Verification Failed`, berarti payload sudah kedaluwarsa — pasang ulang snippet, klik Redeem lagi, lalu ulangi `/setup-silverpalace`.

Setelah payload ditempel ke bot, clipboard masih berisi token. Jika memakai riwayat clipboard Windows (`Win+V`), hapus entri tersebut.

### Crunchyroll `etp_rt`

Fitur account-scoped (pencarian series, episode, dan subtitle) memakai cookie `etp_rt`, bukan username/password.

1. Login ke [www.crunchyroll.com](https://www.crunchyroll.com) di browser.
2. Buka DevTools → Application/Storage → Cookies → `www.crunchyroll.com`.
3. Salin nilai cookie `etp_rt` (format UUID `8-4-4-4-12`).
4. Simpan ke env `CR_ETP_RT`. Boleh dengan prefix `etp_rt=...`.
5. Jangan tempel nilai cookie di chat, issue, atau log.

Cookie `etp_rt` adalah satu-satunya jalur auth account-scoped. Jangan simpan username/password Crunchyroll di repo atau env.

## Deployment

Lihat [CONTRIBUTING.md](CONTRIBUTING.md) untuk panduan development dan deployment.

### Self-Hosting dengan Docker

`docker-compose.yml` (production) menggunakan external Docker network `yura-network`. Buat network ini sekali sebelum menjalankan bot:

```bash
docker network create yura-network
```

Lalu jalankan bot:

```bash
docker compose up -d
```

Untuk development lokal, gunakan `docker-compose.dev.yml` yang sudah self-contained (tidak butuh external network):

```bash
docker compose -f docker-compose.dev.yml up
```

## License

[MIT](LICENSE)
