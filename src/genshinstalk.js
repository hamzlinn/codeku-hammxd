/**
 * Name: Genshin & Star Rail Stalk
 * Creator: HammXD
 * Base: enka(.)network
 * Code: https://codeku.hammxd.my.id/snippet/genshin-stalk
 * Saluran: https://whatsapp.com/channel/0029Vb8RLk6Bqbr1Wopspu3N
 * Note: error fix sendiri
 */

import { scrapeMany } from "./util.js";

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0.0.0";
const UID_PATTERN = /^\d{8,10}$/;

/** Provider ini bisa menangani UID HoYo (8-10 digit) */
export function canHandle(input) {
  return UID_PATTERN.test(input.trim());
}

/** Nama provider */
export const providerName = "genshinstalk";

/**
 * Stalk profil publik Genshin Impact atau Star Rail lewat enka.network.
 * @param {string} uid  UID player (8-10 digit)
 * @param {{ game?: "genshin"|"hsr" }} [opts]  default: genshin
 */
export async function stalk(uid, opts = {}) {
  const game = opts.game === "hsr" ? "hsr" : "genshin";
  const target = uid.trim();

  if (!UID_PATTERN.test(target)) {
    throw new Error(`UID tidak valid: "${uid}" (harus 8-10 digit)`);
  }

  const url =
    game === "hsr"
      ? `https://enka.network/api/uid/${target}/?sr=true`
      : `https://enka.network/api/uid/${target}/`;

  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (res.status === 404) {
    throw new Error(`UID ${target} tidak ditemukan atau profil disembunyikan`);
  }
  if (!res.ok) throw new Error(`enka HTTP ${res.status}`);

  const data = await res.json();
  const p = data.playerInfo ?? {};
  if (!p.nickname) throw new Error("profil tidak memiliki data publik");

  return {
    provider: providerName,
    source: "https://enka.network",
    query: target,
    game,
    uid: target,
    region: data.region ?? null,
    nickname: p.nickname ?? null,
    level: p.level ?? null,
    signature: p.signature ?? null,
    worldLevel: p.worldLevel ?? null,
    achievements: p.finishAchievementCount ?? null,
    spiralAbyss: p.towerFloorIndex
      ? `floor ${p.towerFloorIndex} - ${p.towerLevelIndex}`
      : null,
    simulatedUniverse: p.memoryData
      ? `tingkat ${p.memoryData.memoryLevel ?? "?"}`
      : null,
    avatarUrl: p.profilePicture?.avatarId
      ? `https://enka.network/ui/${p.profilePicture.avatarId}.png`
      : null,
    namecardUrl: p.nameCardId ? `https://enka.network/ui/${p.nameCardId}.png` : null,
    scrapedAt: new Date().toISOString(),
  };
}

/** Stalk banyak UID sekaligus. Error per item dikumpulkan. */
export const stalkMany = (uids, opts = {}) => scrapeMany(stalk, uids, opts);
