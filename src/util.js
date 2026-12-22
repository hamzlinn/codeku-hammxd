/**
 * Name: Scraper Utilities
 * Creator: HammXD
 * Base: codeku.hammxd.my.id
 * Code: https://github.com/hamzlinn/codeku-hammxd.git
 * Channel: https://whatsapp.com/channel/0029Vb8RLk6Bqbr1Wopspu3N
 * Note: Error fix sendiri
 */

/** Ekstrak semua atribut dari tag HTML jadi object */
export function parseAttrs(tagHtml) {
  const attrs = {};
  for (const m of tagHtml.matchAll(/([a-zA-Z-]+)="([^"]*)"/g)) {
    attrs[m[1].toLowerCase()] = m[2];
  }
  return attrs;
}

/** Buang tag HTML, decode entity umum, rapikan whitespace */
export function stripHtml(html) {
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
export function decodeAmp(text) {
  return String(text).replace(/&amp;/g, "&");
}

/**
 * Jalankan scrape() untuk banyak URL sekaligus.
 * Error per item dikumpulkan, tidak menghentikan batch.
 * Ada jeda antar request (delayMs) supaya tidak kena rate limit (HTTP 429).
 * @param {(url: string, opts?: object) => Promise<object>} scrapeFn
 * @param {string[]} urls
 * @param {object} opts  diteruskan ke scrapeFn; delayMs & retries dipakai di sini
 * @returns {Promise<Array<{ ok: true, data: object } | { ok: false, url: string, error: string }>>}
 */
export async function scrapeMany(scrapeFn, urls, opts = {}) {
  const { delayMs = 1500, ...scrapeOpts } = opts;
  const results = [];
  for (const [i, url] of urls.entries()) {
    if (i > 0 && delayMs > 0) await sleep(delayMs);
    try {
      results.push({ ok: true, data: await scrapeFn(url, scrapeOpts) });
    } catch (err) {
      results.push({ ok: false, url, error: err.message });
    }
  }
  return results;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Bungkus scrape() agar retry otomatis saat kena rate limit (HTTP 429).
 * @param {(url: string, opts?: object) => Promise<object>} scrapeFn
 * @param {{ retries?: number, waitMs?: number }} opts
 */
export function withRateLimitRetry(scrapeFn, { retries = 2, waitMs = 8000 } = {}) {
  return async (url, scrapeOpts) => {
    for (let attempt = 0; ; attempt++) {
      try {
        return await scrapeFn(url, scrapeOpts);
      } catch (err) {
        const is429 = /\b429\b|too fast|rate.?limit/i.test(err.message);
        if (!is429 || attempt >= retries) throw err;
        await sleep(waitMs * (attempt + 1)); // backoff makin lama tiap percobaan
      }
    }
  };
}

/**
 * Simpan hasil scrape ke file JSON.
 */
export async function saveJson(data, path) {
  const { writeFile } = await import("node:fs/promises");
  await writeFile(path, JSON.stringify(data, null, 2) + "\n", "utf8");
}

/**
 * Simpan hasil scrape ke file CSV (satu baris per link download).
 */
export async function saveCsv(data, path) {
  const { writeFile } = await import("node:fs/promises");
  const items = Array.isArray(data)
    ? data.flatMap((d) => (d.ok ? [d.data] : []))
    : [data];

  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = ["provider,query,title,type,quality,url,scraped_at"];
  for (const item of items) {
    for (const link of item.links ?? []) {
      rows.push(
        [
          item.provider ?? item.source,
          item.query,
          item.title,
          link.type,
          link.quality,
          link.url,
          item.scrapedAt,
        ]
          .map(esc)
          .join(",")
      );
    }
  }
  await writeFile(path, rows.join("\n") + "\n", "utf8");
}
