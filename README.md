# scraper

Scraper multi-provider untuk mengambil data video (judul, thumbnail) dan link
download:

| Provider | Web | Mendukung |
|---|---|---|
| `tiktokio` | [tiktokio.com](https://tiktokio.com) | TikTok (with/without watermark, HD, MP3) |
| `savetube` | [savetube.io](https://savetube.io) | TikTok & Douyin (MP4, MP4 HD, MP3) |
| `snapinsta` | [snapinsta.to](https://snapinsta.to/en46) | Instagram post/reel (foto semua ukuran, video) |
| `savetubeco` | [savetube.co](https://savetube.co) | YouTube watch/shorts/youtu.be (MP4, MP3, thumbnail) |
| `spotify` | [open.spotify.com](https://open.spotify.com) | Metadata & search (judul, artis, cover, **preview 30s** — tanpa download full-track) |
| `instadlp` | [instadlp.com](https://instadlp.com) | Instagram post/reel/carousel (video, foto, metadata lengkap, tanpa browser) |

**Zero dependency** untuk provider TikTok/Douyin. Provider `snapinsta` &
`savetubeco` butuh `playwright-core` (sudah di `dependencies`) + binary Chromium:

```bash
npx playwright install chromium
# atau arahkan manual: export SNAPINSTA_CHROME_PATH=/path/ke/chrome
```

> Catatan: gunakan sesuai kebutuhan pribadi dan hormati ToS serta hak cipta
> dari platform dan pemilik konten. Proyek ini hanya untuk tujuan edukasi.

## Cara pakai

```bash
# satu URL (provider dipilih otomatis dari URL nya)
node src/cli.js "https://www.tiktok.com/@user/video/123456"

# banyak URL + simpan JSON dan CSV (bisa campur provider)
node src/cli.js "url1" "url2" --json hasil.json --csv hasil.csv

# baca daftar URL dari file (satu URL per baris, # = komentar)
node src/cli.js --file daftar-url.txt --json hasil.json

# paksa provider tertentu
node src/cli.js "url" --provider savetube
```

Auto-routing: `tiktok.com` -> tiktokio, `instagram.com` -> instadlp
(fallback: snapinsta), `youtube.com`/`youtu.be` -> savetubeco,
`douyin.com` -> savetube, `open.spotify.com` -> spotify.

## Spotify: metadata & search (tanpa download full-track)

Audio Spotify di-DRM dan berhak cipta, jadi provider ini HANYA menyediakan
data publik: metadata (judul, artis, album, rilis), cover art, dan link
**preview MP3 30 detik** yang Spotify sediakan secara resmi.

```bash
# cari lagu/album/artist/playlist
node src/cli.js --search "rick astley" --limit 10

# baca inbox temporary generator.email
node src/cli.js --mail "nama@somoj.com"

# metadata + preview + cover satu URL
node src/cli.js "https://open.spotify.com/track/4PTG3Z6ehGkBFwjybzWkR8"
node src/cli.js "https://open.spotify.com/album/6eUW0wxWtzkFdaEFsTJto6"  # album: preview semua track
```

Contoh output:

```json
{
  "source": "https://savetube.io",
  "query": "https://www.tiktok.com/@user/video/123456",
  "title": "judul video",
  "thumbnail": "https://p19-common-sign.tiktokcdn-us.com/...",
  "links": [
    { "label": "Download MP4 HD", "type": "mp4", "quality": "hd", "url": "https://dl.snapcdn.app/get?token=..." },
    { "label": "Download MP3", "type": "mp3", "quality": "default", "url": "https://dl.snapcdn.app/get?token=..." }
  ],
  "scrapedAt": "2026-12-21T10:00:00.000Z"
}
```

## Dipakai sebagai module

```js
import * as tiktokio from "./src/tiktokio.js";
import * as savetube from "./src/savetube.js";
import { scrapeMany, saveJson, saveCsv } from "./src/util.js";

const data = await tiktokio.scrape("https://www.tiktok.com/@user/video/123456");
console.log(data.links);

// batch (error per item tidak menghentikan batch)
const results = await scrapeMany(savetube.scrape, ["url1", "url2"], { lang: "en" });
await saveJson(results, "hasil.json");
await saveCsv(results, "hasil.csv");
```

## Cara kerja

### tiktokio.com

1. `POST https://tiktokio.com/api-tik/html` dengan JSON `{ "vid": "<url>", "prefix": "tiktokio.com" }`
2. Respons text/html berisi judul, thumbnail, dan tombol download
3. HTML diparse jadi data terstruktur (link dipetakan: no-watermark, no-watermark-hd, watermark, mp3)

### savetube.io

1. `POST https://savetube.io/api/ajaxSearch` dengan form `q=<url_video>&lang=<lang>`
2. Respons JSON `{ status: "ok", data: "<html>" }`
3. HTML di `data` diparse jadi judul, thumbnail, dan daftar link download

### snapinsta.to

Situs ini dilindungi Cloudflare challenge, jadi dipakai browser headless
(Playwright + Chromium):

1. Buka `https://snapinsta.to/en46`, tunggu challenge selesai
2. `POST /api/userverify` (form `url=<ig_url>`) -> JWT `cftoken` (umur ~5 menit)
3. `POST /api/ajaxSearch` (form `q&t=media&v=v2&lang=en&cftoken=<JWT>`) -> JSON
   berisi JavaScript ter-obfuscate (packer base-N)
4. Packer di-decode **murni tanpa eval** (`unpackPacker`), hasil nya HTML
   download links yang diparse jadi data terstruktur

### savetube.co (YouTube)

Semua request CDN ditolak bila dikirim di luar browser (server memvalidasi
fingerprint klien), jadi dijalankan dari dalam halaman browser headless:

1. `GET https://media.savetube.vip/api/random-cdn` -> server CDN rotasi
2. `POST https://{cdn}/v2/info` (JSON `{ url }`) -> payload **terenkripsi**:
   base64 -> 16 byte pertama = IV, sisanya AES-128-CBC. Key hex hasil bedah
   chunk JS web nya. Hasil decrypt: metadata + daftar format + `key`
3. Format yang url-nya belum diisi (mis. MP3) diambil lewat
   `POST https://{cdn}/download` (JSON `{ downloadType, quality, key }`)

### open.spotify.com

1. Metadata: `GET https://open.spotify.com/embed/{type}/{id}` -> parse
   `__NEXT_DATA__` -> entity (judul, artis, rilis, `audioPreview` 30s, cover)
2. Search: halaman `open.spotify.com/search/{query}` di-render client-side,
   jadi dibuka di Chromium headless dan hasil di-ekstrak dari DOM
3. Token API anonim Spotify diblokir Spotify sendiri untuk pihak ketiga
   (Developer Terms), jadi tidak digunakan — dan tidak perlu

## Struktur proyek

```
savetube-scraper/
├── package.json        # metadata, script npm start / npm run scrape
├── README.md
├── .gitignore
└── src/
    ├── util.js         # utilitas bersama (parser, batch, retry, simpan JSON/CSV)
    ├── browser.js      # browser headless (Playwright) untuk situs anti-bot
    ├── tiktokio.js     # provider tiktokio.com
    ├── savetube.js     # provider savetube.io (TikTok/Douyin)
    ├── snapinsta.js    # provider snapinsta.to (Instagram)
    ├── savetubeco.js   # provider savetube.co (YouTube)
    ├── instadlp.js     # provider instadlp.com (Instagram, tanpa browser)
    ├── spotify.js      # provider open.spotify.com (metadata, search, preview 30s)
    ├── genmail.js      # provider generator.email (pembaca inbox temporary)
    ├── providers.js    # registry provider + auto-routing (dipakai CLI & web)
    └── cli.js          # command line interface (auto-routing provider)
└── web/                # Scraper Hub — Next.js + Tailwind (landing + dashboard)
    ├── app/page.js             # landing
    ├── app/dashboard/page.js   # dashboard scrape interaktif
    └── app/api/scrape/route.js # API: POST {url, provider} -> hasil scrape
```

## Web: Scraper Hub

Landing page + dashboard untuk menjalankan scraper dari browser.

```bash
cd web
npm install
npm run dev        # buka http://localhost:3000
```

- `POST /api/scrape` dengan JSON `{ "url": "...", "provider": "auto" }` →
  hasil scrape (memakai module `src/` yang sama dengan CLI)
- Dashboard: paste URL, pilih provider, lihat hasil + link download,
  riwayat tersimpan lokal di browser
- Design: Dark Mode (OLED) — terminal gelap + aksen hijau, Fira Code/Fira Sans
  (design system dari UI UX Pro Max)

### Deploy ke Vercel

1. Push repo ini ke GitHub (sudah), lalu di [vercel.com](https://vercel.com)
   → Add New Project → pilih repo `codeku-hammxd`
2. **Root Directory** set ke `web` (biarkan framework preset "Next.js")
3. Environment Variables tambahkan `SCRAPER_DISABLE_BROWSER` = `1`
   (Chromium tidak bisa jalan di serverless — provider fetch tetap normal)
4. Deploy. Provider fetch-based (tiktokio, instadlp, savetube, spotify
   metadata) berfungsi; provider browser hanya jalan saat dev lokal

## Lisensi

MIT
