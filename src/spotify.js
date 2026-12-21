/**
 * spotify.js — Provider untuk open.spotify.com (metadata & search).
 *
 * CATATAN BATASAN: Spotify tidak menyediakan download audio full-track
 * (audio nya di-DRM). Yang disediakan di sini hanya data publik:
 *   - metadata track/album/playlist/artist/episode (judul, artis, album,
 *     tanggal rilis, durasi, cover art)
 *   - link PREVIEW MP3 30 detik yang Spotify sediakan secara publik
 *   - pencarian lewat halaman search publik (headless browser)
 * Tidak ada dan tidak akan ada fitur download full-track di sini.
 *
 * Cara kerja:
 *   1. Metadata: GET https://open.spotify.com/embed/{type}/{id}
 *      -> JSON __NEXT_DATA__ -> props.pageProps.state.data.entity
 *      (plain fetch, tidak butuh browser)
 *   2. Search: buka https://open.spotify.com/search/{query} di Chromium
 *      headless, ekstrak link hasil dari DOM (halaman nya client-rendered)
 */

import { stripHtml, scrapeMany } from "./util.js";
import { openPastChallenge } from "./browser.js";

const BASE_URL = "https://open.spotify.com";

const URL_PATTERN =
  /^(https?:\/\/)?(open\.)?spotify\.com\/(intl-[a-z]{2}\/)?(track|album|playlist|artist|episode|show)\/[A-Za-z0-9]+/i;

/** Provider ini bisa menangani URL apa? */
export function canHandle(url) {
  return URL_PATTERN.test(url.trim());
}

/** Nama provider */
export const providerName = "spotify";

/** Parse URL Spotify jadi { type, id } */
export function parseSpotifyUrl(url) {
  const m = url.trim().match(
    /spotify\.com\/(intl-[a-z]{2}\/)?(track|album|playlist|artist|episode|show)\/([A-Za-z0-9]+)/i
  );
  if (!m) throw new Error(`URL Spotify tidak valid: "${url}"`);
  return { type: m[2].toLowerCase(), id: m[3] };
}

/* ------------------------------------------------------------------ */
/* Metadata via embed (plain fetch)                                    */
/* ------------------------------------------------------------------ */

/** Ambil entity metadata dari halaman embed Spotify */
async function fetchEntity(type, id) {
  const res = await fetch(`${BASE_URL}/embed/${type}/${id}`, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
    },
  });
  if (!res.ok) {
    throw new Error(`embed HTTP ${res.status} untuk ${type}/${id}`);
  }
  const html = await res.text();
  const m = html.match(
    /<script id="__NEXT_DATA__" type="application\/json">(.*?)<\/script>/s
  );
  if (!m) throw new Error("tidak menemukan __NEXT_DATA__ di halaman embed");
  const data = JSON.parse(m[1]);
  const entity =
    data?.props?.pageProps?.state?.data?.entity ?? null;
  if (!entity) throw new Error("entity metadata tidak ditemukan di embed");
  return entity;
}

/** Kumpulkan semua URL gambar cover dari entity */
function collectImages(entity) {
  const urls = new Set();
  const push = (u) => {
    if (typeof u === "string" && u.startsWith("http")) urls.add(u);
  };
  if (entity.coverArt?.sources) for (const s of entity.coverArt.sources) push(s.url);
  for (const img of entity.visualIdentity?.image ?? []) push(img.url);
  if (entity.coverImage?.sources) for (const s of entity.coverImage.sources) push(s.url);
  return [...urls];
}

/** Ambil daftar preview audio (30 detik) dari entity, termasuk track list */
function collectPreviews(entity) {
  const previews = [];
  const seen = new Set();
  const add = (label, url) => {
    if (!url || seen.has(url)) return;
    seen.add(url);
    previews.push({ label, url });
  };

  const entLabel = (e) =>
    [e.name, ...(e.artists ?? []).map((a) => a?.name).filter(Boolean)]
      .filter(Boolean)
      .join(" - ");

  if (entity.audioPreview?.url) add(entLabel(entity), entity.audioPreview.url);
  if (entity.previewList) {
    for (const p of entity.previewList) {
      if (p?.url) add(entLabel(p) || "Preview", p.url);
    }
  }
  for (const t of entity.trackList ?? entity.tracks ?? []) {
    if (t?.audioPreview?.url) add(entLabel(t), t.audioPreview.url);
  }
  return previews;
}

