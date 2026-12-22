/**
 * providers.js — Registry semua provider + auto-routing.
 * Dipakai bersama oleh CLI (src/cli.js) dan web API (web/app/api/scrape/route.js)
 * supaya logika pemilihan provider nggak dobel.
 */

import * as savetube from "./savetube.js";
import * as tiktokio from "./tiktokio.js";
import * as snapinsta from "./snapinsta.js";
import * as savetubeco from "./savetubeco.js";
import * as spotify from "./spotify.js";
import * as instadlp from "./instadlp.js";

export const PROVIDERS = { savetube, tiktokio, snapinsta, savetubeco, spotify, instadlp };

/**
 * Pilih provider untuk satu URL.
 * @param {string} url
 * @param {string} requested  "auto" atau nama provider
 * @returns {object} module provider (punya .scrape, .canHandle, .providerName)
 */
export function pickProvider(url, requested = "auto") {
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
  // instagram -> instadlp (plain fetch, metadata lengkap), fallback snapinsta
  if (tiktokio.canHandle(url)) return tiktokio;
  if (instadlp.canHandle(url)) return instadlp;
  if (savetubeco.canHandle(url)) return savetubeco;
  if (spotify.canHandle(url)) return spotify;
  if (savetube.canHandle(url)) return savetube;
  if (snapinsta.canHandle(url)) return snapinsta;
  throw new Error(
    `tidak ada provider yang mendukung URL: ${url} (didukung: tiktok.com, instagram.com, youtube.com, douyin.com, open.spotify.com)`
  );
}
