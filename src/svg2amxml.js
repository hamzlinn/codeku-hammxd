/**
 * Name: SVG ke XML Alight Motion
 * Creator: HammXD
 * Base: codeku.hammxd.my.id
 * Code: https://codeku.hammxd.my.id/snippet/svg-to-am-xml
 * Saluran: https://whatsapp.com/channel/0029Vb8RLk6Bqbr1Wopspu3N
 * Note: error fix sendiri
 *
 * Self-contained: SVG → scene XML Alight Motion (amver 106, mengikuti
 * skema komunitas alight-motion-xml-schema). Mendukung rect, circle,
 * ellipse (via scale), dan line. Path/polygon/text: belum di v1.
 */

import { writeFile } from "node:fs/promises";
import { scrapeMany } from "./util.js";

const DURATION = 2000;
const FPS = 30;
const AMVER = 106;
const FFVER = 101;
const INK = "#0a0a0a";

/** Warna SVG → #AARRGGBB (format AM) */
function toAmColor(fill, opacity = 1) {
  if (!fill || fill === "none" || fill === "currentColor") return null;
  const a = Math.round((Number(opacity) || 1) * 255)
    .toString(16)
    .padStart(2, "0")
    .toUpperCase();
  let m = fill.match(/^#([0-9a-f]{6})$/i);
  if (m) return `#${a}${m[1].toUpperCase()}`;
  m = fill.match(/^#([0-9a-f]{3})$/i);
  if (m) {
    const [r, g, b] = m[1].split("");
    return `#${a}${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  m = fill.match(/^rgba?\((\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,/]\s*([\d.]+))?\)$/i);
  if (m) {
    const alpha =
      m[4] != null ? Math.round(Number(m[4]) * 255) : 255;
    return `#${alpha.toString(16).padStart(2, "0").toUpperCase()}${Number(m[1])
      .toString(16)
      .padStart(2, "0")
      .toUpperCase()}${Number(m[2]).toString(16).padStart(2, "0").toUpperCase()}${Number(m[3])
      .toString(16)
      .padStart(2, "0")
      .toUpperCase()}`;
  }
  const named = {
    black: "000000", white: "ffffff", red: "ff0000", blue: "0000ff",
    green: "008000", yellow: "ffff00", orange: "ff8800",
  };
  return named[fill.toLowerCase()] ? `#${a}${named[fill.toLowerCase()]}` : null;
}

/** Ambil atribut dari satu tag SVG (nama atribut boleh mengandung angka/titik) */
function attrsOf(tag) {
  const a = {};
  for (const m of tag.matchAll(/([a-zA-Z0-9:._-]+)\s*=\s*"([^"]*)"/g)) {
    a[m[1]] = m[2];
  }
  for (const m of tag.matchAll(/([a-zA-Z0-9:._-]+)\s*=\s*'([^']*)'/g)) {
    a[m[1]] = a[m[1]] ?? m[2];
  }
  return a;
}

const f6 = (n) => Number(n).toFixed(6);
const n0 = (v, d = 0) => Number(v) || d;

