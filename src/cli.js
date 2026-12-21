#!/usr/bin/env node
/**
 * cli.js — Command line interface untuk scraper multi-provider.
 *
 * Contoh pakai:
 *   node src/cli.js "https://www.tiktok.com/@user/video/123"
 *   node src/cli.js "url1" "url2" --json hasil.json --csv hasil.csv
 *   node src/cli.js "url" --provider savetube
 */

import * as savetube from "./savetube.js";
import * as tiktokio from "./tiktokio.js";
import * as snapinsta from "./snapinsta.js";
import * as savetubeco from "./savetubeco.js";
import { closeBrowser } from "./browser.js";
import { scrapeMany, saveJson, saveCsv, withRateLimitRetry } from "./util.js";
import { readFile, mkdir } from "node:fs/promises";
import path from "node:path";

const PROVIDERS = { savetube, tiktokio, snapinsta, savetubeco };

const USAGE = `
scraper — ambil data video & link download (savetube.io & tiktokio.com)

Pakai:
  node src/cli.js <url> [url2 ...] [opsi]

Opsi:
  --json <file>       simpan hasil ke file JSON
  --csv <file>        simpan hasil ke file CSV
  --file <file>       baca daftar URL dari file (satu URL per baris, # = komentar)
  --provider <nama>   paksa provider: "savetube", "tiktokio", "snapinsta", atau "savetubeco" (default: auto)
  --lang <kode>       bahasa request savetube (default: en)
  --help              tampilkan bantuan ini

Auto: tiktok.com -> tiktokio, instagram.com -> snapinsta,
youtube.com/youtu.be -> savetubeco, douyin.com -> savetube.

Contoh:
  node src/cli.js "https://vt.tiktok.com/xxxx/"
  node src/cli.js "url1" "url2" --json hasil.json --csv hasil.csv
  node src/cli.js --file daftar-url.txt --json hasil.json
`;

function parseArgs(argv) {
  const opts = {
    urls: [],
    json: null,
    csv: null,
    file: null,
    lang: "en",
    provider: "auto",
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") opts.help = true;
    else if (a === "--json") opts.json = argv[++i];
    else if (a === "--csv") opts.csv = argv[++i];
    else if (a === "--file") opts.file = argv[++i];
    else if (a === "--lang") opts.lang = argv[++i];
    else if (a === "--provider") opts.provider = (argv[++i] ?? "").toLowerCase();
    else opts.urls.push(a);
  }
  return opts;
}

/** Pilih provider untuk satu URL */
function pickProvider(url, requested) {
  if (requested !== "auto") {
    const mod = PROVIDERS[requested];
    if (!mod) {
      throw new Error(
        `provider tidak dikenal: "${requested}" (pilihan: ${Object.keys(PROVIDERS).join(", ")})`
      );
    }
    if (!mod.canHandle(url)) {
      throw new Error(`${requested} tidak mendukung URL: ${url}`);
    }
    return mod;
  }
  // auto: tiap platform ke provider spesialis nya
  if (tiktokio.canHandle(url)) return tiktokio;
  if (snapinsta.canHandle(url)) return snapinsta;
  if (savetubeco.canHandle(url)) return savetubeco;
  if (savetube.canHandle(url)) return savetube;
  throw new Error(
    `tidak ada provider yang mendukung URL: ${url} (didukung: tiktok.com, instagram.com, youtube.com, douyin.com)`
  );
}

function printItem(item) {
  console.log(`\nProvider : ${item.provider}`);
  console.log(`Judul    : ${item.title || "(kosong)"}`);
  console.log(`URL      : ${item.query}`);
  if (item.thumbnail) console.log(`Thumbnail: ${item.thumbnail}`);
  console.log(`Link (${item.links.length}):`);
  for (const link of item.links) {
    console.log(`  - [${link.type}${link.quality ? " " + link.quality : ""}] ${link.url}`);
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));

  if (opts.help || (opts.urls.length === 0 && !opts.file)) {
    console.log(USAGE);
    process.exit(opts.help ? 0 : 1);
  }

  if (opts.file) {
    const content = await readFile(opts.file, "utf8");
    for (const line of content.split(/\r?\n/)) {
      const url = line.trim();
      if (url && !url.startsWith("#")) opts.urls.push(url);
    }
  }

  console.log(`Scraping ${opts.urls.length} URL (provider: ${opts.provider}) ...`);

  let output;
  if (opts.urls.length === 1) {
    const mod = pickProvider(opts.urls[0], opts.provider);
    output = await mod.scrape(opts.urls[0], { lang: opts.lang });
    printItem(output);
  } else {
    // kelompokkan per provider supaya tiap URL diproses provider yang tepat
    const results = [];
    const groups = new Map(); // mod -> [{ index, url }]
    for (const [i, url] of opts.urls.entries()) {
      try {
        const mod = pickProvider(url, opts.provider);
        if (!groups.has(mod)) groups.set(mod, []);
        groups.get(mod).push({ index: i, url });
      } catch (err) {
        results[i] = { ok: false, url, error: err.message };
      }
    }

    for (const [mod, items] of groups) {
      const sub = await scrapeMany(withRateLimitRetry(mod.scrape), items.map((it) => it.url), {
        lang: opts.lang,
      });
      for (const [j, r] of sub.entries()) {
        results[items[j].index] = r;
      }
    }

    const ok = results.filter((r) => r?.ok);
    const fail = results.filter((r) => r && !r.ok);
    for (const r of ok) printItem(r.data);
    for (const r of fail) console.error(`\nGAGAL: ${r.url}\n  ${r.error}`);
    console.log(`\nSelesai: ${ok.length} sukses, ${fail.length} gagal.`);
    output = results;
  }

  if (opts.json) {
    await mkdir(path.dirname(opts.json), { recursive: true });
    await saveJson(output, opts.json);
    console.log(`JSON tersimpan  : ${opts.json}`);
  }
  if (opts.csv) {
    await mkdir(path.dirname(opts.csv), { recursive: true });
    await saveCsv(output, opts.csv);
    console.log(`CSV tersimpan   : ${opts.csv}`);
  }

  await closeBrowser();
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});
