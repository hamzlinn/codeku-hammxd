/**
 * Name: AM Preset Finder
 * Creator: HammXD
 * Base: tikwm(.)com
 * Code: https://codeku.hammxd.my.id/snippet/amfinder
 * Saluran: https://whatsapp.com/channel/0029Vb8RLk6Bqbr1Wopspu3N
 * Note: error fix sendiri
 *
 * Pendekatan: API publik tikwm.com — scan judul video, bio author,
 * komentar, dan balasan komentar untuk link preset Alight Motion.
 */

import { scrapeMany } from "./util.js";

const BASE = "https://www.tikwm.com/api";
const RATE_MS = 2000; // jaga rate limit tikwm (free: 1 req/detik, kasih margin)
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0.0.0";

const URL_PATTERN =
  /^(https?:\/\/)?((www|m|vt|vm)\.)?(tiktok\.com)\/\S+/i;

/** Provider ini bisa menangani URL TikTok */
export function canHandle(input) {
  return URL_PATTERN.test(input.trim());
}

/** Nama provider */
export const providerName = "amfinder";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Pola link preset Alight Motion: alight.link, share AM, atau XML di Drive/MediaFire */
const PRESET_RE =
  /(?:https?:\/\/)?(?:www\.)?(?:alight\.link|alightcreative\.com\/am\/share|drive\.google\.com\/file\/d\/[A-Za-z0-9_-]+|mediafire\.com\/file\/[A-Za-z0-9]+)\/?[^\s"'<>]*/gi;

/** Shortlink vt.tiktok.com yang dikomentarin orang (berisi video preset mereka) */
const VT_RE = /(?:https?:\/\/)?vt\.tiktok\.com\/[A-Za-z0-9]+/gi;

/** Panggil API tikwm dengan rate limit + retry saat kena limit */
async function api(path, params) {
  await sleep(RATE_MS);
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${BASE}${path}?${new URLSearchParams(params)}`, {
      headers: { "User-Agent": UA },
    });
    if (!res.ok) throw new Error(`tikwm HTTP ${res.status}`);
    const json = await res.json();
    if (json.code === 0) return json.data;
    const msg = String(json.msg ?? "");
    if (/limit|second/i.test(msg) && attempt < 2) {
      await sleep(5000 * (attempt + 1)); // kena limit: mundur lalu ulangi
      continue;
    }
    throw new Error(msg || `tikwm code ${json.code}`);
  }
}

/** Kumpulkan link preset dari sebuah teks */
const scan = (text, hasil) =>
  (String(text ?? "").match(PRESET_RE) ?? []).forEach((l) => hasil.add(l.replace(/[)\],.]+$/, "")));

/**
 * Cari link preset Alight Motion dari video TikTok:
 * judul → bio author → komentar (3 halaman) → balasan komentar.
 * @param {string} url URL video TikTok
 * @param {{ commentPages?: number }} [opts]
 * @returns {Promise<{ provider, source, query, video: object, presets: Array<{url}>, found, links, scrapedAt }>}
 */
export async function scrape(url, opts = {}) {
  const target = url.trim();
  if (!canHandle(target)) {
    throw new Error(`AM Finder hanya menerima URL TikTok: "${target}"`);
  }
  const hasil = new Set();
  const pages = opts.commentPages ?? 3;

  // 1. data video + judul
  const video = await api("/", { url: target });
  scan(video.title, hasil);

  // 2. bio author
  let bioAuthor = null;
  try {
    const info = await api("/user/info", { unique_id: video.author?.unique_id });
    bioAuthor = info.user?.unique_id ?? null;
    scan(info.user?.signature, hasil);
  } catch (e) {
    console.error("[amfinder] bio:", e.message);
  }

  // 3. komentar + balasan + panen shortlink vt
  let cursor = 0;
  const vtLinks = new Set();
  try {
    for (let hal = 0; hal < pages; hal++) {
      const data = await api("/comment/list/", {
        url: target,
        count: 50,
        cursor,
      });
      for (const c of data.comments ?? []) {
        scan(c.text, hasil);
        for (const vt of String(c.text ?? "").match(VT_RE) ?? []) {
          vtLinks.add(vt);
        }
        if (c.reply_total > 0 && /preset|link|am\b/i.test(c.text ?? "")) {
          const r = await api("/comment/reply", {
            video_id: video.id,
            comment_id: c.id,
            count: 20,
          });
          for (const x of r.comments ?? []) {
            scan(x.text, hasil);
            for (const vt of String(x.text ?? "").match(VT_RE) ?? []) {
              vtLinks.add(vt);
            }
          }
        }
      }
      if (!data.hasMore) break;
      cursor = data.cursor;
    }
  } catch (e) {
    console.error("[amfinder] komentar:", e.message);
  }

  // 4. selesaikan shortlink vt -> scan judul + content_desc video tersebut
  //    (di situlah link preset aslinya biasanya disematkan)
  const vtLimit = opts.vtLimit ?? 6;
  for (const vt of [...vtLinks].slice(0, vtLimit)) {
    try {
      const v = await api("/", { url: vt });
      scan(v.title, hasil);
      const cd = v.content_desc;
      scan(Array.isArray(cd) ? cd.join(" ") : cd, hasil);
    } catch {
      /* vt mati/private: lanjut */
    }
  }

  const presets = [...hasil].map((u) => ({ url: u }));
  if (presets.length === 0) {
    throw new Error(
      "tidak ada link preset di judul, bio, atau komentar video ini"
    );
  }

  return {
    provider: providerName,
    source: BASE,
    query: target,
    video: {
      id: video.id,
      title: video.title ?? null,
      author: video.author?.unique_id ?? bioAuthor,
    },
    found: presets.length,
    presets,
    links: presets.map((p, i) => ({
      label: `Preset ${i + 1}`,
      type: "preset",
      quality: "alight-motion",
      url: p.url,
    })),
    scrapedAt: new Date().toISOString(),
  };
}

/** Cari preset dari banyak video sekaligus. Error per item dikumpulkan. */
export const scrapeManyPreset = (urls, opts = {}) =>
  scrapeMany(scrape, urls, opts);
