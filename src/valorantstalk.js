/**
 * Name: Valorant Stalk
 * Creator: HammXD
 * Base: henrikdev(.)xyz
 * Code: https://codeku.hammxd.my.id/snippet/valorant-stalk
 * Saluran: https://whatsapp.com/channel/0029Vb8RLk6Bqbr1Wopspu3N
 * Note: error fix sendiri
 *
 * Butuh API key gratis dari api.henrikdev.xyz — set lewat env:
 *   HENRIK_API_KEY=xxxxx
 */

import { scrapeMany } from "./util.js";

const BASE = "https://api.henrikdev.xyz/valorant";
const NAME_TAG_PATTERN = /^[A-Za-z0-9 ]{1,20}#[A-Za-z0-9]{1,6}$/;

/** Provider ini bisa menangani format name#tag */
export function canHandle(input) {
  return NAME_TAG_PATTERN.test(input.trim()) && !!getKey();
}

/** Nama provider */
export const providerName = "valorantstalk";

/** API key dari environment (wajib, gratis dari henrikdev) */
function getKey() {
  return process.env.HENRIK_API_KEY ?? null;
}

/**
 * Stalk profil Valorant: level, rank, MMR, peek rank, dan card.
 * @param {string} input format: "Nama#TAG" (contoh: "TenZ#HAI")
 */
export async function stalk(input) {
  const key = getKey();
  if (!key) {
    throw new Error(
      "Valorant stalk butuh API key gratis dari api.henrikdev.xyz — " +
        'set env HENRIK_API_KEY terlebih dahulu'
    );
  }

  const t = input.trim();
  if (!NAME_TAG_PATTERN.test(t)) {
    throw new Error(`format harus Nama#TAG: "${t}"`);
  }
  const [name, tag] = t.split("#");

  const headers = {
    "User-Agent": "Mozilla/5.0 Chrome/126.0.0.0",
    Authorization: key,
    Accept: "application/json",
  };

  const account = await fetch(
    `${BASE}/v2/account/${encodeURIComponent(name)}/${encodeURIComponent(tag)}`,
    { headers }
  ).then(async (r) => {
    const j = await r.json().catch(() => null);
    if (!r.ok || !j?.data) {
      throw new Error(
        `akun "${t}" tidak ditemukan atau key tidak valid (HTTP ${r.status})`
      );
    }
    return j.data;
  });

  const puuid = account.puuid;
  const mmr = await fetch(
    `${BASE}/v2/by-puuid/mmr/pc/${puuid}`,
    { headers }
  )
    .then((r) => (r.ok ? r.json().catch(() => null) : null))
    .catch(() => null);

  const current = mmr?.current?.tier?.name ?? null;
  const rr = mmr?.current?.ranking_in_rr ?? null;
  const peek = mmr?.peak?.tier?.name ?? null;

  return {
    provider: providerName,
    source: BASE,
    query: t,
    account: {
      puuid,
      name: account.name,
      tag: account.tag,
      region: account.region,
      level: account.level ?? null,
      cardUrl: account.card?.small ?? null,
      lastUpdate: account.last_update ?? null,
    },
    rank: {
      current: current,
      rr: rr,
      peak: peek,
    },
    scrapedAt: new Date().toISOString(),
  };
}

/** Stalk banyak akun sekaligus. Error per item dikumpulkan. */
export const stalkMany = (inputs) => scrapeMany(stalk, inputs);
