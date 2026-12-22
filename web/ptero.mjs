#!/usr/bin/env node
/**
 * ptero.mjs — Launcher khusus Pterodactyl panel / NAT VPS.
 *
 * Panel Pterodactyl (egg Node.js) cuma bisa "node <file>", jadi file ini
 * mengerjakan semuanya berurutan, sekali di awal lalu cepat di boot berikutnya:
 *   1. npm install        (kalau node_modules belum ada)
 *   2. next build         (kalau .next/BUILD_ID belum ada)
 *   3. next start         di 0.0.0.0:$SERVER_PORT (port dari panel)
 *
 * Catatan:
 * - Chromium headless tidak tersedia di container panel (tidak ada akses apt),
 *   jadi SCRAPER_DISABLE_BROWSER otomatis di-set 1 — provider fetch tetap
 *   jalan normal (tiktokio, instadlp, savetube, spotify metadata).
 * - Kalau update kode dari GitHub: hapus folder .next lewat File Manager
 *   supaya build diulang, terus restart server.
 */

import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));

const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { cwd: here, stdio: "inherit" });
  if (r.status !== 0) {
    console.error(`[ptero] gagal: ${cmd} ${args.join(" ")}`);
    process.exit(r.status ?? 1);
  }
};

// Port: panel Pterodactyl set SERVER_PORT (NAT VPS: ini port eksternal kamu)
const port = process.env.SERVER_PORT || process.env.PORT || 3000;
process.env.SCRAPER_DISABLE_BROWSER ??= "1";

console.log(`[ptero] launcher Scraper Hub — port ${port}`);

if (!existsSync(path.join(here, "node_modules"))) {
  console.log("[ptero] npm install (sekali di awal, 1-2 menit, sabar yaa)...");
  run("npm", ["install", "--no-audit", "--no-fund", "--include=dev"]);
} else {
  console.log("[ptero] node_modules sudah ada, skip install");
}

if (!existsSync(path.join(here, ".next", "BUILD_ID"))) {
  console.log("[ptero] next build (sekali di awal)...");
  run("npm", ["run", "build"]);
} else {
  console.log("[ptero] build sudah ada, skip build");
}

console.log(`[ptero] menjalankan next start di 0.0.0.0:${port}`);
const nextBin = path.join(here, "node_modules", "next", "dist", "bin", "next");
const child = spawn(process.execPath, [nextBin, "start", "-H", "0.0.0.0", "-p", String(port)], {
  stdio: "inherit",
  cwd: here,
});
child.on("exit", (code) => process.exit(code ?? 0));
