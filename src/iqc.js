/**
 * Name: IQC — iPhone Chat Generator
 * Creator: HammXD
 * Base: codeku.hammxd.my.id
 * Code: https://codeku.hammxd.my.id/snippet/iqc
 * Saluran: https://whatsapp.com/channel/0029Vb8RLk6Bqbr1Wopspu3N
 * Note: error fix sendiri
 *
 * Self-contained: output SVG, tanpa API eksternal, tanpa dependency.
 */

import { writeFile } from "node:fs/promises";

const W = 941;
const H = 1671;
const BEZEL = 30;
const SCREEN = { x: BEZEL, y: BEZEL, w: W - BEZEL * 2, h: H - BEZEL * 2 };
const FONT = `-apple-system, "SF Pro Text", "Segoe UI", "Helvetica Neue", Arial, sans-serif`;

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

/** Escape teks untuk SVG */
const esc = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

/**
 * Parse input gaya bot: "teks", "teks|12:23", atau teks reply.
 * Mode multi-bubble: pesan dipisah ";" dengan prefix "me:" / "them:".
 * Contoh: "me:halo;them:halo juga|12:23"
 */
export function parseIqc(raw, quotedText = "") {
  const text = String(raw || "").trim();
  const fromReply = String(quotedText || "").trim();

  let chatPart = text || fromReply;
  let time = nowTimeWIB();

  if (chatPart.includes("|")) {
    const parts = chatPart.split("|").map((s) => s.trim());
    chatPart = parts[0] || fromReply;
    if (parts[1]) time = parts[1].slice(0, 8);
  }

  if (chatPart.includes(";")) {
    // multi-bubble
    const messages = chatPart
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => {
        const m = s.match(/^(me|them|aku|dia)\s*:\s*([\s\S]+)$/i);
        if (!m) return { from: "them", text: s.slice(0, 400) };
        const from = /^(me|aku)$/i.test(m[1]) ? "me" : "them";
        return { from, text: m[2].slice(0, 400) };
      });
    return { messages, time, body: messages.map((m) => m.text).join(" / ") };
  }

  // single-bubble (kompatibel bot lama): pesan masuk dari "dia"
  const body = chatPart.slice(0, 400);
  return {
    messages: body ? [{ from: "them", text: body }] : [],
    time,
    body,
  };
}

/* ---- SVG helpers ---- */

function bubblePath(x, y, w, h, from) {
  const r = 30;
  const tail = 22;
  // bubble dengan ekor di sisi pengirim (kiri = them, kanan = me)
  if (from === "them") {
    return `M${x + r},${y}
      h${w - r * 2 - tail} a${r},${r} 0 0 1 ${r},${r}
      v${h - r * 2} a${r},${r} 0 0 1 -${r},${r}
      h${-(w - r * 2 - tail - 14)}
      l${-(tail - 14)},${6} l0,${-6 + 2}
      a${r},${r} 0 0 1 -${r - tail},${-(r - 2)}
      v${-(h - r * 2 - 2)}
      a${r},${r} 0 0 1 ${r},${-r} z`;
  }
  return `M${x + r},${y}
    h${w - r * 2 - tail} a${r},${r} 0 0 1 ${r},${r}
    v${h - r * 2 - 2}
    a${r},${r} 0 0 1 ${-(r - tail)},${r - 2}
    l0,${-6 + 2} l${-(tail - 14)},${-6}
    h${-(w - r * 2 - tail - 14)}
    a${r},${r} 0 0 1 -${r},${-r}
    v${-(h - r * 2)}
    a${r},${r} 0 0 1 ${r},${-r} z`;
}

