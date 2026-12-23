/**
 * Name: X (Twitter) Downloader
 * Creator: HammXD
 * Base: fxtwitter(.)com
 * Code: https://codeku.hammxd.my.id/snippet/x-downloader
 * Saluran: https://whatsapp.com/channel/0029Vb8RLk6Bqbr1Wopspu3N
 * Note: error fix sendiri
 *
 * Media via API publik FixTweet (api.fxtwitter.com).
 */

import { scrapeMany } from "./util.js";

const API = "https://api.fxtwitter.com/status";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0.0.0";

/** URL status X/Twitter: x.com, twitter.com, mobile, dan shortcut */
const URL_PATTERN =
  /^(https?:\/\/)?((www|m|mobile)\.)?(x|twitter)\.com\/[A-Za-z0-9_]{1,20}\/status(?:es)?\/(\d+)/i;

/** Provider ini bisa menangani URL status X/Twitter */
export function canHandle(input) {
  return URL_PATTERN.test(input.trim());
}

/** Nama provider */
export const providerName = "xdownloader";

/** Ambil tweet id dari URL */
function tweetId(input) {
  const m = input.trim().match(URL_PATTERN);
  if (!m) throw new Error(`bukan URL status X/Twitter: "${input}"`);
  return m[5];
}

/** Label kualitas dari URL variant (path memuat resolusi, mis. /1280x720/) */
function qualityFromUrl(url) {
  const m = url.match(/\/(\d{3,4})x(\d{3,4})\//);
  if (m) return `${m[2]}p`;
  return null;
}

/**
 * Scrape satu status X: teks, author, tanggal, dan semua media
 * (video multi-kualitas + foto). GIF dikirim sebagai video mp4.
 * @param {string} input URL status
 */
export async function scrape(input) {
  const id = tweetId(input);

  const res = await fetch(`${API}/${id}`, {
    headers: { "User-Agent": UA, Accept: "application/json" },
  });
  const json = await res.json().catch(() => null);

  if (res.status === 404 || json?.code === 404 || json?.tweet?.error) {
    throw new Error(`status ${id} tidak ditemukan atau dihapus`);
  }
  if (!res.ok || !json?.tweet) {
    throw new Error(`fxtwitter HTTP ${res.status}`);
  }

  const t = json.tweet;
  const links = [];
  const seen = new Set();

  for (const v of t.media?.videos ?? []) {
    const variants = (v.variants ?? [])
      .filter((x) => x.url && /\/vid\//.test(x.url))
      .sort((a, b) => (b.bitrate ?? 0) - (a.bitrate ?? 0));
    for (const variant of variants) {
      const q = qualityFromUrl(variant.url) ?? "default";
      if (seen.has(variant.url)) continue;
      seen.add(variant.url);
      links.push({
        label: `Download ${q}`,
        type: "video",
        quality: q,
        url: variant.url,
      });
    }
    // playlist HLS (opsional, untuk player yang mendukung m3u8)
    const hls = (v.variants ?? []).find((x) => /\/pl\//.test(x.url));
    if (hls && !seen.has(hls.url)) {
      seen.add(hls.url);
      links.push({
        label: "Stream (m3u8)",
        type: "video",
        quality: "hls",
        url: hls.url,
      });
    }
  }

  for (const p of t.media?.photos ?? []) {
    if (seen.has(p.url)) continue;
    seen.add(p.url);
    links.push({
      label: "Download Foto",
      type: "photo",
      quality: p.width && p.height ? `${p.width}x${p.height}` : "default",
      url: p.url,
    });
  }

  if (links.length === 0) {
    throw new Error("status ini tidak memiliki media (video/foto)");
  }

  return {
    provider: providerName,
    source: "https://api.fxtwitter.com",
    query: input.trim(),
    tweetId: id,
    tweetUrl: t.url ?? `https://x.com/i/status/${id}`,
    author: {
      name: t.author?.name ?? null,
      username: t.author?.screen_name ?? null,
      followers: t.author?.followers ?? null,
    },
    text: t.text ?? "",
    createdAt: t.created_at ?? null,
    replies: t.replies ?? null,
    retweets: t.retweets ?? null,
    likes: t.likes ?? null,
    links,
    scrapedAt: new Date().toISOString(),
  };
}

/** Scrape banyak status sekaligus. Error per item dikumpulkan. */
export const scrapeManyX = (urls) => scrapeMany(scrape, urls);
