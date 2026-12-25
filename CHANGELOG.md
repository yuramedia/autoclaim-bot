# Changelog

Semua perubahan penting pada proyek ini didokumentasikan di sini.

Format mengikuti [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

---

## [Unreleased]

### Added

- **Adopsi fitur Bun 1.5** — pindah ke built-in `bun check`, `bun lint`, `bun fmt` (menggantikan `bunx tsc`, `bunx oxlint`, `bunx oxfmt`), `bunfig.toml` untuk test preload, `bun test --check`, dan `bun lint/fmt --staged` di pre-commit hook; `oxlint` dihapus dari devDependencies
- `import.meta.glob` di `src/commands/index.ts` — command baru di `src/commands/` otomatis terdaftar tanpa edit manual
- `Bun.FetchSession` di `src/utils/http.ts` — connection pool keep-alive khusus untuk semua request `fetchWithTimeout`
- `Promise.allKeyed()` di `claim.ts`, `scheduler.ts`, `youtube-feed-scheduler.ts`, dan `languages.ts` — hasil parallel diakses by name
- `Dockerfile`: `bun pm fetch` + `bun install --offline --frozen-lockfile --production` untuk cache dependensi terpisah
- Test baru: `src/utils/http.test.ts` dan `src/commands/index.test.ts`

### Fixed

- **Crunchyroll account auth ditolak (`unsupported_grant_type`)** — `requestAccountAuth()` sekarang hanya memakai `grant_type=etp_rt_cookie`; password grant dihapus karena sudah tidak berlaku
- **Workflow `Update Crunchyroll Tokens` gagal setiap hari** — extraction script butuh `TOKEN_ENCRYPTION_KEY`; workflow sekarang menyediakan placeholder khusus CI
- **JADX diinstall dari `latest` tanpa verifikasi** — versi dipin ke `1.5.7` dan archive diverifikasi dengan SHA256
- **Extraction script mencetak client secret ke log** — semua credential sekarang dicetak lewat `maskCredential()`
- **Remote constants diterima tanpa validasi bentuk** — basic auth dan User-Agent divalidasi sebelum dipakai
- **`TOKEN_ENCRYPTION_KEY` tidak terdokumentasi di README** — variabel wajib ini sekarang muncul di tabel Environment Variables dengan keterangan cara generate-nya
- **GitHub Actions menggunakan ref yang salah** — `deploy.yml` dan `pr.yml` menggunakan pinned version tags (`@v4`, `@v7`, dst.) yang tidak konsisten dengan pendekatan proyek. Semua `uses:` sekarang menggunakan mutable branch ref yang sudah diverifikasi via `git ls-remote` (`actions/checkout@main`, `docker/*@master`, `appleboy/*@master`, `oven-sh/setup-bun@main`)
- **`token-crypto.ts` baca `process.env.TOKEN_ENCRYPTION_KEY` langsung** — sekarang baca dari `config.security.tokenEncryptionKey` sesuai aturan CONTRIBUTING
- **`logger.ts` baca `process.env.NODE_ENV` langsung** — sekarang baca dari `config.env` sesuai aturan CONTRIBUTING
- **`docker-compose.yml` bergantung pada `yura-network` tanpa dokumentasi** — panduan `docker network create yura-network` ditambahkan ke README bagian Self-Hosting

### Added

- **Petit Planet support** — daily check-in via HoYoLAB (`act_id=e202611201450041`, `biz=hyg_global`, `x-rpc-signgame=hyg`), opsi game di `/setup-hoyolab` & `/status`, dan redeem code via endpoint `hyg-sdk-os.hoyoverse.com` (dengan deteksi risk/CAPTCHA)
- `/setup-hoyolab-games` — ubah daftar game tanpa memasukkan cookie ulang; menu menampilkan pilihan saat ini sebagai default
- `bun run migrate:hoyolab-games` — migrasi opsional untuk mengaktifkan keenam game pada user lama
- **Auto-skip game tanpa akun** — flag game dimatikan permanen saat `getGameAccounts` kosong atau respons HoYoLAB mengandung "Character info not found"; user dapat mengaktifkan lagi lewat `/setup-hoyolab-games`
- **Silver Palace redeem support** — service Elementa terpisah, `/setup-silverpalace`, `/redeem manual silverpalace <code>`; endpoint/parameter diverifikasi di issue #36 dan berhasil dites live
- Dokumentasi Silver Palace di README — cara ambil kredensial dari Network payload, format `roleId:worldId`, dan penegasan bahwa kode HoYoLAB tidak berlaku
- `/choice` dan prefix `!choice` / `!pilih` — pilih satu opsi secara acak dari daftar (maks 10 opsi slash; prefix memakai koma, tersedia juga di DM)
- `/embed-settings color` & `color-reset` — kustomisasi warna embed via **ColorPicker** modal (discord.js 14.29.0)
- Update dependensi ke versi terbaru (`discord.js` 14.29.0, `typescript` 7.1.2, `oxlint` 1.99.0, `mongoose` 9.13.6, dll.) dan hapus `@types/node-cron` yang sudah deprecated
- `CR_ETP_RT` — konfigurasi cookie `etp_rt` untuk auth Crunchyroll account-scoped
- `src/services/crunchyroll-auth.ts` + test — builder request `etp_rt_cookie` dan `maskCredential()`
- `config.env` — centralize `NODE_ENV` ke `src/config.ts`
- `src/test-setup.ts` — preload file untuk test runner (set env vars sebelum config.ts dievaluasi)
- `src/utils/token-crypto.test.ts` — unit tests untuk enkripsi/dekripsi token (round-trip, format, IV randomness, backward compat)
- Script `test` di `package.json`: `bun test --preload ./src/test-setup.ts`
- `src/utils/time.test.ts`, `src/utils/cooldown.test.ts`, `src/utils/stats.test.ts`, `src/utils/error-handler.test.ts`, `src/services/hoyolab.test.ts`, `src/constants/games.test.ts`, `src/constants/hoyolab.test.ts` — 164 unit test baru menutup coverage utils inti, HoyolabService, dan integritas config game
- `.githooks/pre-commit` dan `.githooks/pre-push` — git hooks lokal (format+lint+test di commit; format:check+lint+tsc+test mirror CI di push), aktif otomatis lewat `postinstall`

### Removed

- `ecosystem.config.cjs` — file PM2 legacy yang sudah tidak dipakai sejak migrasi ke Docker; dihapus untuk menghindari kebingungan kontributor baru

- Inkonsistensi default `CLAIM_HOUR`: sekarang konsisten `0` di `config.ts` dan `.env.example`
- Validasi range `CLAIM_HOUR` (0–23) dan `CLAIM_MINUTE` (0–59) — nilai di luar range fallback ke `0`
- Pesan konfirmasi setup Hoyolab kini menampilkan waktu claim dinamis sesuai config, bukan hardcode `00:00 UTC+8`
- `scheduler.ts`: ganti semua `console.log`/`console.error` dengan `logger` (pino)
- `u2-feed-scheduler.ts`: ganti semua `console.*` dengan `logger`, baca URL dari `config` bukan `process.env` langsung
- `crunchyroll.ts`: baca `CR_EMAIL`/`CR_PASSWORD` dari `config.crunchyroll` bukan `process.env` langsung
- `languages.ts`: hapus duplikasi `cleanOverrides` yang identik dengan `LANG_MAP`, ganti `console.error` dengan `logger`
- `hoyolab-select.ts`: hapus duplikasi `formatGameName()` — gunakan `getGameDisplayName()` dari `constants/games`
- `amenzb.ts`: baca `AMENZB_API_KEY` dari `config.amenzb` bukan `process.env` langsung

### Added

- `LICENSE` file (MIT)
- `CONTRIBUTING.md` — panduan setup local dev dan alur PR
- `SECURITY.md` — cara melaporkan kerentanan dan best practices self-hosting
- `CHANGELOG.md` — file ini
- `docker-compose.dev.yml` — setup development lokal dengan MongoDB
- Semua env var (`CR_EMAIL`, `CR_PASSWORD`, `U2_RSS_URL`, `AMENZB_API_KEY`) sekarang terdokumentasi di `README.md`
- Semua 22 slash commands terdokumentasi di `README.md`

### Removed

- `CR_EMAIL` / `CR_PASSWORD` — password grant sudah tidak diterima Crunchyroll; hapus dari config, env, docs, dan deploy secret
- `test-amenzb.ts` (root) — file debug dengan API key hardcoded
- `src/test-u2-feed.ts` — file debug yang tertinggal di source produksi
- Debug scratch `test-*.ts` — tidak lagi dipakai; env `CR_ETP_RT` sekarang justru menjadi jalur auth utama dan perlu didokumentasikan

### Security

- `test-amenzb.ts` mengandung API key hardcoded (`AMENZB_API_KEY`) — file dihapus dan pattern `test-*.ts` ditambahkan ke `.gitignore`
- Centralisasi semua env var ke `src/config.ts` untuk mencegah `process.env` tersebar di seluruh codebase

---

## [Sebelum changelog ini]

Riwayat commit tersedia di [GitHub](https://github.com/yuramedia/autoclaim-bot/commits/main).
