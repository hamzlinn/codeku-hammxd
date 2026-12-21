/**
 * tiktokio.js — Client untuk API tiktokio.com
 *
 * Alur API (dibedah dari https://tiktokio.com/api-tik/app):
 *   POST https://tiktokio.com/api-tik/html
 *   Content-Type: application/json
 *   body: { "vid": "<url video tiktok>", "prefix": "tiktokio.com" }
 *   -> response text/html berisi judul, thumbnail, dan link download.
 *
 * Endpoint /api-tik/profile/html (per akun) saat ini mengembalikan 404,
 * jadi belum didukung di sini.
 */

import { stripHtml, decodeAmp, parseAttrs, scrapeMany, withRateLimitRetry } from "./util.js";

const BASE_URL = "https://tiktokio.com";
const HTML_ENDPOINT = `${BASE_URL}/api-tik/html`;
const PREFIX = "tiktokio.com";

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
  "Content-Type": "application/json",
  Referer: `${BASE_URL}/`,
  Origin: BASE_URL,
};

/** URL TikTok (termasuk vt./vm. shortlink) */
const URL_PATTERN =
  /^(https?:\/\/)?(www\.|m\.|vt\.|vm\.)?tiktok\.com\/\S+/i;

/** Provider ini bisa menangani URL apa? */
export function canHandle(url) {
  return URL_PATTERN.test(url.trim());
}

/** Nama provider */
export const providerName = "tiktokio";

/**
 * Petakan label tombol jadi type + quality yang rapi:
 *   "Download without watermark"      -> mp4, no-watermark
 *   "Download without watermark (HD)" -> mp4, no-watermark-hd
 *   "Download watermark"              -> mp4, watermark
 *   "Download Mp3"                    -> mp3, default
 */
function mapLink(label) {
  const l = label.toLowerCase();
  const type = l.includes("mp3") ? "mp3" : "mp4";
  let quality = "default";
  if (type === "mp4") {
    if (l.includes("hd")) quality = "no-watermark-hd";
    else if (l.includes("without watermark")) quality = "no-watermark";
    else if (l.includes("watermark")) quality = "watermark";
  }
  return { type, quality };
}

/** Parse HTML hasil /api-tik/html jadi data terstruktur */
export function parseResultHtml(html) {
  const result = { title: "", thumbnail: null, links: [] };

  const thumb = html.match(/<img[^>]*src="([^"]+)"/);
  if (thumb) result.thumbnail = decodeAmp(thumb[1]);

  for (const m of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)) {
    const attrs = parseAttrs(m[1]);
    const label = stripHtml(m[2]);
    if (!attrs.href || !label) continue;
    if (!/^download/i.test(label)) continue;

    const { type, quality } = mapLink(label);
    result.links.push({
      label,
      type,
      quality,
      url: decodeAmp(attrs.href),
    });
  }

  const title = html.match(/<h3[^>]*>([\s\S]*?)<\/h3>/);
  if (title) result.title = stripHtml(title[1]);

  return result;
}

/**
 * Scrape satu video TikTok lewat tiktokio.com.
 * @param {string} videoUrl
 * @returns {Promise<{ provider: string, source: string, query: string, title: string, thumbnail: string|null, links: Array<object>, scrapedAt: string }>}
 */
export async function scrape(videoUrl) {
  if (!canHandle(videoUrl)) {
    throw new Error(
      `tiktokio.com hanya mendukung URL TikTok, diterima: "${videoUrl}"`
    );
  }

  const res = await fetch(HTML_ENDPOINT, {
    method: "POST",
    headers: HEADERS,
    body: JSON.stringify({ vid: videoUrl.trim(), prefix: PREFIX }),
  });

  if (!res.ok) {
    throw new Error(`/api-tik/html HTTP ${res.status} ${res.statusText}`);
  }

  const html = await res.text();
  if (html.includes("tk-error") || !html.trim()) {
    const msg = stripHtml(html).slice(0, 120) || "respon kosong";
    throw new Error(`tiktokio menolak request: ${msg}`);
  }

  const parsed = parseResultHtml(html);
  if (parsed.links.length === 0) {
    throw new Error("tidak ada link download di respon tiktokio");
  }

  return {
    provider: providerName,
    source: BASE_URL,
    query: videoUrl.trim(),
    title: parsed.title,
    thumbnail: parsed.thumbnail,
    links: parsed.links,
    scrapedAt: new Date().toISOString(),
  };
}

/**
 * Scrape banyak video sekaligus. Error per item dikumpulkan.
 * Otomatis ada jeda antar request + retry saat kena rate limit.
 */
export const scrapeManyTiktokio = (urls) =>
  scrapeMany(withRateLimitRetry(scrape), urls);
