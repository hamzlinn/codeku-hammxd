/**
 * Name: Minecraft Stalk
 * Creator: HammXD
 * Base: minecraft(.)net
 * Code: https://codeku.hammxd.my.id/snippet/minecraft-stalk
 * Saluran: https://whatsapp.com/channel/0029Vb8RLk6Bqbr1Wopspu3N
 * Note: error fix sendiri
 */

import { scrapeMany } from "./util.js";

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0.0.0";
const NAME_PATTERN = /^[A-Za-z0-9_]{3,16}$/;

/** Provider ini bisa menangani username Minecraft */
export function canHandle(input) {
  return NAME_PATTERN.test(input.trim());
}

/** Nama provider */
export const providerName = "mcstalk";

/**
 * Stalk akun Minecraft: UUID, skin, cape, dan info tekstur.
 * @param {string} username
 */
export async function stalk(username) {
  const name = username.trim();

  if (!NAME_PATTERN.test(name)) {
    throw new Error(`username Minecraft tidak valid: "${name}"`);
  }

  const res = await fetch(
    `https://api.mojang.com/users/profiles/minecraft/${name}`,
    { headers: { "User-Agent": UA } }
  );
  if (res.status === 204 || res.status === 404) {
    throw new Error(`username "${name}" tidak ditemukan`);
  }
  if (!res.ok) throw new Error(`Mojang HTTP ${res.status}`);

  const profile = await res.json();
  const uuid = profile.id;

  // tekstur (skin/cape) dari session server
  let skin = null;
  let cape = null;
  const session = await fetch(
    `https://sessionserver.mojang.com/session/minecraft/profile/${uuid}`,
    { headers: { "User-Agent": UA } }
  ).then((r) => (r.ok ? r.json() : null)).catch(() => null);

  const textureProp = session?.properties?.find((p) => p.name === "textures");
  if (textureProp) {
    try {
      const textures = JSON.parse(
        Buffer.from(textureProp.value, "base64").toString("utf8")
      );
      skin = textures.textures?.SKIN?.url ?? null;
      cape = textures.textures?.CAPE?.url ?? null;
    } catch {
      /* tekstur rusak, abaikan */
    }
  }

  return {
    provider: providerName,
    source: "https://minecraft.net",
    query: name,
    username: profile.name,
    uuid,
    uuidDashed: `${uuid.slice(0, 8)}-${uuid.slice(8, 12)}-${uuid.slice(12, 16)}-${uuid.slice(16, 20)}-${uuid.slice(20)}`,
    skinUrl: skin ?? `https://crafatar.com/renders/body/${uuid}`,
    avatarUrl: `https://crafatar.com/avatars/${uuid}?size=180&overlay`,
    capeUrl: cape,
    scrapedAt: new Date().toISOString(),
  };
}

/**
 * Cek status server Minecraft (online/jumlah pemain/motd).
 * @param {string} address contoh: hypixel.net
 */
export async function server(address) {
  const addr = address.trim();
  const res = await fetch(`https://api.mcsrvstat.us/3/${encodeURIComponent(addr)}`, {
    headers: { "User-Agent": UA },
  });
  if (!res.ok) throw new Error(`mcsrvstat HTTP ${res.status}`);
  const d = await res.json();
  if (!d.online) throw new Error(`server "${addr}" sedang offline atau tidak ada`);

  return {
    provider: providerName,
    source: "https://mcsrvstat.us",
    query: addr,
    online: true,
    players: `${d.players?.online ?? 0}/${d.players?.max ?? 0}`,
    motd: (d.motd?.clean ?? []).join("\n").slice(0, 160) || null,
    version: d.version ?? null,
    software: d.software ?? null,
    icon: d.icon ?? null,
    scrapedAt: new Date().toISOString(),
  };
}

/** Stalk banyak username sekaligus. Error per item dikumpulkan. */
export const stalkMany = (usernames) => scrapeMany(stalk, usernames);
