/**
 * genmail.js — Provider untuk generator.email (temporary email inbox reader).
 *
 * Alur API (dibedah dari web generator.email):
 *   1. GET https://generator.email/  -> dapat cookie session
 *   2. GET https://generator.email/<domain>/<local-part>  (bawa cookie)
 *      -> 302 ke /inbox8/ yang me-render inbox alamat tersebut server-side
 *      -> alamat aktif terlihat di `renderedCtx="<domain>\/<local>"`
 *   3. Daftar pesan ada di <div id="email-table" class="g8r email-table-mb">
 *   4. Isi satu pesan: GET path yang sama + `?src=<mid>`
 *      (dipakai web asli nya lewat fetch(location.pathname+'?src='+mid))
 *
 * Catatan: ini pembaca inbox PUBLIK milik layanan email temporary —
 * inbox tanpa password memang bisa dilihat siapa pun lewat web mereka.
 * Parser baris dibuat generik; struktur baris diambil best-effort.
 *
 * Rate limit: situs sesekali mengembalikan respon kosong bila request
 * terlalu cepat — modul ini otomatis retry dengan jeda.
 */

import { stripHtml, decodeAmp, scrapeMany } from "./util.js";

const BASE_URL = "https://generator.email";
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

/** Provider ini bisa menangani input apa? (alamat email atau URL inbox) */
export function canHandle(input) {
  return /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(input.trim());
}

/** Nama provider */
export const providerName = "genmail";

