/**
 * instadlp.js — Provider untuk instadlp.com (downloader Instagram).
 *
 * Alur API (dibedah dari /static/site.js):
 *   1. GET https://instadlp.com/api/info?url=<ig_url>
 *      -> JSON: metadata lengkap (title, caption, uploader, likes, comments,
 *         duration, thumbnail) + daftar items (carousel/video/foto)
 *      -> items[].url biasanya kosong
 *   2. GET https://instadlp.com/api/download?url=<ig_url>&index=<n>
 *      -> HTML berisi <a href="..."> dengan link CDN Instagram langsung
 *
 * Plain fetch, tanpa browser. Note: story tidak didukung situs nya
 * (butuh login Instagram).
 */

import { stripHtml, decodeAmp, scrapeMany } from "./util.js";

const BASE_URL = "https://instadlp.com";

const URL_PATTERN =
  /^(https?:\/\/)?(www\.)?(instagram\.com|instagr\.am)\/\S+/i;

/** Provider ini bisa menangani URL apa? */
export function canHandle(url) {
  return URL_PATTERN.test(url.trim());
}

/** Nama provider */
export const providerName = "instadlp";

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
  Accept: "application/json, text/plain, */*",
  Referer: `${BASE_URL}/`,
};

/** GET /api/info untuk satu URL Instagram */
async function fetchInfo(videoUrl) {
  const res = await fetch(
    `${BASE_URL}/api/info?url=${encodeURIComponent(videoUrl.trim())}`,
    { headers: HEADERS }
  );
  if (!res.ok) throw new Error(`/api/info HTTP ${res.status}`);
  return res.json();
}

/**
 * Verifikasi link /api/download untuk satu item.
 * Endpoint ini adalah link download itu sendiri (web asli nya langsung
 * stream file dari sini), jadi cukup cek respons nya valid:
 *   - content-type video/image  -> OK, pakai URL endpoint sebagai link
 *   - content-type html         -> ambil URL CDN dari <a href>
 *   - content-type json         -> error dari server
 * Memakai Range: bytes=0-0 supaya tidak mengunduh seluruh file hanya
 * untuk verifikasi.
 * @returns {Promise<{url: string, kind: 'endpoint'|'cdn'}>}
 */
async function resolveDownloadUrl(videoUrl, index) {
  const endpoint =
    `${BASE_URL}/api/download?url=${encodeURIComponent(videoUrl.trim())}&index=${index}`;

  const res = await fetch(endpoint, {
    headers: { ...HEADERS, Accept: "*/*", Range: "bytes=0-0" },
  });

  const type = (res.headers.get("Content-Type") ?? "").toLowerCase();
  // buang body secepatnya supaya koneksi tidak menggantung
  await res.arrayBuffer().catch(() => {});

  if (type.includes("json")) {
    throw new Error(`instadlp menolak download (index ${index})`);
  }
  if (type.startsWith("video/") || type.startsWith("image/") || type.includes("octet-stream")) {
    return { url: endpoint, kind: "endpoint" };
  }
  if (type.includes("html")) {
    // beberapa kasus mengembalikan halaman berisi link CDN langsung
    const res2 = await fetch(endpoint, { headers: { ...HEADERS, Accept: "application/json" } });
    const html = await res2.text();
    const m = html.match(/<a[^>]*href="([^"]+)"/);
    if (m) return { url: decodeAmp(m[1]), kind: "cdn" };
  }
  throw new Error(`tipe respon tidak dikenal (${type || "kosong"}) dari /api/download`);
}

/** Kind dari API -> type yang konsisten */
function mapKind(kind) {
  const k = (kind ?? "").toLowerCase();
  if (k === "video") return "video";
  if (k === "image" || k === "photo") return "photo";
  return k || "unknown";
}

/**
 * Scrape satu post/reel Instagram lewat instadlp.com.
 * @param {string} videoUrl URL instagram.com / instagr.am
 * @returns {Promise<{ provider, source, query, title, thumbnail, uploader, stats, duration, links, scrapedAt }>}
 */
export async function scrape(videoUrl) {
  if (!canHandle(videoUrl)) {
    throw new Error(`instadlp.com hanya mendukung URL Instagram: "${videoUrl}"`);
  }

  const json = await fetchInfo(videoUrl);
  const data = json?.data ?? json;

  if (!data || data.error || !Array.isArray(data.items) || data.items.length === 0) {
    throw new Error(
      `instadlp menolak request: ${String(data?.error ?? json?.message ?? "tidak ada item").slice(0, 120)}`
    );
  }

  const links = [];
  const seen = new Set();
  for (const item of data.items) {
    const type = mapKind(item.kind);
    const quality =
      item.width && item.height ? `${item.width}x${item.height}` : "default";

    let url = item.url ? decodeAmp(item.url) : null;
    if (!url) {
      url = (await resolveDownloadUrl(videoUrl, item.index ?? 0)).url;
    }

    if (url && !seen.has(url)) {
      seen.add(url);
      const idx = data.items.length > 1 ? ` #${(item.index ?? 0) + 1}` : "";
      links.push({
        label: `Download ${type}${idx}`,
        type,
        quality,
        url,
      });
    }

    if (item.thumbnail && !seen.has(item.thumbnail)) {
      seen.add(item.thumbnail);
      links.push({
        label: `Thumbnail${data.items.length > 1 ? ` #${(item.index ?? 0) + 1}` : ""}`,
        type: "image",
        quality: "default",
        url: decodeAmp(item.thumbnail),
      });
    }
  }

  if (links.filter((l) => l.type !== "image").length === 0) {
    throw new Error("tidak ada link download di respon instadlp");
  }

  return {
    provider: providerName,
    source: BASE_URL,
    query: videoUrl.trim(),
    title: stripHtml(data.title ?? data.caption ?? ""),
    thumbnail: data.thumbnail ? decodeAmp(data.thumbnail) : null,
    uploader: data.uploader ?? null,
    stats: {
      likes: data.likes ?? null,
      comments: data.comments ?? null,
    },
    duration: data.duration_str ?? null,
    links,
    scrapedAt: new Date().toISOString(),
  };
}

/**
 * Scrape banyak video sekaligus. Error per item dikumpulkan.
 */
export const scrapeManyInstadlp = (urls) => scrapeMany(scrape, urls);
