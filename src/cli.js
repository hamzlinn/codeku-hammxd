#!/usr/bin/env node
/**
 * cli.js — Command line interface untuk savetube-scraper.
 *
 * Contoh pakai:
 *   node src/cli.js "https://www.tiktok.com/@user/video/123"
 *   node src/cli.js "url1" "url2" --json hasil.json --csv hasil.csv
 *   node src/cli.js --file daftar-url.txt --json hasil.json
 */

import { scrape, scrapeMany, saveJson, saveCsv } from "./savetube.js";
import { readFile, mkdir } from "node:fs/promises";
import path from "node:path";

const USAGE = `
savetube-scraper — ambil data video & link download dari savetube.io

Pakai:
  node src/cli.js <url> [url2 ...] [opsi]

Opsi:
  --json <file>   simpan hasil ke file JSON
  --csv <file>    simpan hasil ke file CSV
  --file <file>   baca daftar URL dari file (satu URL per baris)
  --lang <kode>   bahasa request (default: en)
  --help          tampilkan bantuan ini

Contoh:
  node src/cli.js "https://vt.tiktok.com/xxxx/"
  node src/cli.js "url1" "url2" --json hasil.json --csv hasil.csv
`;

function parseArgs(argv) {
  const opts = { urls: [], json: null, csv: null, file: null, lang: "en" };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") opts.help = true;
    else if (a === "--json") opts.json = argv[++i];
    else if (a === "--csv") opts.csv = argv[++i];
    else if (a === "--file") opts.file = argv[++i];
    else if (a === "--lang") opts.lang = argv[++i];
    else if (a === "https://savetube.io/en/home") continue; // bantu default
    else opts.urls.push(a);
  }
  return opts;
}

function printItem(item) {
  console.log(`\nJudul    : ${item.title || "(kosong)"}`);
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

  console.log(`Scraping ${opts.urls.length} URL ...`);

  let output;
  if (opts.urls.length === 1) {
    output = await scrape(opts.urls[0], { lang: opts.lang });
    printItem(output);
  } else {
    const results = await scrapeMany(opts.urls, { lang: opts.lang });
    const ok = results.filter((r) => r.ok);
    const fail = results.filter((r) => !r.ok);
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
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});
