/**
 * Name: IGWatcher — Anonymous IG Viewer
 * Creator: HammXD
 * Base: igwatcher(.)com
 * Code: https://codeku.hammxd.my.id/snippet/igwatcher
 * Saluran: https://whatsapp.com/channel/0029Vb8RLk6Bqbr1Wopspu3N
 * Note: error fix sendiri
 *
 * Data publik Instagram lewat REST API igwatcher (WordPress):
 * /wp-json/igw/v1/{user,stories,posts,highlights,tagged}
 * Setiap request butuh header X-IGW-Sig: sha256(token\n ts \n canon),
 * token page diambil dari atribut data-igw-pt di HTML situs mereka.
 */

import { createHash } from "node:crypto";
import { scrapeMany } from "./util.js";

const BASE = "https://igwatcher.com";
const API = `${BASE}/wp-json/igw/v1`;
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0.0.0";
const SIG_JSV = 483;

const USERNAME_PATTERN = /^[A-Za-z0-9._]{1,30}$/;

/** Provider ini bisa menangani username IG atau URL profil */
export function canHandle(input) {
  const t = input.trim();
  if (/^(https?:\/\/)?(www\.)?instagram\.com\/[A-Za-z0-9._]+\/?$/i.test(t)) {
    return true;
  }
  return USERNAME_PATTERN.test(t);
}

/** Nama provider */
export const providerName = "igwatcher";

/** Ambil token page (data-igw-pt) — segar tiap fetch */
async function getPageToken() {
  const res = await fetch(BASE, {
    headers: { "User-Agent": UA, Accept: "text/html" },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} saat mengambil token page`);
  const html = await res.text();
  const m =
    html.match(/data-igw-pt="([^"]+)"/) ??
    html.match(/data-igw-pt='([^']+)'/);
  if (!m || !/^[0-9A-Za-z._-]+$/.test(m[1])) {
    throw new Error("token page (data-igw-pt) tidak ditemukan di HTML");
  }
  return m[1];
}

/** Header X-IGW-Sig: v=1;j=<ver>;t=<ms>;p=<token>;s=sha256(token\nts\ncanon) */
function sigHeader(pathWithQuery, token) {
  const [pathname, search = ""] = pathWithQuery.split("?");
  const params = [...new URLSearchParams(search).entries()].sort((a, b) =>
    a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0
  );
  const canon =
    pathname +
    "?" +
    params
      .map(
        ([k, v]) =>
          `${encodeURIComponent(k)}=${encodeURIComponent(v)}`
      )
      .join("&");
  const ts = String(Date.now());
  const sig = createHash("sha256")
    .update(`${token}\n${ts}\n${canon}`)
    .digest("hex");
  return `v=1;j=${SIG_JSV};t=${ts};p=${token};s=${sig}`;
}

/** Panggil endpoint igw dengan signature */
async function igwApi(endpoint, params = {}, token = null) {
  const qs = new URLSearchParams(params).toString();
  const path = `/wp-json/igw/v1/${endpoint}${qs ? `?${qs}` : ""}`;
  const res = await fetch(`${BASE}${path}`, {
    headers: {
      "User-Agent": UA,
      Accept: "application/json",
      "X-IGW-Sig": sigHeader(path, token),
    },
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* bukan json */
  }
  if (json?.status === "error") {
    throw new Error(`igw ${endpoint}: ${json.message ?? json.code}`);
  }
  if (!res.ok && !json) {
    throw new Error(`igw ${endpoint} HTTP ${res.status}`);
  }
  return { json: json ?? text, status: res.status };
}

/** Profil publik akun IG */
export async function profile(username) {
  const token = await getPageToken();
  const handle = username.trim().replace(/^@/, "").replace(/\/$/, "");
  const { json } = await igwApi("user", { username: handle }, token);
  const data = json?.data ?? json;
  if (!data || (data.private && data.fetch_failed)) {
    throw new Error(`akun "${handle}" tidak ditemukan atau private`);
  }
  return {
    provider: providerName,
    source: BASE,
    query: handle,
    profile: data,
    scrapedAt: new Date().toISOString(),
  };
}

/** Story publik akun */
export async function stories(username) {
  const token = await getPageToken();
  const handle = username.trim().replace(/^@/, "");
  const { json } = await igwApi("stories", { username: handle }, token);
  return {
    provider: providerName,
    source: BASE,
    query: handle,
    stories: json?.data ?? json ?? [],
    scrapedAt: new Date().toISOString(),
  };
}

/** Post feed akun (paging dengan maxId) */
export async function posts(username, opts = {}) {
  const token = await getPageToken();
  const handle = username.trim().replace(/^@/, "");
  const params = { username: handle, limit: String(opts.limit ?? 24) };
  if (opts.maxId) params.maxId = opts.maxId;
  const { json } = await igwApi("posts", params, token);
  const data = Array.isArray(json?.data) ? json.data : [];

  const links = [];
  for (const p of data) {
    const media = Array.isArray(p.children) && p.children.length
      ? p.children
      : [p];
    media.forEach((m, i) => {
      const url = m.video_url ?? m.image_url ?? null;
      if (!url) return;
      const no = media.length > 1 ? ` ${i + 1}/${media.length}` : "";
      links.push({
        label: `${p.shortcode ?? p.id ?? "post"}${no}`,
        type: (m.video_url ?? m.is_video) ? "video" : "photo",
        quality: p.product_type ?? "default",
        url,
      });
    });
  }

  return {
    provider: providerName,
    source: BASE,
    query: handle,
    count: links.length,
    next: json?.nextMaxId ?? null,
    hasMore: Boolean(json?.has_more),
    links,
    scrapedAt: new Date().toISOString(),
  };
}

/** Highlights akun */
export async function highlights(username) {
  const token = await getPageToken();
  const handle = username.trim().replace(/^@/, "");
  const { json } = await igwApi("highlights", { username: handle }, token);
  return {
    provider: providerName,
    source: BASE,
    query: handle,
    highlights: json?.data ?? json ?? [],
    scrapedAt: new Date().toISOString(),
  };
}

/**
 * Stalk gabungan: posts (media) + stories; profil /user mereka sering 502
 * (backend error di sisi mereka) jadi dijadikan opsional.
 * @param {string} input username IG atau URL profil
 */
export async function scrape(input) {
  const handle = input
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, "")
    .replace(/[/?].*$/, "")
    .replace(/^@/, "");
  if (!handle) throw new Error(`username IG tidak valid: "${input}"`);

  const postsData = await posts(handle).catch((e) => {
    throw new Error(`posts: ${e.message}`);
  });
  const storiesData = await stories(handle).catch(() => null);
  const profileData = await profile(handle).catch(() => null);

  return {
    provider: providerName,
    source: BASE,
    query: handle,
    profile: profileData?.profile ?? null,
    profileNote: profileData
      ? null
      : "endpoint /user sedang error 502 di sisi igwatcher",
    live: {
      posts: postsData.count,
      stories: Array.isArray(storiesData?.stories) ? storiesData.stories.length : null,
    },
    next: postsData.next ?? null,
    links: postsData.links ?? [],
    storiesMedia: Array.isArray(storiesData?.stories) ? storiesData.stories : [],
    scrapedAt: new Date().toISOString(),
  };
}

/** Stalk banyak akun sekaligus. Error per item dikumpulkan. */
export const stalkMany = (handles) => scrapeMany(scrape, handles);