/** Konversi isi SVG → daftar <shape> scene XML AM */
function svgToShapes(svg) {
  const shapes = [];
  const unsupported = { path: 0, polygon: 0, polyline: 0, text: 0, image: 0 };
  let idCounter = 0;

  const push = ({ s, label, cx, cy, color, props, rotation, scaleY }) => {
    idCounter += 1;
    const lines = [
      `  <shape id="${idCounter}" label="${label.slice(0, 60)}" startTime="0" endTime="${DURATION}" fillType="color" s="${s}">`,
      `    <transform>`,
      `      <location value="${f6(cx)},${f6(cy)}" />`,
    ];
    if (scaleY != null && scaleY !== 1) {
      lines.push(`      <scale value="1.000000,${f6(scaleY)}" />`);
    }
    if (rotation != null && rotation !== 0) {
      lines.push(`      <rotation type="float" value="${f6(rotation)}" />`);
    }
    lines.push(`    </transform>`);
    lines.push(`    <fillColor value="${color}" />`);
    for (const [name, type, value] of props) {
      lines.push(`      <property name="${name}" type="${type}" value="${value}" />`);
    }
    lines.push(`  </shape>`);
    shapes.push(lines.join("\n"));
  };

  const addShape = (a, kind, geo) => {
    const color = toAmColor(
      geo.strokeOnly ? a.stroke ?? a.fill : a.fill,
      a["fill-opacity"] ?? a.opacity ?? 1
    );
    if (!color) return;
    push({
      s: kind.s,
      label: kind.label(geo),
      cx: geo.cx,
      cy: geo.cy,
      color,
      props: kind.props(geo),
      rotation: geo.rotation,
      scaleY: geo.scaleY,
    });
  };

  for (const m of svg.matchAll(/<(rect|circle|ellipse|line)\b([^>]*)>/g)) {
    const kind = m[1];
    const a = attrsOf(m[0]);

    if (kind === "rect") {
      const w = n0(a.width);
      const h = n0(a.height);
      if (w <= 0 || h <= 0) continue;
      addShape(a, { s: ".rect", label: () => `rect ${Math.round(w)}x${Math.round(h)}`, props: () => [["size", "vec2", `${f6(w)},${f6(h)}`]] }, {
        cx: n0(a.x) + w / 2,
        cy: n0(a.y) + h / 2,
      });
    } else if (kind === "circle") {
      const r = n0(a.r);
      if (r <= 0) continue;
      addShape(a, { s: ".circle", label: () => `circle r=${Math.round(r)}`, props: () => [["radius", "float", f6(r)]] }, {
        cx: n0(a.cx),
        cy: n0(a.cy),
      });
    } else if (kind === "ellipse") {
      const rx = n0(a.rx);
      const ry = n0(a.ry);
      if (rx <= 0 || ry <= 0) continue;
      addShape(a, { s: ".circle", label: () => `ellipse ${Math.round(rx)}x${Math.round(ry)}`, props: () => [["radius", "float", f6(rx)]] }, {
        cx: n0(a.cx),
        cy: n0(a.cy),
        scaleY: ry / rx,
      });
    } else if (kind === "line") {
      const x1 = n0(a.x1), y1 = n0(a.y1), x2 = n0(a.x2), y2 = n0(a.y2);
      const len = Math.hypot(x2 - x1, y2 - y1);
      if (len <= 0) continue;
      const thick = n0(a["stroke-width"], 4);
      addShape(a, { s: ".rect", label: () => "line", props: () => [["size", "vec2", `${f6(len)},${f6(thick)}`]] }, {
        cx: (x1 + x2) / 2,
        cy: (y1 + y2) / 2,
        rotation: (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI,
        strokeOnly: true,
      });
    }

    void addShape; // (definisi di atas dipakai via closure)
  }

  for (const kind of Object.keys(unsupported)) {
    unsupported[kind] = (svg.match(new RegExp(`<${kind}[\\s>]`, "g")) ?? []).length;
  }

  return { shapes, unsupported };
}

/** Ukuran kanvas dari atribut root svg / viewBox */
function svgSize(svg) {
  const root = svg.match(/<svg[^>]*>/)?.[0] ?? "";
  const a = attrsOf(root);
  let w = parseFloat(a.width) || 0;
  let h = parseFloat(a.height) || 0;
  const vb = (a.viewBox ?? "").split(/[\s,]+/).map(Number);
  if ((!w || !h) && vb.length === 4) {
    w = w || vb[2];
    h = h || vb[3];
  }
  return { w: w > 0 ? Math.round(w) : 1080, h: h > 0 ? Math.round(h) : 1080 };
}

/** Susun dokumen scene lengkap */
export function convert(svgInput, opts = {}) {
  const input = String(svgInput ?? "");
  if (!input.includes("<svg")) {
    throw new Error('input bukan SVG — tag <svg> tidak ditemukan');
  }

  const { w, h } = svgSize(input);
  const { shapes, unsupported } = svgToShapes(input);

  if (shapes.length === 0) {
    const parts = Object.entries(unsupported)
      .filter(([, n]) => n > 0)
      .map(([k, n]) => `${k}(${n})`)
      .join(", ");
    throw new Error(
      "tidak ada shape yang didukung di v1 (rect/circle/ellipse/line)" +
        (parts ? ` — ditemukan: ${parts}` : "")
    );
  }

  const skipped = Object.entries(unsupported)
    .filter(([, n]) => n > 0)
    .map(([k, n]) => `${k}×${n}`)
    .join(", ");

  const xml = `<scene title="${(opts.title ?? "SVG Import").replace(/[<>&"]/g, "")}"
       width="${w}" height="${h}"
       exportWidth="${w}" exportHeight="${h}"
       bgcolor="#FF0F141A"
       totalTime="${DURATION}"
       fps="${FPS}"
       modifiedTime="${Date.now()}"
       amver="${AMVER}"
       ffver="${FFVER}"
       am="com.alightcreative.motion/5.0.0"
       amplatform="android">

${shapes.join("\n\n")}

</scene>`;

  return { xml, shapesParsed: shapes.length, unsupported, size: { width: w, height: h }, skipped };
}

/** Konversi + simpan ke file .xml */
export async function convertToFile(svgInput, outPath, opts = {}) {
  const r = convert(svgInput, opts);
  const path = outPath ?? `am-scene-${Date.now()}.xml`;
  await writeFile(path, r.xml, "utf8");
  return { ...r, path };
}

/** Konversi banyak SVG sekaligus (array string). Error per item dikumpulkan. */
export const convertMany = (svgInputs) => scrapeMany(convert, svgInputs);
