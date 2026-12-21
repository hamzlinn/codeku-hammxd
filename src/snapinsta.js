/**
 * snapinsta.js — Provider untuk snapinsta.to (downloader Instagram).
 *
 * Situs ini dilindungi Cloudflare challenge, jadi scrape dilakukan lewat
 * browser headless (Playwright). Alur API (dibedah dari halaman web):
 *
 *   1. POST https://snapinsta.to/api/userverify   (form: url=<ig_url>)
 *      -> { success: true, token: "JWT...." }  (cftoken, umur ~5 menit)
 *   2. POST https://snapinsta.to/api/ajaxSearch
 *      (form: q=<ig_url>&t=media&v=v2&lang=en&cftoken=<JWT>)
 *      -> { status: "ok", data: "<javascript ter-obfuscate>" }
 *   3. JS di `data` berupa packer (base-N decode) yang kalau di-eval akan
 *      mengisi #search-result dengan HTML download links.
 *      Di sini packer di-decode MURNI dengan JS, tanpa eval.
 *   4. HTML hasil decode diparse jadi data terstruktur.
 *
 * Semua request API dijalankan dari dalam halaman (page.evaluate) supaya
 * mewarisi cookie cf_clearance dari browser.
 */

import { stripHtml, decodeAmp, scrapeMany } from "./util.js";
import { openPastChallenge } from "./browser.js";

const BASE_URL = "https://snapinsta.to";
const PAGE_URL = `${BASE_URL}/en46`;

const URL_PATTERN =
  /^(https?:\/\/)?(www\.)?(instagram\.com|instagr\.am)\/\S+/i;

/** Provider ini bisa menangani URL apa? */
export function canHandle(url) {
  return URL_PATTERN.test(url.trim());
}

/** Nama provider */
export const providerName = "snapinsta";

/* ------------------------------------------------------------------ */
/* Packer decoder — replikasi murni dari script obfuscate di respons   */
/* ------------------------------------------------------------------ */

/**
 * Decode payload packer snapinsta TANPA eval.
 * Pola: var _0xc0e=[...]; eval(function(h,u,n,t,e,r){...}("packed", ...))
 * @param {string} code  isi field `data` dari respons ajaxSearch
 * @returns {string} kode hasil decode (biasanya berisi innerHTML = "<...>")
 */
export function unpackPacker(code) {
  const alphaMatch = code.match(/var _0xc0e=\[(.*?)\];/s);
  if (!alphaMatch) throw new Error("payload tidak mengandung definisi alphabet packer");
  const parts = alphaMatch[1].match(/"(?:[^"\\]|\\.)*"/g).map((s) => JSON.parse(s));
  const CHARS = parts[2]; // ["", "split", "0123...", ...]

  const evalCall = code.match(
    /eval\(function\(h,u,n,t,e,r\)\{[\s\S]*?\}\(([\s\S]*?)\)\)$/
  );
  if (!evalCall) throw new Error("payload tidak mengandung pola eval packer");
  const [h, , n, t, e] = parsePackerArgs(evalCall[1]);

  const baseDecode = (d, base, to) => {
    const from = CHARS.slice(0, base);
    const dest = CHARS.slice(0, to);
    let num = d
      .split("")
      .reverse()
      .reduce((acc, ch, pos) => {
        const idx = from.indexOf(ch);
        return idx !== -1 ? acc + idx * Math.pow(base, pos) : acc;
      }, 0);
    let out = "";
    while (num > 0) {
      out = dest[num % to] + out;
      num = (num - (num % to)) / to;
    }
    return out || "0";
  };

  let result = "";
  for (let i = 0; i < h.length; i++) {
    let s = "";
    while (h[i] !== n[e]) {
      s += h[i];
      i++;
    }
    for (let j = 0; j < n.length; j++) {
      s = s.replace(new RegExp(n[j], "g"), j);
    }
    result += String.fromCharCode(baseDecode(s, e, 10) - t);
  }
  return decodeURIComponent(result);
}

/** Parse argumen pemanggilan packer ("string", 123, ...) tanpa eval */
function parsePackerArgs(src) {
  const out = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === '"' || c === "'") {
      let s = "";
      i++;
      while (src[i] !== c) {
        s += src[i] === "\\" ? src[i++] + src[i++] : src[i++];
      }
      i++;
      try {
        out.push(JSON.parse('"' + s + '"'));
      } catch {
        out.push(s);
      }
    } else if (/[0-9]/.test(c)) {
      let num = "";
      while (/[0-9]/.test(src[i] ?? "")) num += src[i++];
      out.push(Number(num));
    } else {
      i++;
    }
  }
  return out;
}

/** Ekstrak string innerHTML="#search-result" dari kode hasil decode */
function extractResultHtml(decoded) {
  const m = decoded.match(
    /document\.getElementById\("search-result"\)\.innerHTML = ("(?:[^"\\]|\\.)*")/s
  );
  if (!m) return null;
  return JSON.parse(m[1]); // unescape string JS
}

/* ------------------------------------------------------------------ */
/* Parser HTML hasil                                                   */
/* ------------------------------------------------------------------ */

