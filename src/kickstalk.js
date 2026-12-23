/**
 * Name: Kick Stalker
 * Creator: HammXD
 * Base: kick(.)com
 * Code: https://codeku.hammxd.my.id/snippet/kick-stalker
 * Saluran: https://whatsapp.com/channel/0029Vb8RLk6Bqbr1Wopspu3N
 * Note: error fix sendiri
 */

import { scrapeMany } from "./util.js";

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0.0.0";
const API = "https://kick.com/api/v2/channels";

/** URL channel Kick atau slug langsung */
const SLUG_PATTERN = /^[a-zA-Z0-9_]{2,30}$/;
const URL_PATTERN = /^(https?:\/\/)?(www\.)?kick\.com\/([a-zA-Z0-9_]{2,30})\/?$/i;

/** Provider ini bisa menangani slug atau URL channel Kick */
export function canHandle(input) {
  const t = input.trim();
  return SLUG_PATTERN.test(t) || URL_PATTERN.test(t);
}

/** Nama provider */
export const providerName = "kickstalk";

function resolveSlug(input) {
  const t = input.trim();
  const m = t.match(URL_PATTERN);
  if (m) return m[3];
  if (SLUG_PATTERN.test(t)) return t;
  throw new Error(`slug/URL Kick tidak valid: "${input}"`);
}

/**
 * Stalk channel Kick: identitas, bio, followers, sosmed, status live,
 * kategori, jumlah penonton, dan link stream (m3u8) saat live.
 * @param {string} input slug atau URL channel
 */
export async function scrape(input) {
  const slug = resolveSlug(input);

  const res = await fetch(`${API}/${slug}`, {
    headers: { "User-Agent": UA, Accept: "application/json" },
  });

  if (res.status === 404) throw new Error(`channel "${slug}" tidak ditemukan`);
  if (res.status === 429 || res.status === 403) {
    throw new Error(`Kick membatasi request (HTTP ${res.status}) — coba lagi nanti`);
  }
  if (!res.ok) throw new Error(`Kick HTTP ${res.status}`);

  const d = await res.json();
  if (!d?.slug) throw new Error(`channel "${slug}" tidak ditemukan`);

  const ls = d.livestream ?? null;
  const live = Boolean(ls);

  const links = [];
  if (live && d.playback_url) {
    links.push({
      label: "Stream (m3u8)",
      type: "video",
      quality: "live",
      url: d.playback_url,
    });
  }

  return {
    provider: providerName,
    source: "https://kick.com",
    query: input.trim(),
    channel: {
      slug: d.slug,
      username: d.user?.username ?? d.slug,
      bio: d.user?.bio ?? null,
      verified: d.verified ?? false,
      isBanned: d.is_banned ?? false,
      followers: d.followers_count ?? null,
      vodEnabled: d.vod_enabled ?? false,
    },
    socials: {
      instagram: d.user?.instagram ?? null,
      twitter: d.user?.twitter ?? null,
      youtube: d.user?.youtube ?? null,
      discord: d.user?.discord ?? null,
    },
    live,
    livestream: live
      ? {
          title: ls.session_title ?? null,
          viewers: ls.viewer_count ?? null,
          categories: (ls.categories ?? []).map((c) => c.name ?? c.slug),
          startedAt: ls.created_at ?? null,
        }
      : null,
    recentCategories: (d.recent_categories ?? []).map((c) => c.name ?? c.slug),
    links,
    scrapedAt: new Date().toISOString(),
  };
}

/** Alias lama: stalk() = scrape() */
export const stalk = scrape;

/** Stalk banyak channel sekaligus. Error per item dikumpulkan. */
export const stalkMany = (slugs) => scrapeMany(scrape, slugs);
