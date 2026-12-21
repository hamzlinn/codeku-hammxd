/**
 * savetubeco.js — Provider untuk savetube.co (downloader YouTube).
 *
 * Alur API (dibedah dari web savetube.co, Next.js):
 *   1. GET  https://media.savetube.vip/api/random-cdn
 *      -> { cdn: "cdnXXX.savetube.vip" }  (server rotasi)
 *   2. POST https://{cdn}/v2/info      (JSON { url })
 *      -> { data: "<base64>" }  TERENKRIPSI:
 *         base64 -> bytes, 16 byte pertama = IV, sisanya ciphertext AES-128-CBC.
 *         Key (hex) di-assemble dari string obfuscate di chunk JS:
 *         "C5D58EF67A" + "7584E4A29F" + "6C35BBC4EB" + "12"
 *      -> hasil decrypt: JSON metadata (title, thumbnail, duration, formats)
 *   3. POST https://{cdn}/download     (JSON { downloadType, quality, key })
 *      -> { data: { downloadUrl } }  untuk format yang url-nya belum diisi
 *         (mis. MP3, kualitas tinggi).
 *
 * Catatan penting: request CDN ditolak kalau dikirim langsung (curl/fetch
 * di luar browser) — server memvalidasi fingerprint klien. Karena itu
 * semua request dijalankan dari DALAM halaman browser headless
 * (page.evaluate) supaya mewarisi TLS/session browser asli.
 */

import { createDecipheriv } from "node:crypto";
import { stripHtml, decodeAmp, scrapeMany } from "./util.js";
import { openPastChallenge } from "./browser.js";

const BASE_URL = "https://savetube.co";

/** Key AES-128-CBC (hex, 32 char = 16 byte) hasil bedah chunk JS savetube.co */
const AES_KEY_HEX = "C5D58EF67A7584E4A29F6C35BBC4EB12";

/** URL YouTube: watch, shorts, youtu.be, embed, m. */
const URL_PATTERN =
  /^(https?:\/\/)?(www\.|m\.|music\.)?(youtube\.com\/(watch|shorts|embed|live)|youtu\.be)\/?\S*/i;

/** Provider ini bisa menangani URL apa? */
export function canHandle(url) {
  return URL_PATTERN.test(url.trim());
}

/** Nama provider */
export const providerName = "savetube-co";

/** Decrypt payload /v2/info: base64 -> [16 byte IV][ciphertext AES-128-CBC] -> JSON */
export function decryptPayload(dataB64) {
  const blob = Buffer.from(dataB64, "base64");
  if (blob.length < 32) throw new Error("payload terlalu pendek untuk didekripsi");
  const iv = blob.subarray(0, 16);
  const ct = blob.subarray(16);
  const decipher = createDecipheriv(
    "aes-128-cbc",
    Buffer.from(AES_KEY_HEX, "hex"),
    iv
  );
  const plain = Buffer.concat([decipher.update(ct), decipher.final()]);
  return JSON.parse(plain.toString("utf8"));
}

/** Kode dijalankan DI DALAM halaman: resolve CDN + POST /v2/info */
async function fetchInfoFromPage(videoUrl) {
  // konstanta harus di-inline: module scope tidak terbawa ke context browser
  const cdnRes = await fetch("https://media.savetube.vip/api/random-cdn").then(
    (r) => r.json()
  );
  if (!cdnRes.cdn) throw new Error("tidak mendapat CDN dari random-cdn");
  const res = await fetch(`https://${cdnRes.cdn}/v2/info`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/plain, */*",
    },
    body: JSON.stringify({ url: videoUrl }),
  });
  return { cdn: cdnRes.cdn, json: await res.json() };
}

/** Kode dijalankan DI DALAM halaman: POST /download untuk format tanpa url */
async function fetchDownloadFromPage({ cdn, downloadType, quality, key }) {
  const res = await fetch(`https://${cdn}/download`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/plain, */*",
    },
    body: JSON.stringify({ downloadType, quality, key }),
  });
  return res.json();
}

/**
 * Scrape satu video YouTube lewat savetube.co.
 * @param {string} videoUrl URL YouTube
 * @returns {Promise<{ provider, source, query, title, thumbnail, duration, links, scrapedAt }>}
 */
export async function scrape(videoUrl) {
  if (!canHandle(videoUrl)) {
    throw new Error(`savetube.co hanya mendukung URL YouTube: "${videoUrl}"`);
  }

  const { page, close } = await openPastChallenge(BASE_URL);
  try {
    const { cdn, json } = await page.evaluate(
      fetchInfoFromPage,
      videoUrl.trim()
    );

    if (json.status === false || !json.data) {
      throw new Error(
        `savetube.co menolak request: ${String(json.message ?? "tidak ada data").slice(0, 120)}`
      );
    }

    const info = decryptPayload(json.data);
    const links = [];

    // video: url biasanya sudah ada di /v2/info
    for (const f of info.video_formats ?? []) {
      const quality = `${f.quality || f.height}p`;
      links.push({
        label: f.label ?? `MP4 ${quality}`,
        type: "video",
        quality,
        url: f.url ? decodeAmp(f.url) : null,
        format: f,
      });
    }

    // audio (mp3): url null -> minta lewat /download
    for (const f of info.audio_formats ?? []) {
      const label = stripHtml(f.label ?? `MP3 ${f.quality}kbps`);
      if (f.url) {
        links.push({ label, type: "audio", quality: String(f.quality), url: decodeAmp(f.url), format: f });
        continue;
      }
      const dl = await page.evaluate(fetchDownloadFromPage, {
        cdn,
        downloadType: "audio",
        quality: String(f.quality),
        key: info.key,
      });
      const url = extractDownloadUrl(dl);
      links.push({ label, type: "audio", quality: String(f.quality), url, format: f });
    }

    // thumbnail
    for (const f of info.thumbnail_formats ?? []) {
      if (!f.url) continue;
      links.push({
        label: `Thumbnail ${f.quality ?? ""}`.trim(),
        type: "image",
        quality: String(f.quality ?? "default"),
        url: decodeAmp(f.url),
        format: f,
      });
    }

    const usable = links.filter((l) => l.url);
    if (usable.length === 0) {
      throw new Error("tidak ada link download di respon savetube.co");
    }

    return {
      provider: providerName,
      source: BASE_URL,
      query: videoUrl.trim(),
      title: info.title ?? "",
      thumbnail: info.thumbnail ? decodeAmp(info.thumbnail) : null,
      duration: info.durationLabel ?? null,
      links: usable,
      scrapedAt: new Date().toISOString(),
    };
  } finally {
    await close();
  }
}

/** Ambil downloadUrl dari respons /download (plain atau terenkripsi) */
function extractDownloadUrl(dl) {
  const data = dl?.data;
  if (data && typeof data === "object" && data.downloadUrl) {
    return decodeAmp(data.downloadUrl);
  }
  // kalau ternyata terenkripsi (string base64), coba dekrip
  if (typeof data === "string" && data.length > 40) {
    try {
      const parsed = decryptPayload(data);
      if (parsed?.downloadUrl) return decodeAmp(parsed.downloadUrl);
    } catch {
      /* biarkan null */
    }
  }
  return null;
}

/**
 * Scrape banyak video sekaligus. Error per item dikumpulkan.
 */
export const scrapeManySavetubeCo = (urls) => scrapeMany(scrape, urls);