/**
 * Parse HTML hasil #search-result.
 * Struktur: beberapa <div class="download-items"> (untuk carousel),
 * tiap blok punya thumbnail, ikon tipe, lalu:
 *   - foto: <div class="photo-option"><select><option value=link>ukuran</option>...
 *   - video: tombol <a>Download Video</a> dst.
 */
export function parseResultHtml(html) {
  const blocks = html.split('<div class="download-items">').slice(1);
  const items = [];

  for (const block of blocks) {
    const thumb = block.match(/<img[^>]*src="([^"]+)"/);
    const icon = block.match(/icon-(dlimage|dlvideo|dlaudio|image|video|music)/);

    const typeMap = {
      dlimage: "photo",
      image: "photo",
      dlvideo: "video",
      video: "video",
      dlaudio: "audio",
      music: "audio",
    };
    const type = icon ? (typeMap[icon[1]] ?? "unknown") : "unknown";

    const seen = new Set();
    const links = [];

    // hanya link download dari CDN snapinsta (buang link iklan/play store/navigasi)
    const isDownloadUrl = (u) =>
      /^https:\/\/(dl\.snapcdn\.app|i\.snapcdn\.app|[a-z0-9.]*snapinsta\.to)\//i.test(u);

    const add = (label, url, quality) => {
      if (!url || !url.startsWith("http") || seen.has(url)) return;
      if (!isDownloadUrl(url)) return;
      seen.add(url);
      links.push({ label: stripHtml(label), type, quality, url: decodeAmp(url) });
    };

    // pilihan ukuran foto dari <select><option>
    for (const m of block.matchAll(
      /<option value="([^"]*)"[^>]*>([^<]*)<\/option>/g
    )) {
      add(m[2].trim() || "photo", m[1], m[2].trim() || "default");
    }

    // tombol <a> langsung (video / audio / link default foto)
    const labelCount = new Map();
    for (const m of block.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)) {
      const attrs = Object.fromEntries(
        [...m[1].matchAll(/([a-zA-Z-]+)="([^"]*)"/g)].map((x) => [x[1].toLowerCase(), x[2]])
      );
      const label = stripHtml(m[2]);
      if (!attrs.href || !/^download/i.test(label)) continue;
      if (!attrs.href.startsWith("http")) continue;
      // hindari duplikat label ("Download Video" boleh beda URL = beda kualitas)
      const n = (labelCount.get(label) ?? 0) + 1;
      labelCount.set(label, n);
      const quality =
        n > 1 ? `#${n}` : label.toLowerCase().includes("hd") ? "hd" : "default";
      add(label, attrs.href, quality);
    }

    if (links.length > 0) {
      items.push({
        thumbnail: thumb ? decodeAmp(thumb[1]) : null,
        type,
        links,
      });
    }
  }

  return { items };
}

/* ------------------------------------------------------------------ */
/* Scrape                                                              */
/* ------------------------------------------------------------------ */

/** Kode JS yang dijalankan DI DALAM halaman untuk memanggil API snapinsta */
async function callApiFromPage(videoUrl) {
  const verify = await fetch("/api/userverify", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
    body: "url=" + encodeURIComponent(videoUrl),
  }).then((r) => r.json());

  if (!verify.success || !verify.token) {
    throw new Error("userverify gagal: " + JSON.stringify(verify).slice(0, 150));
  }

  const body = new URLSearchParams({
    q: videoUrl,
    t: "media",
    v: "v2",
    lang: "en",
    cftoken: verify.token,
  });

  const res = await fetch("/api/ajaxSearch", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
    body: body.toString(),
  });
  return res.json();
}

/**
 * Scrape satu post/reel/video Instagram lewat snapinsta.to.
 * @param {string} videoUrl URL instagram.com / instagr.am
 * @returns {Promise<{ provider, source, query, thumbnail, items: Array, links: Array, scrapedAt }>}
 */
export async function scrape(videoUrl) {
  if (!canHandle(videoUrl)) {
    throw new Error(`snapinsta.to hanya mendukung URL Instagram: "${videoUrl}"`);
  }

  const { page, close } = await openPastChallenge(PAGE_URL);
  try {
    const json = await page.evaluate(callApiFromPage, videoUrl.trim());
    if (json.status !== "ok" || !json.data) {
      throw new Error(
        `ajaxSearch gagal (status=${json.status}): ` +
          String(json.msg ?? json.message ?? "tidak ada data").slice(0, 120)
      );
    }

    const decoded = unpackPacker(json.data);
    const html = extractResultHtml(decoded);
    if (!html) throw new Error("tidak menemukan HTML hasil di payload decode");

    const { items } = parseResultHtml(html);
    if (items.length === 0) {
      throw new Error("tidak ada link download di respon snapinsta");
    }

    // bentuk yang konsisten dengan provider lain: links diratakan
    const links = items.flatMap((it) => it.links);
    const firstThumb = items.find((it) => it.thumbnail)?.thumbnail ?? null;

    return {
      provider: providerName,
      source: BASE_URL,
      query: videoUrl.trim(),
      thumbnail: firstThumb,
      items,
      links,
      scrapedAt: new Date().toISOString(),
    };
  } finally {
    await close();
  }
}

/**
 * Scrape banyak URL sekaligus. Error per item dikumpulkan.
 */
export const scrapeManySnapinsta = (urls) => scrapeMany(scrape, urls);