/** "user@domain.com" -> { local, domain } */
export function parseAddress(input) {
  const t = input.trim();
  let m = t.match(/^([a-z0-9._%+-]+)@([a-z0-9.-]+\.[a-z]{2,})$/i);
  if (!m) {
    // bentuk URL inbox: generator.email/<domain>/<local>
    m = t.match(/generator\.email\/([a-z0-9.-]+\.[a-z]{2,})\/([a-z0-9._%+-]+)/i);
    if (m) return { local: m[2], domain: m[1] };
    throw new Error(`bukan alamat email yang valid: "${input}"`);
  }
  return { local: m[1], domain: m[2] };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** GET dengan cookie jar manual + redirect manual + retry rate limit.
 *  Redirect harus ditangani manual: cookie yang di-set pada hop 302
 *  tidak terbaca kalau fetch mengikuti redirect otomatis. */
async function getWithCookies(path, cookieJar, { retries = 2, maxHops = 5 } = {}) {
  for (let attempt = 0; ; attempt++) {
    let currentPath = path;
    let body = "";
    let status = 0;
    let hops = 0;

    for (; hops < maxHops; hops++) {
      const res = await fetch(`${BASE_URL}${currentPath}`, {
        headers: {
          "User-Agent": UA,
          Accept: "text/html,application/xhtml+xml,*/*;q=0.8",
          Referer: `${BASE_URL}/`,
          ...(cookieJar ? { Cookie: cookieJar } : {}),
        },
        redirect: "manual",
      });

      status = res.status;

      // kumpulkan Set-Cookie jadi header Cookie untuk request berikutnya
      const setCookies =
        typeof res.headers.getSetCookie === "function"
          ? res.headers.getSetCookie()
          : [];
      if (setCookies.length > 0) {
        const jar = new Map(
          (cookieJar ?? "")
            .split("; ")
            .filter(Boolean)
            .map((c) => [c.split("=")[0], c])
        );
        for (const sc of setCookies) {
          const pair = sc.split(";")[0];
          jar.set(pair.split("=")[0], pair);
        }
        cookieJar = [...jar.values()].join("; ");
      }

      if (status >= 300 && status < 400) {
        const loc = res.headers.get("location") ?? "";
        if (loc) {
          currentPath = loc.startsWith("http")
            ? loc.replace(BASE_URL, "")
            : loc;
          await res.arrayBuffer().catch(() => {});
          continue; // ikuti redirect dengan cookie terbaru
        }
      }

      body = await res.text();
      break;
    }

    if ((body.length > 0 && status < 400) || attempt >= retries) {
      return { body, cookieJar, status };
    }
    await sleep(5000 * (attempt + 1)); // rate limit — mundur dulu
  }
}

/**
 * Parse daftar pesan dari HTML inbox.
 * Struktur baris dibaca generik: setiap blok elemen di dalam
 * #email-table dianggap satu pesan; teks di dalam nya diurutkan jadi
 * { from, subject, time } best-effort, id pesan dicari dari atribut.
 */
export function parseInboxHtml(html) {
  const m = html.match(
    /<div id="email-table"[^>]*class="[^"]*email-table-mb[^"]*">([\s\S]*?)<div id="markodile"/
  );
  const tableInner = m ? m[1] : "";

  // cari id pesan dari atribut apapun yang menyerupai mid
  const ids = [
    ...tableInner.matchAll(/(?:data-(?:mid|id|mail)|onclick="[^']*')\(?["']?([a-z0-9]{6,20})["']?/gi),
  ].map((x) => x[1]);

  // pecah jadi blok: potong pada batas elemen pembuka tingkat atas
  const blocks = tableInner
    .split(/(?=<div class="g8r )/)
    .map((b) => b.trim())
    .filter((b) => b.length > 40 && /</.test(b));

  const messages = [];
  const seen = new Set();
  for (const block of blocks) {
    // bagian teks per sub-elemen: from / subject / time
    const parts = block
      .split(/<\/(?:div|span|td|a)>/i)
      .map((p) => stripHtml(p))
      .filter((p) => p && p.length < 200 && !/^(From|Subject|Time)/i.test(p));
    const uniq = [...new Set(parts)];
    if (uniq.length === 0) continue;

    const key = uniq.join("|");
    if (seen.has(key)) continue;
    seen.add(key);

    messages.push({
      id: ids[messages.length] ?? null,
      from: uniq[0],
      subject: uniq[1] ?? "",
      time: uniq.find((p) => /\d{1,2}[:.]\d{2}/.test(p)) ?? "",
      raw: decodeAmp(block).slice(0, 500),
    });
  }

  return { messages, tableFound: Boolean(m) };
}

/**
 * Baca inbox satu alamat temporary.
 * @param {string} address "user@domain" atau URL inbox generator.email
 * @returns {Promise<{ provider, source, query, address, domain, local, empty, messages, scrapedAt }>}
 */
export async function inbox(address) {
  const { local, domain } = parseAddress(address);
  const email = `${local}@${domain}`;

  // 1. cookie session
  const home = await getWithCookies("/", null);
  const jar = home.cookieJar;

  // 2. buka inbox alamat tersebut (302 -> /inbox8/ render server-side)
  const page = await getWithCookies(
    `/${domain}/${encodeURIComponent(local)}`,
    jar
  );

  if (!page.body || page.status >= 400) {
    throw new Error(`generator.email menolak request (HTTP ${page.status})`);
  }

  // verifikasi alamat yang ter-render (format renderedCtx: "<domain>/<local>")
  const ctx = page.body.match(/renderedCtx="([^"]+)"/);
  let activeAddress = `${local}@${domain}`;
  if (ctx) {
    const [d, l] = ctx[1].replace(/\\\//g, "/").split("/");
    if (d && l) activeAddress = `${l}@${d}`;
  }

  const { messages, tableFound } = parseInboxHtml(page.body);

  return {
    provider: providerName,
    source: BASE_URL,
    query: email,
    address: activeAddress,
    domain,
    local,
    empty: tableFound && messages.length === 0,
    messages,
    scrapedAt: new Date().toISOString(),
  };
}

/**
 * Baca isi/source satu pesan (endpoint ?src=<mid> dari web asli).
 * @param {string} address
 * @param {string} mid
 * @returns {Promise<string>} HTML source email
 */
export async function messageSource(address, mid) {
  const { local, domain } = parseAddress(address);
  const home = await getWithCookies("/", null);
  const page = await getWithCookies(
    `/${domain}/${encodeURIComponent(local)}?src=${encodeURIComponent(mid)}`,
    home.cookieJar
  );
  return page.body;
}

/**
 * Baca banyak inbox sekaligus. Error per item dikumpulkan.
 */
export const inboxMany = (addresses) => scrapeMany(inbox, addresses);
