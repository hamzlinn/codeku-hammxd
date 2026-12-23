/**
 * Name: yt-dlp Release Tracker
 * Creator: HammXD
 * Base: github(.)com/yt-dlp
 * Code: https://codeku.hammxd.my.id/snippet/ytdlp-tracker
 * Saluran: https://whatsapp.com/channel/0029Vb8RLk6Bqbr1Wopspu3N
 * Note: error fix sendiri
 */

import { scrapeMany } from "./util.js";

const API = "https://api.github.com/repos/yt-dlp/yt-dlp/releases";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0.0.0";

/** Provider ini tidak butuh URL — target tetap repo yt-dlp */
export function canHandle() {
  return false; // flag-based: --ytdlp
}

/** Nama provider */
export const providerName = "ytdlptracker";

/** Platform utama yang dicantumkan */
const PLATFORMS = ["yt-dlp.exe", "yt-dlp_x86.exe", "yt-dlp_linux", "yt-dlp_macos"];

/**
 * Release yt-dlp terbaru: versi, tanggal, changelog (ringkas), link unduhan.
 * @param {{ count?: number }} [opts]  jumlah rilis terakhir (default 1)
 */
export async function latest(opts = {}) {
  const count = Math.min(Math.max(opts.count ?? 1, 1), 10);
  const res = await fetch(`${API}?per_page=${count}`, {
    headers: { "User-Agent": UA, Accept: "application/vnd.github+json" },
  });
  if (!res.ok) throw new Error(`GitHub HTTP ${res.status}`);

  const releases = await res.json();
  if (!Array.isArray(releases) || releases.length === 0) {
    throw new Error("tidak ada rilis yt-dlp");
  }

  const out = releases.map((r) => {
    const assets = (r.assets ?? [])
      .filter((a) => PLATFORMS.includes(a.name) && !a.name.includes("sig"))
      .map((a) => ({
        name: a.name,
        size: `${(a.size / 1e6).toFixed(1)} MB`,
        url: a.browser_download_url,
      }));
    return {
      version: r.tag_name,
      name: r.name ?? r.tag_name,
      publishedAt: r.published_at,
      url: r.html_url,
      downloads: assets,
      changelog: (r.body ?? "")
        .split("\n")
        .filter((l) => l.trim())
        .slice(0, 12),
    };
  });

  return {
    provider: providerName,
    source: "https://github.com/yt-dlp/yt-dlp",
    query: "latest",
    count: out.length,
    releases: out,
    latest: out[0],
    scrapedAt: new Date().toISOString(),
  };
}

/** Ambil beberapa rilis sekaligus (alias konsisten) */
export const scrapeMany = (counts) => scrapeMany(latest, counts);
