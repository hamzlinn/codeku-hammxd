/**
 * Name: MediaFire Downloader
 * Creator: HammXD
 * Base: mediafire(.)com
 * Code: https://codeku.hammxd.my.id/snippet/mediafire-downloader
 * Saluran: https://whatsapp.com/channel/0029Vb8RLk6Bqbr1Wopspu3N
 * Note: error fix sendiri
 */

import { scrapeMany } from "./util.js";

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

/** URL file MediaFire: /file/<key>/<name> atau /download/<key>/<name> */
const URL_PATTERN =
  /^(https?:\/\/)?(www\.)?mediafire\.com\/(file|download)\/\S+/i;

/** Provider ini bisa menangani URL file MediaFire */
export function canHandle(input) {
  return URL_PATTERN.test(input.trim());
}

/** Nama provider */
export const providerName = "mediafire";

const esc = (s) =>
  String(s)
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .trim();

/**
 * Resolusi link download langsung dari halaman file MediaFire.
 * @param {string} input URL file MediaFire
 * @returns {Promise<{ provider, source, query, filename, size, directLink, scrapedAt }>}
 */
export async function scrape(input) {
  const url = input.trim();
  if (!canHandle(url)) {
    throw new Error(`bukan URL file MediaFire: "${url}"`);
  }

  const res = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "text/html" },
    redirect: "follow",
  });
  if (!res.ok) throw new Error(`MediaFire HTTP ${res.status}`);

  const html = await res.text();

  // direct link: anchor download*.mediafire.com
  const direct =
    html.match(
      /href="(https:\/\/download\d*\.mediafire\.com\/[^"]+)"/
    )?.[1] ?? null;

  if (!direct) {
    // tanpa direct link + ada marker repair = file di-flag malware advisory
    if (html.includes("download_repair.php") || html.includes("MalwareAdvisory")) {
      throw new Error(
        "file ini di-flag MediaFire (malware advisory) — link download diblokir, " +
          "buka lewat browser untuk konfirmasi manual"
      );
    }
    throw new Error(
      "link download tidak ditemukan — file mungkin dihapus, private, " +
        "atau dibatasi MediaFire"
    );
  }

  // filename: <title> halaman (biasanya nama file) atau dari URL
  const titleMatch = html.match(/<title>([^<]+)<\/title>/);
  let filename = titleMatch ? esc(titleMatch[1]) : null;
  if (
    !filename ||
    /file sharing and storage made simple/i.test(filename)
  ) {
    filename = decodeURIComponent(url.split("/").pop() || "file");
  }

  // ukuran file: kemunculan pertama pola "41.7 MB"
  const size = html.match(/([0-9.]+\s?(?:KB|MB|GB))/i)?.[1] ?? null;

  return {
    provider: providerName,
    source: "https://www.mediafire.com",
    query: url,
    title: filename,
    filename,
    size,
    links: [
      {
        label: "Download",
        type: "file",
        quality: size ?? "default",
        url: esc(direct),
      },
    ],
    directLink: esc(direct),
    scrapedAt: new Date().toISOString(),
  };
}

/** Resolusi banyak link sekaligus. Error per item dikumpulkan. */
export const scrapeManyMediafire = (urls) => scrapeMany(scrape, urls);
