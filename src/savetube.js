/**
 * savetube.js — Client untuk API savetube.io
 *
 * Alur API (dibedah dari web savetube.io):
 *   1. POST https://savetube.io/api/ajaxSearch  (form-urlencoded: q=<url>&lang=<lang>)
 *      -> response JSON: { status: "ok", data: "<html berisi data video & link>" }
 *   2. HTML di `data` diparse jadi object terstruktur di sini.
 *
 * Zero dependency: pakai fetch bawaan Node (>=18) + regex parser kecil.
 */

const BASE_URL = "https://savetube.io";
const SEARCH_ENDPOINT = `${BASE_URL}/api/ajaxSearch`;

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
  "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
  "X-Requested-With": "XMLHttpRequest",
  Referer: `${BASE_URL}/en/home`,
  Origin: BASE_URL,
};

/** Pola URL TikTok/Douyin yang diterima savetube.io */
const URL_PATTERN =
  /^(https?:\/\/)?(www\.|m\.|vt\.|vm\.)?(tiktok\.com|douyin\.com|iesdouyin\.com)\/\S+/i;

/** Ekstrak semua atribut dari tag HTML jadi object */
function parseAttrs(tagHtml) {
  const attrs = {};
  for (const m of tagHtml.matchAll(/([a-zA-Z-]+)="([^"]*)"/g)) {
    attrs[m[1].toLowerCase()] = m[2];
  }
  return attrs;
}

/** Buang tag HTML, decode entity umum, rapikan whitespace */
function stripHtml(html) {
  return html
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) =>
      String.fromCodePoint(parseInt(hex, 16))
    )
    .replace(/\s+/g, " ")
    .trim();
}

/** Decode HTML entity &amp; -> & (URL hasil parse sering masih ter-escape) */
function decodeAmp(text) {
  return String(text).replace(/&amp;/g, "&");
}

/**
 * Parse HTML hasil ajaxSearch jadi data terstruktur.
 * @param {string} html
 * @returns {{ title: string, thumbnail: string|null, links: Array<{label: string, type: string, quality: string, url: string}> }}
 */
function parseResultHtml(html) {
  const result = { title: "", thumbnail: null, links: [] };

  const thumb = html.match(/<img src="([^"]+)"/);
  if (thumb) result.thumbnail = decodeAmp(thumb[1]);

  // Setiap tombol download: <a ... href="...">Download MP4 HD</a> dst.
  for (const m of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)) {
    const attrs = parseAttrs(m[1]);
    const label = stripHtml(m[2]);
    if (!attrs.href || !label) continue;
    if (!/^download\s/i.test(label)) continue; // abaikan link navigasi
    // "Download more videos" adalah tombol navigasi, href-nya relatif
    if (!attrs.href.startsWith("http")) continue;

    // "Download MP4 [1]" -> { type: "mp4", quality: "[1]" }
    // "Download MP4 HD"  -> { type: "mp4", quality: "hd" }
    // "Download MP3"     -> { type: "mp3", quality: "" }
    const parts = label.replace(/^download\s+/i, "").split(/\s+/);
    const type = (parts[0] || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const quality = parts.slice(1).join(" ").toLowerCase();

    result.links.push({
      label,
      type: type || "unknown",
      quality: quality || "default",
      url: decodeAmp(attrs.href),
    });
  }

  const title = html.match(/<h3>([\s\S]*?)<\/h3>/);
  if (title) result.title = stripHtml(title[1]);

  return result;
}

/**
 * Scrape satu video.
 * @param {string} videoUrl URL TikTok/Douyin
 * @param {{ lang?: string }} [opts]
 * @returns {Promise<{ source: string, query: string, title: string, thumbnail: string|null, links: Array<object>, scrapedAt: string }>}
 */
export async function scrape(videoUrl, opts = {}) {
  const lang = opts.lang ?? "en";

  if (!URL_PATTERN.test(videoUrl.trim())) {
    throw new Error(
      `URL tidak didukung savetube.io: "${videoUrl}". ` +
        "Gunakan link TikTok atau Douyin."
    );
  }

  const res = await fetch(SEARCH_ENDPOINT, {
    method: "POST",
    headers: HEADERS,
    body: new URLSearchParams({ q: videoUrl.trim(), lang }).toString(),
  });

  if (!res.ok) {
    throw new Error(`ajaxSearch HTTP ${res.status} ${res.statusText}`);
  }

  const json = await res.json();

  if (json.status !== "ok" || !json.data) {
    const msg = typeof json.msg === "string" ? stripHtml(json.msg) : "tidak ada data";
    throw new Error(`API menolak request (status=${json.status}): ${msg}`);
  }

  const parsed = parseResultHtml(json.data);

  return {
    source: BASE_URL,
    query: videoUrl.trim(),
    title: parsed.title,
    thumbnail: parsed.thumbnail,
    links: parsed.links,
    scrapedAt: new Date().toISOString(),
  };
}

/**
 * Scrape banyak video sekaligus. Error per item dikumpulkan, tidak menghentikan batch.
 * @param {string[]} urls
 * @returns {Promise<Array<{ ok: true, data: object } | { ok: false, url: string, error: string }>>}
 */
export async function scrapeMany(urls, opts = {}) {
  const results = [];
  for (const url of urls) {
    try {
      results.push({ ok: true, data: await scrape(url, opts) });
    } catch (err) {
      results.push({ ok: false, url, error: err.message });
    }
  }
  return results;
}

/**
 * Simpan hasil scrape ke file JSON.
 * @param {object|array} data
 * @param {string} path
 */
export async function saveJson(data, path) {
  const { writeFile } = await import("node:fs/promises");
  await writeFile(path, JSON.stringify(data, null, 2) + "\n", "utf8");
}

/**
 * Simpan hasil scrape ke file CSV (satu baris per link download).
 * @param {object|array} data  Hasil scrape() atau hasil scrapeMany()
 * @param {string} path
 */
export async function saveCsv(data, path) {
  const { writeFile } = await import("node:fs/promises");
  const items = Array.isArray(data)
    ? data.flatMap((d) => (d.ok ? [d.data] : []))
    : [data];

  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = ["query,title,type,quality,url,scraped_at"];
  for (const item of items) {
    for (const link of item.links ?? []) {
      rows.push(
        [item.query, item.title, link.type, link.quality, link.url, item.scrapedAt]
          .map(esc)
          .join(",")
      );
    }
  }
  await writeFile(path, rows.join("\n") + "\n", "utf8");
}
