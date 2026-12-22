/**
 * browser.js — Helper browser headless (Playwright) untuk situs yang
 * dilindungi Cloudflare challenge, seperti snapinsta.to.
 *
 * Butuh:
 *   1. package `playwright-core` (tanpa download browser)
 *   2. binary Chromium, dicari otomatis di urutan ini:
 *      - env SNAPINSTA_CHROME_PATH / CHROME_PATH
 *      - ~/.cache/ms-playwright/chromium-123/chrome-linux/chrome  (hasil `playwright install chromium`)
 *      - `which chromium|chromium-browser|google-chrome`
 */

import { existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

/** Cari path executable Chromium di sistem ini */
export function findChromium() {
  const candidates = [];

  if (process.env.SNAPINSTA_CHROME_PATH) candidates.push(process.env.SNAPINSTA_CHROME_PATH);
  if (process.env.CHROME_PATH) candidates.push(process.env.CHROME_PATH);

  // cache playwright: ambil versi chromium paling baru
  const pwCache = join(homedir(), ".cache", "ms-playwright");
  if (existsSync(pwCache)) {
    const dirs = readdirSync(pwCache)
      .filter((d) => d.startsWith("chromium-") && !d.includes("headless"))
      .sort()
      .reverse();
    for (const dir of dirs) {
      for (const sub of ["chrome-linux64/chrome", "chrome-linux/chrome"]) {
        candidates.push(join(pwCache, dir, sub));
      }
    }
  }

  // chromium dari sistem
  try {
    candidates.push(
      execFileSync("which", ["chromium", "chromium-browser", "google-chrome"], {
        encoding: "utf8",
      }).trim()
    );
  } catch {
    /* tidak ada */
  }

  return candidates.find((p) => p && existsSync(p)) ?? null;
}

const LAUNCH_ARGS = [
  "--no-sandbox",
  "--disable-blink-features=AutomationControlled",
];

/**
 * Apakah provider berbasis browser tersedia di environment ini?
 * false saat SCRAPER_DISABLE_BROWSER=1 (serverless seperti Vercel/Ptero).
 */
export function isBrowserAvailable() {
  return process.env.SCRAPER_DISABLE_BROWSER !== "1";
}

/** Launch browser sekali, dipakai ulang untuk semua request berikutnya */
let browserPromise = null;

export async function getBrowser() {
  // Di serverless (Vercel dll) Chromium tidak bisa jalan — kasih error jelas
  if (process.env.SCRAPER_DISABLE_BROWSER === "1") {
    throw new Error(
      "provider ini butuh Chromium headless dan tidak tersedia di deployment " +
        "serverless. Jalankan secara lokal (npm run dev) atau gunakan provider " +
        "lain yang berbasis fetch."
    );
  }
  if (!browserPromise) browserPromise = launch();
  return browserPromise;
}

async function launch() {
  const executablePath = findChromium();
  if (!executablePath) {
    throw new Error(
      "Chromium tidak ditemukan. Install dengan `npx playwright install chromium` " +
        "atau set env SNAPINSTA_CHROME_PATH ke path chrome/chromium."
    );
  }
  // import malas + webpackIgnore: webpack tidak perlu resolve playwright-core
  // saat build (module ada di node_modules root, dipakai hanya runtime lokal)
  const { chromium } = await import(/* webpackIgnore: true */ "playwright-core");
  return chromium.launch({ executablePath, headless: true, args: LAUNCH_ARGS });
}

/**
 * Buka halaman dan tunggu Cloudflare challenge selesai.
 * @param {string} url
 * @param {{ timeoutMs?: number }} [opts]
 * @returns {Promise<{ page: import('playwright-core').Page, close: () => Promise<void> }>}
 */
export async function openPastChallenge(url, opts = {}) {
  const { timeoutMs = 45000 } = opts;
  const browser = await getBrowser();
  const ctx = await browser.newContext({
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
    locale: "en-US",
    viewport: { width: 1366, height: 900 },
  });
  const page = await ctx.newPage();

  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForFunction(
      () => !document.title.includes("Just a moment"),
      { timeout: timeoutMs }
    );
  } catch (err) {
    await ctx.close();
    throw new Error(
      `gagal melewati Cloudflare challenge di ${url}: ${err.message.slice(0, 120)}`
    );
  }

  return {
    page,
    close: async () => {
      await ctx.close().catch(() => {});
    },
  };
}

/** Tutup browser (dipanggil saat CLI selesai) */
export async function closeBrowser() {
  if (browserPromise) {
    const browser = await browserPromise;
    await browser.close().catch(() => {});
    browserPromise = null;
  }
}
