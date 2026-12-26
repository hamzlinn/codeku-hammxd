#!/usr/bin/env node
/**
 * Name: Scraper Hub CLI
 * Creator: HammXD
 * Base: codeku.hammxd.my.id
 * Code: https://codeku.hammxd.my.id/snippet/cli-multi-provider
 * Saluran: https://whatsapp.com/channel/0029Vb8RLk6Bqbr1Wopspu3N
 * Note: error fix sendiri
 */

import { PROVIDERS, pickProvider } from "./providers.js";
import * as genmail from "./genmail.js";
import * as robloxstalk from "./robloxstalk.js";
import * as genshinstalk from "./genshinstalk.js";
import * as mcstalk from "./mcstalk.js";
import * as iqc from "./iqc.js";
import * as amfinder from "./amfinder.js";
import * as kickstalk from "./kickstalk.js";
import * as igwatcher from "./igwatcher.js";
import * as svg2amxml from "./svg2amxml.js";
import * as ytdlp from "./ytdlp.js";
import * as xtweet from "./xtweet.js";
import { closeBrowser } from "./browser.js";
import { scrapeMany, saveJson, saveCsv, withRateLimitRetry } from "./util.js";
import { readFile, mkdir } from "node:fs/promises";
import path from "node:path";

const USAGE = `
scraper — ambil data & link download: TikTok, Instagram, YouTube, Douyin, Spotify, inbox temporary

Pakai:
  node src/cli.js <url> [url2 ...] [opsi]

Opsi:
  --json <file>       simpan hasil ke file JSON
  --csv <file>        simpan hasil ke file CSV
  --file <file>       baca daftar URL dari file (satu URL per baris, # = komentar)
  --provider <nama>   paksa provider: "savetube", "tiktokio", "snapinsta", "instadlp", "savetubeco", "spotify" (default: auto)
  --lang <kode>       bahasa request savetube (default: en)
  --search "<query>"  cari di Spotify (metadata: track/album/artist/playlist)
  --mail <alamat>     baca inbox temporary generator.email
  --roblox <username> stalk profil publik Roblox
  --genshin <uid>     stalk profil Genshin Impact (UID)
  --hsr <uid>         stalk profil Honkai: Star Rail (UID)
  --mc <username>     stalk akun Minecraft (skin, uuid)
  --mcserver <addr>   cek status server Minecraft (contoh: hypixel.net)
  --iqc "teks|12:23"  generate fake chat iPhone (IQC) — simpan PNG
  --out <file>        path output untuk --iqc (default: iqc-<timestamp>.png)
  --amfinder <url>    cari link preset Alight Motion dari video TikTok
  --kick <slug|url>   stalk channel Kick (followers, live, sosmed)
  --igwatch <user>    stalk IG publik: profil, posts, stories (via igwatcher)
  --ytdlp [n]         rilis yt-dlp terbaru (versi, changelog, link unduhan)
  --svg2am <file.svg> konversi SVG ke scene XML Alight Motion [--out file.xml]
  --limit <n>         batas hasil --search (default: 20)
  --help              tampilkan bantuan ini

Auto: tiktok.com -> tiktokio, instagram.com -> snapinsta,
youtube.com/youtu.be -> savetubeco, douyin.com -> savetube,
open.spotify.com -> spotify (metadata + preview 30s, TANPA download full).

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
    search: null,
    mail: null,
    roblox: null,
    genshin: null,
    hsr: null,
    mc: null,
    mcserver: null,
    iqc: null,
    out: null,
    amfinder: null,
    kick: null,
    igwatch: null,
    ytdlp: null,
    svg2am: null,
    limit: 20,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") opts.help = true;
    else if (a === "--json") opts.json = argv[++i];
    else if (a === "--csv") opts.csv = argv[++i];
    else if (a === "--file") opts.file = argv[++i];
    else if (a === "--lang") opts.lang = argv[++i];
    else if (a === "--provider") opts.provider = (argv[++i] ?? "").toLowerCase();
    else if (a === "--search") opts.search = argv[++i];
    else if (a === "--mail") opts.mail = argv[++i];
    else if (a === "--roblox") opts.roblox = argv[++i];
    else if (a === "--genshin") opts.genshin = argv[++i];
    else if (a === "--hsr") opts.hsr = argv[++i];
    else if (a === "--mc") opts.mc = argv[++i];
    else if (a === "--mcserver") opts.mcserver = argv[++i];
    else if (a === "--iqc") opts.iqc = argv[++i];
    else if (a === "--out") opts.out = argv[++i];
    else if (a === "--amfinder") opts.amfinder = argv[++i];
    else if (a === "--kick") opts.kick = argv[++i];
    else if (a === "--igwatch") opts.igwatch = argv[++i];
    else if (a === "--ytdlp") opts.ytdlp = argv[++i] ?? "1";
    else if (a === "--svg2am") opts.svg2am = argv[++i];
    else if (a === "--limit") opts.limit = Number(argv[++i]) || 20;
    else opts.urls.push(a);
  }
  return opts;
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

function printSearchResult(item, i) {
  console.log(`${String(i + 1).padStart(2)}. [${item.type}] ${item.name}`);
  console.log(`    ${item.url}`);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));

  if (opts.help || (opts.urls.length === 0 && !opts.file && !opts.search && !opts.mail && !opts.roblox && !opts.genshin && !opts.hsr && !opts.mc && !opts.mcserver && !opts.iqc && !opts.amfinder && !opts.kick && !opts.igwatch && opts.ytdlp === null && !opts.svg2am)) {
    console.log(USAGE);
    process.exit(opts.help ? 0 : 1);
  }

  // mode stalk genshin / hsr
  if (opts.genshin !== null || opts.hsr !== null) {
    const uid = opts.genshin ?? opts.hsr;
    if (typeof uid !== "string" || uid === "") {
      console.error("Error: --genshin/--hsr butuh UID, contoh: --genshin 700378771");
      process.exit(1);
    }
    const game = opts.genshin !== null ? "genshin" : "hsr";
    console.log(`Stalking UID ${uid} (${game}) ...`);
    const r = await genshinstalk.stalk(uid, { game });
    console.log(`Nickname   : ${r.nickname} (level ${r.level ?? "?"})`);
    if (r.signature) console.log(`Signature  : ${r.signature.slice(0, 100)}`);
    if (r.worldLevel != null) console.log(`World Level: ${r.worldLevel}`);
    if (r.achievements != null) console.log(`Achievement: ${r.achievements}`);
    if (r.spiralAbyss) console.log(`Abyss      : ${r.spiralAbyss}`);
    if (r.simulatedUniverse) console.log(`SU         : ${r.simulatedUniverse}`);
    console.log(`Region     : ${r.region ?? "?"}`);
    if (r.avatarUrl) console.log(`Avatar     : ${r.avatarUrl}`);
    await closeBrowser();
    return;
  }

  // mode stalk minecraft (akun)
  if (opts.mc !== null) {
    if (typeof opts.mc !== "string" || opts.mc === "") {
      console.error('Error: --mc butuh username, contoh: --mc "Notch"');
      process.exit(1);
    }
    console.log(`Stalking ${opts.mc} ...`);
    const r = await mcstalk.stalk(opts.mc);
    console.log(`Username : ${r.username}`);
    console.log(`UUID     : ${r.uuidDashed}`);
    console.log(`Skin     : ${r.skinUrl}`);
    if (r.capeUrl) console.log(`Cape     : ${r.capeUrl}`);
    console.log(`Avatar   : ${r.avatarUrl}`);
    await closeBrowser();
    return;
  }

  // mode cek server minecraft
  if (opts.mcserver !== null) {
    if (typeof opts.mcserver !== "string" || opts.mcserver === "") {
      console.error('Error: --mcserver butuh alamat, contoh: --mcserver "hypixel.net"');
      process.exit(1);
    }
    console.log(`Cek server ${opts.mcserver} ...`);
    const r = await mcstalk.server(opts.mcserver);
    console.log(`Online  : ya`);
    console.log(`Pemain  : ${r.players}`);
    console.log(`Versi   : ${r.version ?? "?"} (${r.software ?? "?"})`);
    if (r.motd) console.log(`MOTD    : ${r.motd.replace(/\n/g, " | ")}`);
    await closeBrowser();
    return;
  }

  // mode IQC — generate fake chat iPhone
  if (opts.iqc !== null && opts.iqc !== undefined) {
    if (typeof opts.iqc !== "string" || opts.iqc === "") {
      console.error('Error: --iqc butuh teks, contoh: --iqc "halo|12:23"');
      process.exit(1);
    }
    console.log("Generate IQC ...");
    const r = await iqc.generateToFile(opts.iqc, opts.out ?? undefined);
    console.log(`Tersimpan : ${r.path}`);
    console.log(`Teks      : ${r.body}`);
    console.log(`Jam       : ${r.time}`);
    console.log(`Ukuran    : ${(r.bytes / 1024).toFixed(0)} KB`);
    await closeBrowser();
    return;
  }

  // mode AM Preset Finder
  if (opts.amfinder !== null && opts.amfinder !== undefined) {
    if (typeof opts.amfinder !== "string" || opts.amfinder === "") {
      console.error('Error: --amfinder butuh URL TikTok, contoh: --amfinder "https://www.tiktok.com/@user/video/123"');
      process.exit(1);
    }
    console.log("Mencari preset Alight Motion ...");
    const r = await amfinder.scrape(opts.amfinder);
    console.log(`Video     : ${r.video.title?.slice(0, 80) ?? r.video.id}`);
    console.log(`Author    : ${r.video.author ?? "?"}`);
    console.log(`Preset    : ${r.found} buah`);
    for (const p of r.presets) console.log(`  - ${p.url}`);
    await closeBrowser();
    return;
  }

  // mode kick stalker
  if (opts.kick !== null && opts.kick !== undefined) {
    if (typeof opts.kick !== "string" || opts.kick === "") {
      console.error('Error: --kick butuh slug, contoh: --kick "xqc"');
      process.exit(1);
    }
    console.log(`Stalking ${opts.kick} ...`);
    const r = await kickstalk.stalk(opts.kick);
    console.log(`Channel   : ${r.channel.username}${r.channel.verified ? " ✓" : ""}`);
    console.log(`Followers : ${r.channel.followers?.toLocaleString("id-ID") ?? "?"}`);
    if (r.channel.bio) console.log(`Bio       : ${r.channel.bio.slice(0, 100)}`);
    const soc = Object.entries(r.socials).filter(([, v]) => v);
    if (soc.length) console.log(`Sosmed    : ${soc.map(([k, v]) => `${k}: ${v}`).join(" | ")}`);
    if (r.live) {
      console.log(`LIVE      : ${r.livestream.title}`);
      console.log(`Penonton  : ${r.livestream.viewers} | Kategori: ${r.livestream.categories.join(", ")}`);
      for (const l of r.links) console.log(`  - [${l.type} ${l.quality}] ${l.url.slice(0, 80)}`);
    } else {
      console.log(`Status    : offline${r.recentCategories.length ? ` | kategori terakhir: ${r.recentCategories.join(", ")}` : ""}`);
    }
    await closeBrowser();
    return;
  }

  // mode SVG -> XML Alight Motion
  if (opts.svg2am !== null && opts.svg2am !== undefined) {
    if (typeof opts.svg2am !== "string" || opts.svg2am === "") {
      console.error('Error: --svg2am butuh file SVG, contoh: --svg2am "logo.svg"');
      process.exit(1);
    }
    console.log(`Konversi ${opts.svg2am} ...`);
    const svg = await readFile(opts.svg2am, "utf8");
    const opt = opts.out ? { title: opts.out.replace(/\.xml$/i, "") } : {};
    const r = svg2amxml.convert(svg, opt);
    const outPath = opts.out ?? opts.svg2am.replace(/\.svg$/i, "") + ".xml";
    await mkdir(path.dirname(outPath), { recursive: true }).catch(() => {});
    const { writeFile } = await import("node:fs/promises");
    await writeFile(outPath, r.xml, "utf8");
    console.log(`Shapes    : ${r.shapesParsed} | ukuran: ${r.size.width}x${r.size.height}`);
    if (r.skipped) console.log(`Dilewati  : ${r.skipped} (belum didukung v1)`);
    console.log(`Tersimpan : ${outPath}`);
    await closeBrowser();
    return;
  }

  // mode yt-dlp release tracker
  if (opts.ytdlp !== null && opts.ytdlp !== undefined) {
    const count = Number(opts.ytdlp) || 1;
    console.log(`Mengambil ${count} rilis yt-dlp terbaru ...`);
    const r = await ytdlp.latest({ count });
    for (const rel of r.releases) {
      console.log(`\n[yt-dlp ${rel.version}] ${rel.publishedAt?.slice(0, 10) ?? ""}`);
      for (const d of rel.downloads) console.log(`  - ${d.name} (${d.size}) ${d.url.slice(0, 60)}...`);
      if (rel.changelog.length) {
        console.log("  changelog:");
        for (const c of rel.changelog.slice(0, 5)) console.log(`    ${c.slice(0, 90)}`);
      }
    }
    await closeBrowser();
    return;
  }

  // mode igwatcher
  if (opts.igwatch !== null && opts.igwatch !== undefined) {
    if (typeof opts.igwatch !== "string" || opts.igwatch === "") {
      console.error('Error: --igwatch butuh username, contoh: --igwatch "instagram"');
      process.exit(1);
    }
    console.log(`Stalking IG ${opts.igwatch} ...`);
    const r = await igwatcher.scrape(opts.igwatch);
    const p = r.profile ?? {};
    console.log(`Akun     : ${p.username ?? r.query}${p.verified ? " ✓" : ""}`);
    if (p.followers) console.log(`Followers: ${Number(p.followers).toLocaleString("id-ID")}`);
    if (p.private != null) console.log(`Private  : ${p.private ? "ya" : "tidak"}`);
    console.log(`Posts    : ${r.live.posts} media | Stories: ${r.live.stories ?? "-"}`);
    for (const l of r.links.slice(0, 8)) console.log(`  - [${l.type}] ${l.label} ${l.url.slice(0, 60)}`);
    if (r.links.length > 8) console.log(`  ... +${r.links.length - 8} lagi`);
    await closeBrowser();
    return;
  }

  // mode stalk roblox
  if (opts.roblox !== null && opts.roblox !== undefined) {
    if (typeof opts.roblox !== "string" || opts.roblox === "") {
      console.error('Error: --roblox butuh username, contoh: --roblox "builderman"');
      process.exit(1);
    }
    console.log(`Stalking ${opts.roblox} ...`);
    const r = await robloxstalk.stalk(opts.roblox);
    console.log(`Username    : ${r.user.username} (${r.user.displayName})`);
    console.log(`Terverifies : ${r.user.verified ? "ya" : "tidak"}`);
    console.log(`Gabung      : ${(r.user.created || "?").slice(0, 10)}`);
    console.log(`Temen       : ${r.stats.friends ?? "?"} | Followers: ${r.stats.followers ?? "?"} | Grup: ${r.stats.groups}`);
    if (r.user.description) console.log(`Bio         : ${r.user.description.slice(0, 120)}`);
    if (r.groups.length) {
      console.log("Grup        :");
      for (const g of r.groups.slice(0, 5)) console.log(`  - ${g.name} (${g.role})`);
    }
    if (r.thumbnails.headshot) console.log(`Avatar      : ${r.thumbnails.headshot}`);
    await closeBrowser();
    return;
  }

  // mode pembaca inbox generator.email
  if (opts.mail !== null && opts.mail !== undefined) {
    if (typeof opts.mail !== "string" || opts.mail === "") {
      console.error('Error: --mail butuh alamat, contoh: --mail "nama@somoj.com"');
      process.exit(1);
    }
    console.log(`Membaca inbox ${opts.mail} ...`);
    const r = await genmail.inbox(opts.mail);
    console.log(`Alamat aktif : ${r.address}`);
    if (r.empty) {
      console.log("Inbox masih kosong.");
      console.log("Catatan: kirim email ke alamat itu, lalu jalankan lagi perintah ini.");
    } else {
      r.messages.forEach((msg, i) => {
        console.log(`${i + 1}. [${msg.time || "?"}] ${msg.from}`);
        console.log(`   ${msg.subject}`);
        if (msg.id) console.log(`   id: ${msg.id} (baca isi: module messageSource)`);
      });
      console.log(`\n${r.messages.length} pesan.`);
    }
    await closeBrowser();
    return;
  }

  // mode pencarian Spotify
  if (opts.search !== null && opts.search !== undefined) {
    if (typeof opts.search !== "string" || opts.search === "") {
      console.error('Error: --search butuh query, contoh: --search "rick astley"');
      process.exit(1);
    }
    console.log(`Mencari "${opts.search}" di Spotify ...`);
    const results = await spotify.search(opts.search, { limit: opts.limit });
    results.forEach((r, i) => printSearchResult(r, i));
    console.log(`\n${results.length} hasil. Ambil metadata satu URL dengan:`);
    console.log(`  node src/cli.js "${results[0]?.url}"`);
    if (opts.json) {
      await mkdir(path.dirname(opts.json), { recursive: true });
      await saveJson(results, opts.json);
      console.log(`JSON tersimpan  : ${opts.json}`);
    }
    if (opts.csv) {
      await mkdir(path.dirname(opts.csv), { recursive: true });
      // search result bukan item links; simpan sebagai kolom tunggal via saveJson-style CSV sederhana
      const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
      const rows = ["type,id,name,url", ...results.map((r) => [r.type, r.id, r.name, r.url].map(esc).join(","))];
      const { writeFile } = await import("node:fs/promises");
      await writeFile(opts.csv, rows.join("\n") + "\n", "utf8");
      console.log(`CSV tersimpan   : ${opts.csv}`);
    }
    await closeBrowser();
    return;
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
