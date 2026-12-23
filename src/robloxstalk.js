/**
 * Name: Roblox Stalk
 * Creator: HammXD
 * Base: roblox(.)com
 * Code: https://codeku.hammxd.my.id/snippet/roblox-stalk
 * Saluran: https://whatsapp.com/channel/0029Vb8RLk6Bqbr1Wopspu3N
 * Note: error fix sendiri
 */

import { scrapeMany } from "./util.js";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,20}$/;
const URL_PATTERN =
  /^(https?:\/\/)?(www\.)?roblox\.com\/users\/(\d+)\/profile\/?$/i;

/** Provider ini bisa menangani username Roblox atau URL profil */
export function canHandle(input) {
  const t = input.trim();
  return USERNAME_PATTERN.test(t) || URL_PATTERN.test(t);
}

/** Nama provider */
export const providerName = "robloxstalk";

const get = async (url) => {
  const res = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} dari ${url}`);
  return res.json();
};

const post = async (url, body) => {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "User-Agent": UA,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} dari ${url}`);
  return res.json();
};

/** Cari user id dari username (atau ambil id langsung dari URL profil) */
async function resolveUser(input) {
  const t = input.trim();
  const urlMatch = t.match(URL_PATTERN);
  if (urlMatch) {
    const id = urlMatch[3];
    const user = await get(`https://users.roblox.com/v1/users/${id}`);
    return { id, name: user.name, displayName: user.displayName };
  }
  if (!USERNAME_PATTERN.test(t)) {
    throw new Error(`username Roblox tidak valid: "${t}"`);
  }
  const res = await post("https://users.roblox.com/v1/usernames/users", {
    usernames: [t],
    excludeBannedUsers: false,
  });
  const found = (res.data ?? []).find(
    (u) => u.name.toLowerCase() === t.toLowerCase()
  );
  if (!found) throw new Error(`username "${t}" tidak ditemukan di Roblox`);
  return { id: String(found.id), name: found.name, displayName: found.displayName };
}

/** Thumbnail avatar (headshot & full body) */
async function getThumbnails(id) {
  const [head, full] = await Promise.all([
    get(
      `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${id}&size=150x150&format=Png&isCircular=false`
    ),
    get(
      `https://thumbnails.roblox.com/v1/users/avatar?userIds=${id}&size=420x420&format=Png&isCircular=false`
    ),
  ]);
  return {
    headshot: head.data?.[0]?.imageUrl ?? null,
    full: full.data?.[0]?.imageUrl ?? null,
  };
}

/**
 * Stalk profil publik Roblox: identitas, bio, tanggal gabung, status ban,
 * temen/followers, avatar, dan grup yang diikuti.
 * @param {string} input username atau URL profil
 */
export async function stalk(input) {
  const user = await resolveUser(input);
  const id = user.id;

  const [detail, thumb, friends, followers, groups] = await Promise.all([
    get(`https://users.roblox.com/v1/users/${id}`).catch(() => null),
    getThumbnails(id).catch(() => ({ headshot: null, full: null })),
    get(`https://friends.roblox.com/v1/users/${id}/friends/count`)
      .then((r) => r.count)
      .catch(() => null),
    get(`https://friends.roblox.com/v1/users/${id}/followers/count`)
      .then((r) => r.count)
      .catch(() => null),
    get(`https://groups.roblox.com/v1/users/${id}/groups/roles`)
      .then((r) => r.data ?? [])
      .catch(() => []),
  ]);

  if (!detail) throw new Error("detail user tidak tersedia");
  if (detail.isBanned) {
    throw new Error(`akun "${user.name}" sudah di-ban Roblox`);
  }

  return {
    provider: providerName,
    source: "https://roblox.com",
    query: input.trim(),
    user: {
      id,
      username: user.name,
      displayName: user.displayName,
      verified: detail.hasVerifiedBadge ?? false,
      description: detail.description || null,
      created: detail.created ?? null,
      isBanned: detail.isBanned ?? false,
    },
    stats: {
      friends: friends,
      followers: followers,
      groups: groups.length,
    },
    groups: groups.slice(0, 10).map((g) => ({
      name: g.group?.name ?? g.name ?? null,
      role: g.role?.name ?? null,
    })),
    thumbnails: thumb,
    scrapedAt: new Date().toISOString(),
  };
}

/**
 * Stalk banyak username sekaligus. Error per item dikumpulkan.
 */
export const stalkMany = (usernames) => scrapeMany(stalk, usernames);