function textLinesSvg(text, x, y, maxWidth, color) {
  // bungkus teks kasar per ~34 karakter (tanpa pengukur font)
  const lines = [];
  for (const raw of String(text).split("\n")) {
    let rest = raw;
    while (rest.length > 34) {
      let cut = rest.lastIndexOf(" ", 34);
      if (cut < 20) cut = 34;
      lines.push(rest.slice(0, cut));
      rest = rest.slice(cut).trim();
    }
    lines.push(rest);
  }
  const lh = 42;
  const tspans = lines
    .map(
      (l, i) =>
        `<tspan x="${x}" dy="${i === 0 ? 0 : lh}">${esc(l)}</tspan>`
    )
    .join("");
  return { svg: `<text x="${x}" y="${y + 34}" font-family='${FONT}' font-size="30" fill="${color}">${tspans}</text>`, lines, lh };
}

/* ---- Generator utama ---- */

/**
 * Generate SVG fake chat iMessage (dark mode).
 * @param {string} raw  input: "teks|jam" single, atau "me:x;them:y|jam" multi
 * @param {{ quotedText?: string, contact?: string }} [opts]
 * @returns {Promise<{ svg: string, body: string, time: string, messages: Array }>}
 */
export async function generate(raw, opts = {}) {
  const parsed = parseIqc(raw, opts.quotedText);
  if (parsed.messages.length === 0) {
    throw new Error('teks kosong — isi teks dulu: --iqc "halo|12:23"');
  }

  const contact = opts.contact ?? "Messages";
  const time = parsed.time;

  // ---- layar ----
  const parts = [];
  parts.push(
    `<rect x="${SCREEN.x}" y="${SCREEN.y}" width="${SCREEN.w}" height="${SCREEN.h}" rx="90" fill="#050505"/>`
  );

  // ---- status bar ----
  const sbY = SCREEN.y + 52;
  parts.push(
    `<text x="${SCREEN.x + SCREEN.w / 2}" y="${sbY}" font-family='${FONT}' font-size="30" font-weight="600" fill="#f4f4f5" text-anchor="middle">${esc(time)}</text>`
  );
  // sinyal (4 bar), wifi (arc sederhana), baterai
  const rx = SCREEN.x + SCREEN.w - 60;
  for (let i = 0; i < 4; i++) {
    parts.push(
      `<rect x="${rx - 88 + i * 12}" y="${sbY - (6 + i * 5)}" width="7" height="${6 + i * 5}" rx="2" fill="#f4f4f5"/>`
    );
  }
  parts.push(
    `<rect x="${rx + 6}" y="${sbY - 18}" width="52" height="24" rx="7" stroke="rgba(255,255,255,0.5)" stroke-width="2.5" fill="none"/>`,
    `<rect x="${rx + 10}" y="${sbY - 14}" width="36" height="16" rx="4" fill="#f4f4f5"/>`,
    `<rect x="${rx + 60}" y="${sbY - 12}" width="3" height="12" rx="1.5" fill="rgba(255,255,255,0.5)"/>`
  );

  // ---- header kontak ----
  const headY = SCREEN.y + 128;
  parts.push(
    `<circle cx="${SCREEN.x + SCREEN.w / 2}" cy="${headY}" r="44" fill="#3a3a3c"/>`,
    `<text x="${SCREEN.x + SCREEN.w / 2}" y="${headY + 14}" font-family='${FONT}' font-size="40" fill="#f4f4f5" text-anchor="middle">${esc(contact.slice(0, 1).toUpperCase())}</text>`,
    `<text x="${SCREEN.x + SCREEN.w / 2}" y="${headY + 92}" font-family='${FONT}' font-size="30" font-weight="500" fill="#f4f4f5" text-anchor="middle">${esc(contact)}</text>`,
    `<text x="${SCREEN.x + SCREEN.w / 2}" y="${headY + 128}" font-family='${FONT}' font-size="24" fill="#8e8e93" text-anchor="middle">&#8250;</text>`,
    `<line x1="${SCREEN.x}" y1="${headY + 152}" x2="${SCREEN.x + SCREEN.w}" y2="${headY + 152}" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>`
  );

  // ---- label waktu tengah ----
  let curY = headY + 210;
  parts.push(
    `<text x="${SCREEN.x + SCREEN.w / 2}" y="${curY}" font-family='${FONT}' font-size="24" fill="#8e8e93" text-anchor="middle">Hari ini ${esc(time)}</text>`
  );
  curY += 60;

  // ---- bubbles ----
  const maxBubbleW = SCREEN.w * 0.72;
  const pad = 26;
  let prevFrom = null;

  for (const msg of parsed.messages) {
    const isMe = msg.from === "me";
    const info = textLinesSvg(msg.text, 0, 0, maxBubbleW - pad * 2, "#ffffff");
    const textLines = info.lines;
    const nLines = Math.max(textLines.length, 1);
    const longest = Math.max(...textLines.map((l) => l.length), 8);
    const bubbleH = nLines * info.lh + pad * 1.5;
    const bw = Math.min(maxBubbleW, longest * 15.5 + pad * 2);
    const bx = isMe
      ? SCREEN.x + SCREEN.w - pad - bw
      : SCREEN.x + pad;
    const by = curY;

    // kelompok: ekor hanya jika pengirim berubah
    const tail = prevFrom !== msg.from;
    const fill = isMe ? "#0a84ff" : "#26262a";
    if (tail) {
      parts.push(
        `<path d="${bubblePath(bx, by, bw, bubbleH, msg.from)}" fill="${fill}" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>`
      );
    } else {
      parts.push(
        `<rect x="${bx}" y="${by}" width="${bw}" height="${bubbleH}" rx="30" fill="${fill}" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>`
      );
    }

    const clipId = `clip-${curY}`;
    parts.push(
      `<clipPath id="${clipId}"><rect x="${bx}" y="${by}" width="${bw}" height="${bubbleH}" rx="28"/></clipPath>`
    );
    parts.push(
      `<g clip-path="url(#${clipId})">${textLinesSvg(msg.text, bx + pad, by, bw - pad * 2, "#ffffff").svg}</g>`
    );

    curY += bubbleH + 18;
    prevFrom = msg.from;
  }

  // ---- input bar ----
  const ibH = 110;
  const ibY = SCREEN.y + SCREEN.h - ibH - 20;
  parts.push(
    `<line x1="${SCREEN.x}" y1="${ibY - 18}" x2="${SCREEN.x + SCREEN.w}" y2="${ibY - 18}" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>`,
    `<rect x="${SCREEN.x + 24}" y="${ibY}" width="${SCREEN.w - 150}" height="72" rx="36" fill="#1c1c1e" stroke="rgba(255,255,255,0.15)" stroke-width="1.5"/>`,
    `<text x="${SCREEN.x + 56}" y="${ibY + 46}" font-family='${FONT}' font-size="30" fill="#8e8e93">iMessage</text>`,
    `<circle cx="${SCREEN.x + SCREEN.w - 62}" cy="${ibY + 36}" r="36" fill="#0a84ff"/>`,
    `<path d="M${SCREEN.x + SCREEN.w - 74},${ibY + 36} l24,0 m-9,-10 l10,10 l-10,10" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
  );

  // ---- bungkus phone frame ----
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family='${FONT}'>` +
    `<rect x="0" y="0" width="${W}" height="${H}" rx="120" fill="#000000"/>` +
    parts.join("") +
    `</svg>`;

  return { svg, body: parsed.body, time, messages: parsed.messages };
}

/**
 * Generate + simpan ke file .svg
 * @param {string} raw
 * @param {string} [outPath]  default: iqc-<timestamp>.svg
 */
export async function generateToFile(raw, outPath, opts = {}) {
  const r = await generate(raw, opts);
  const path = outPath ?? `iqc-${Date.now()}.svg`;
  const bytes = Buffer.byteLength(r.svg, "utf8");
  await writeFile(path, r.svg, "utf8");
  return { ...r, path, bytes };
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
