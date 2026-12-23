/**
 * Name: Provider Registry
 * Creator: HammXD
 * Code: https://raw.githubusercontent.com/hamzlinn/codeku-hammxd/main/src/providers.js
 * Saluran: https://whatsapp.com/channel/0029Vb8RLk6Bqbr1Wopspu3N
 * Note: error fix sendiri
 */

import * as savetube from "./savetube.js";
import * as tiktokio from "./tiktokio.js";
import * as snapinsta from "./snapinsta.js";
import * as savetubeco from "./savetubeco.js";
import * as spotify from "./spotify.js";
import * as instadlp from "./instadlp.js";
import * as kickstalk from "./kickstalk.js";
import * as xtweet from "./xtweet.js";
import * as mediafire from "./mediafire.js";

export const PROVIDERS = { savetube, tiktokio, snapinsta, savetubeco, spotify, instadlp, xtweet, mediafire, kickstalk };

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
  if (xtweet.canHandle(url)) return xtweet;
  if (mediafire.canHandle(url)) return mediafire;
  if (tiktokio.canHandle(url)) return tiktokio;
  if (instadlp.canHandle(url)) return instadlp;
  if (savetubeco.canHandle(url)) return savetubeco;
  if (spotify.canHandle(url)) return spotify;
  if (kickstalk.canHandle(url)) return kickstalk;
  if (savetube.canHandle(url)) return savetube;
  if (snapinsta.canHandle(url)) return snapinsta;
  throw new Error(
    `tidak ada provider yang mendukung URL: ${url} (didukung: tiktok.com, instagram.com, youtube.com, douyin.com, open.spotify.com)`
  );
}
