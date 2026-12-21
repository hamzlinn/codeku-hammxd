# savetube-scraper

Scraper untuk mengambil data video (judul, thumbnail) dan link download dari
[savetube.io](https://savetube.io) — downloader TikTok/Douyin.

**Zero dependency** — hanya butuh Node.js >= 18 (pakai `fetch` bawaan).

> Catatan: gunakan sesuai kebutuhan pribadi dan hormati ToS serta hak cipta
> dari platform dan pemilik konten. Proyek ini hanya untuk tujuan edukasi.

## Cara pakai

```bash
# satu URL, tampilkan hasil di terminal
node src/cli.js "https://www.tiktok.com/@user/video/123456"

# banyak URL + simpan JSON dan CSV
node src/cli.js "url1" "url2" --json hasil.json --csv hasil.csv

# baca daftar URL dari file (satu URL per baris, # = komentar)
node src/cli.js --file daftar-url.txt --json hasil.json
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
import { scrape, scrapeMany, saveJson, saveCsv } from "./src/savetube.js";

const data = await scrape("https://www.tiktok.com/@user/video/123456");
console.log(data.links);

// batch (error per item tidak menghentikan batch)
const results = await scrapeMany(["url1", "url2"]);
await saveJson(results, "hasil.json");
await saveCsv(results, "hasil.csv");
```

## Cara kerja

Alur dibedah dari web savetube.io:

1. `POST https://savetube.io/api/ajaxSearch` dengan form `q=<url_video>&lang=<lang>`
2. Respons JSON `{ status: "ok", data: "<html>" }`
3. HTML di `data` diparse (regex parser kecil) jadi judul, thumbnail, dan daftar link download

## Struktur proyek

```
savetube-scraper/
├── package.json        # metadata, script npm start / npm run scrape
├── README.md
├── .gitignore
└── src/
    ├── savetube.js     # client API + parser + util simpan JSON/CSV
    └── cli.js          # command line interface
```

## Lisensi

MIT