/**
 * Scrape metadata satu entitas Spotify.
 * @param {string} entityUrl URL open.spotify.com (track/album/playlist/artist/episode/show)
 * @returns {Promise<{ provider, source, query, type, title, artists, album, releaseDate, durationMs, thumbnail, links, scrapedAt }>}
 */
export async function scrape(entityUrl) {
  if (!canHandle(entityUrl)) {
    throw new Error(`URL bukan Spotify: "${entityUrl}"`);
  }
  const { type, id } = parseSpotifyUrl(entityUrl);
  const entity = await fetchEntity(type, id);

  const links = [];
  for (const p of collectPreviews(entity)) {
    links.push({
      label: `Preview (30s) ${p.label}`.trim(),
      type: "audio",
      quality: "preview-30s",
      url: p.url,
    });
  }
  for (const u of collectImages(entity)) {
    links.push({
      label: "Cover art",
      type: "image",
      quality: `${u.match(/ab6761\d{4}/)?.[0] ?? "art"}`,
      url: u,
    });
  }

  return {
    provider: providerName,
    source: BASE_URL,
    query: entityUrl.trim(),
    type,
    title: stripHtml(entity.name ?? entity.title ?? ""),
    artists: (entity.artists ?? []).map((a) => a?.name).filter(Boolean),
    album: entity.album?.name ?? entity.albumName ?? null,
    releaseDate: entity.releaseDate?.isoString ?? null,
    durationMs: entity.duration ?? null,
    thumbnail: collectImages(entity)[0] ?? null,
    links,
    scrapedAt: new Date().toISOString(),
  };
}

/**
 * Scrape banyak URL sekaligus. Error per item dikumpulkan.
 */
export const scrapeManySpotify = (urls) => scrapeMany(scrape, urls);

/* ------------------------------------------------------------------ */
/* Search via headless browser (halaman search client-rendered)        */
/* ------------------------------------------------------------------ */

/** Kode dijalankan DI DALAM halaman: ekstrak hasil search dari DOM */
function extractResultsFromDom() {
  const out = [];
  const seen = new Set();
  const types = ["track", "album", "artist", "playlist", "episode", "show"];
  for (const a of document.querySelectorAll("a[href]")) {
    const href = a.href?.split("?")[0] ?? "";
    const m = href.match(/open\.spotify\.com\/(track|album|artist|playlist|episode|show)\/([A-Za-z0-9]+)/);
    if (!m || seen.has(href)) continue;
    seen.add(href);
    const text = a.textContent?.replace(/\s+/g, " ").trim() ?? "";
    if (!text || text.length > 200) continue;
    out.push({ type: m[1], id: m[2], url: href, name: text.slice(0, 120) });
  }
  return out;
}

/**
 * Search di Spotify lewat halaman search publik (butuh Chromium headless).
 * @param {string} query
 * @param {{ limit?: number }} [opts]
 * @returns {Promise<Array<{ type: string, id: string, url: string, name: string }>>}
 */
export async function search(query, opts = {}) {
  const limit = opts.limit ?? 20;
  const { page, close } = await openPastChallenge(
    `${BASE_URL}/search/${encodeURIComponent(query)}`,
    { timeoutMs: 30000 }
  );
  try {
    // tunggu hasil render (halaman client-rendered)
    await page.waitForSelector('a[href*="/track/"], a[href*="/album/"], a[href*="/artist/"], a[href*="/playlist/"]', {
      timeout: 20000,
    });
    let results = await page.evaluate(extractResultsFromDom);
    results = results.slice(0, limit);
    if (results.length === 0) {
      throw new Error(`tidak ada hasil untuk pencarian "${query}"`);
    }
    return results;
  } finally {
    await close();
  }
}
