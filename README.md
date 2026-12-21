# scraper

Scraper multi-provider untuk mengambil data video (judul, thumbnail) dan link
download:

| Provider | Web | Mendukung |
|---|---|---|
| `tiktokio` | [tiktokio.com](https://tiktokio.com) | TikTok (with/without watermark, HD, MP3) |
| `savetube` | [savetube.io](https://savetube.io) | TikTok & Douyin (MP4, MP4 HD, MP3) |

**Zero dependency** — hanya butuh Node.js >= 18 (pakai `fetch` bawaan).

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

Auto-routing: URL `tiktok.com` -> tiktokio, URL `douyin.com` -> savetube.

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

## Struktur proyek

```
savetube-scraper/
├── package.json        # metadata, script npm start / npm run scrape
├── README.md
├── .gitignore
└── src/
    ├── util.js         # utilitas bersama (parser, batch, simpan JSON/CSV)
    ├── tiktokio.js     # provider tiktokio.com
    ├── savetube.js     # provider savetube.io
    └── cli.js          # command line interface (auto-routing provider)
```

## Lisensi

MIT
