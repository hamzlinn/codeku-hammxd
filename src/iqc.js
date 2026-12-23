/**
 * Name: IQC — iPhone Chat Generator
 * Creator: HammXD
 * Base: apiii-xrina(.)my.id
 * Code: https://codeku.hammxd.my.id/snippet/iqc
 * Saluran: https://whatsapp.com/channel/0029Vb8RLk6Bqbr1Wopspu3N
 * Note: error fix sendiri
 */

import { writeFile } from "node:fs/promises";

const API = "https://apiii-xrina.my.id/canvas/iqc";
const UA = "HaimiyaMD/1.0";

/** Jam WIB sekarang (fallback lokal kalau timezone gagal) */
export function nowTimeWIB() {
  try {
    return new Date().toLocaleTimeString("id-ID", {
      timeZone: "Asia/Jakarta",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  } catch {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }
}

/**
 * Parse input gaya bot: "teks", "teks|12:23", atau teks kosong (pakai jam sekarang).
 * @param {string} raw  input mentah
 * @param {string} [quotedText]  teks reply (opsional, ala bot WA)
 */
export function parseIqc(raw, quotedText = "") {
  const text = String(raw || "").trim();
  const fromReply = String(quotedText || "").trim();

  let body = "";
  let time = nowTimeWIB();

  if (text.includes("|")) {
    const parts = text.split("|").map((s) => s.trim());
    body = parts[0] || fromReply;
    if (parts[1]) time = parts[1];
  } else if (text) {
    body = text;
  } else {
    body = fromReply;
  }

  return {
    body: body.slice(0, 400),
    time: time.slice(0, 8),
  };
}

/**
 * Generate gambar IQC (fake chat iPhone) via API Xrina.
 * @param {string} raw  input "teks" atau "teks|12:23"
 * @param {{ quotedText?: string }} [opts]
 * @returns {Promise<{ buffer: Buffer, body: string, time: string, bytes: number }>}
 */
export async function generate(raw, opts = {}) {
  const parsed = parseIqc(raw, opts.quotedText);

  if (!parsed.body) {
    throw new Error("teks kosong — isi teks dulu: --iqc \"halo|12:23\"");
  }

  const url =
    `${API}?text=${encodeURIComponent(parsed.body)}` +
    `&time=${encodeURIComponent(parsed.time)}`;

  const res = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "image/*,*/*" },
  });

  if (!res.ok) throw new Error(`API HTTP ${res.status}`);

  const data = Buffer.from(await res.arrayBuffer());
  const ctype = String(res.headers.get("content-type") ?? "");

  if (data.byteLength < 500) {
    throw new Error(`respon API terlalu kecil (${data.byteLength} bytes)`);
  }
  if (/json|text\/html|text\/plain/i.test(ctype)) {
    throw new Error(
      "API tidak mengembalikan gambar: " + data.toString("utf8").slice(0, 150)
    );
  }

  return { buffer: data, body: parsed.body, time: parsed.time, bytes: data.byteLength };
}

/**
 * Generate + simpan ke file.
 * @param {string} raw
 * @param {string} [outPath]  path output (default: iqc-<timestamp>.png)
 */
export async function generateToFile(raw, outPath) {
  const r = await generate(raw);
  const path = outPath ?? `iqc-${Date.now()}.png`;
  await writeFile(path, r.buffer);
  return { ...r, path };
}

/** Generate banyak sekaligus: array input, error per item dikumpulkan */
export async function generateMany(inputs) {
  const results = [];
  for (const input of inputs) {
    try {
      results.push({ ok: true, data: await generate(input) });
    } catch (err) {
      results.push({ ok: false, input, error: err.message });
    }
  }
  return results;
}
