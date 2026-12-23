"use client";

import { useEffect, useRef } from "react";

/**
 * CodeThumb — thumbnail mockup OUTPUT per jenis snippet (neobrutal).
 * Digambar di canvas: chat utk IQC, kartu hasil utk downloader,
 * kartu profil utk stalk, deretan item utk inbox/list.
 * Deterministik + otomatis utk snippet baru, tanpa gambar eksternal.
 */

const INK = "#0a0a0a";

function kindOf(snippet) {
  const hay = `${(snippet.tags ?? []).join(" ")} ${snippet.title ?? ""}`.toLowerCase();
  if (/iqc|fake chat/.test(hay)) return "chat";
  if (/stalk/.test(hay)) return "profile";
  if (/inbox|email/.test(hay)) return "inbox";
  if (/preset/.test(hay)) return "list";
  return "download";
}

const ACCENT = {
  chat: "#90c2ff",
  download: "#ffd02f",
  profile: "#ff90e8",
  inbox: "#86eb89",
  list: "#90c2ff",
};

function roundRect(x, X, Y, W, H, r) {
  x.beginPath();
  x.moveTo(X + r, Y);
  x.arcTo(X + W, Y, X + W, Y + H, r);
  x.arcTo(X + W, Y + H, X, Y + H, r);
  x.arcTo(X, Y + H, X, Y, r);
  x.arcTo(X, Y, X + W, Y, r);
  x.closePath();
}

function panel(x, X, Y, W, H, r = 8) {
  x.save();
  x.shadowColor = INK;
  x.shadowOffsetX = 3;
  x.shadowOffsetY = 3;
  x.shadowBlur = 0;
  x.fillStyle = "#ffffff";
  roundRect(x, X, Y, W, H, r);
  x.fill();
  x.shadowColor = "transparent";
  x.lineWidth = 2;
  x.strokeStyle = INK;
  roundRect(x, X, Y, W, H, r);
  x.stroke();
  x.restore();
}

function label(x, text, X, Y, size = 10, color = INK, weight = "600") {
  x.fillStyle = color;
  x.font = `${weight} ${size}px "Plus Jakarta Sans", system-ui, sans-serif`;
  x.fillText(text, X, Y);
}

function pillBtn(x, text, X, Y, W, H = 18, bg = INK, fg = "#ffffff") {
  x.save();
  x.shadowColor = INK;
  x.shadowOffsetX = 2;
  x.shadowOffsetY = 2;
  x.shadowBlur = 0;
  x.fillStyle = bg;
  roundRect(x, X, Y, W, H, H / 2);
  x.fill();
  x.shadowColor = "transparent";
  x.lineWidth = 1.5;
  x.strokeStyle = INK;
  roundRect(x, X, Y, W, H, H / 2);
  x.stroke();
  label(x, text, X + 8, Y + H / 2 + 3.5, 9, fg, "700");
  x.restore();
}

/* ---- mockup per jenis ---- */

function drawChat(x, X, Y, W, H) {
  // bubble masuk (kiri, abu)
  x.fillStyle = "#e9e9ea";
  roundRect(x, X + 10, Y + 8, W * 0.52, 30, 12);
  x.fill();
  x.lineWidth = 1.5;
  x.strokeStyle = INK;
  roundRect(x, X + 10, Y + 8, W * 0.52, 30, 12);
  x.stroke();
  label(x, "halo, ini preset nya", X + 20, Y + 28, 9);
  // bubble keluar (kanan, biru)
  x.fillStyle = "#0a84ff";
  roundRect(x, X + W * 0.42, Y + 46, W * 0.5, 30, 12);
  x.fill();
  x.strokeStyle = INK;
  roundRect(x, X + W * 0.42, Y + 46, W * 0.5, 30, 12);
  x.stroke();
  label(x, "makasii udah share", X + W * 0.42 + 10, Y + 66, 9, "#ffffff");
  // input bar
  x.fillStyle = "#f1f1f1";
  roundRect(x, X + 10, Y + H - 26, W - 44, 20, 10);
  x.fill();
  x.strokeStyle = INK;
  roundRect(x, X + 10, Y + H - 26, W - 44, 20, 10);
  x.stroke();
  label(x, "iMessage", X + 20, Y + H - 12, 8, "#8e8e93", "400");
  x.fillStyle = "#0a84ff";
  x.beginPath();
  x.arc(X + W - 22, Y + H - 16, 10, 0, Math.PI * 2);
  x.fill();
  x.strokeStyle = INK;
  x.stroke();
}

function drawDownload(x, X, Y, W, H) {
  const rows = [
    ["video_1080p.mp4", "#90c2ff"],
    ["audio_320kbps.mp3", "#86eb89"],
  ];
  rows.forEach(([name, c], i) => {
    const rY = Y + 8 + i * 34;
    panel(x, X + 10, rY, W - 20, 28, 6);
    x.fillStyle = c;
    roundRect(x, X + 16, rY + 6, 16, 16, 4);
    x.fill();
    x.strokeStyle = INK;
    roundRect(x, X + 16, rY + 6, 16, 16, 4);
    x.stroke();
    label(x, name, X + 40, rY + 18, 9);
    pillBtn(x, "DL", X + W - 52, rY + 5, 34, 18);
  });
  label(x, "hasil: judul + semua link download", X + 10, Y + H - 8, 8, "#6b7280", "500");
}

function drawProfile(x, X, Y, W, H) {
  // avatar
  x.fillStyle = "#ffd02f";
  x.beginPath();
  x.arc(X + 30, Y + 32, 20, 0, Math.PI * 2);
  x.fill();
  x.lineWidth = 2;
  x.strokeStyle = INK;
  x.stroke();
  label(x, "@", X + 25, Y + 38, 16, INK, "700");
  label(x, "@username", X + 58, Y + 26, 11, INK, "700");
  label(x, "verified ✓", X + 58, Y + 42, 8, "#2563eb", "500");
  // stats
  const stats = [["2.1M", "followers"], ["312", "grup"], ["LIVE", "status"]];
  stats.forEach(([v, l], i) => {
    const bx = X + 10 + i * ((W - 20) / 3);
    panel(x, bx, Y + 58, (W - 30) / 3, 30, 6);
    label(x, v, bx + (W - 30) / 6 - 8, Y + 72, 9, INK, "700");
    label(x, l, bx + (W - 30) / 6 - 10, Y + 83, 7, "#6b7280", "500");
  });
  pillBtn(x, "Follow", X + 10, Y + H - 26, 70, 18, "#ff90e8", INK);
  label(x, "bio + sosmed lengkap", X + 90, Y + H - 13, 8, "#6b7280", "500");
}

function drawInbox(x, X, Y, W, H) {
  const rows = [
    "kode verifikasi: 48291",
    "welcome to your new inbox",
    "reset password diminta",
  ];
  rows.forEach((t, i) => {
    const rY = Y + 8 + i * 26;
    panel(x, X + 10, rY, W - 20, 22, 5);
    x.fillStyle = "#ffd02f";
    x.beginPath();
    x.arc(X + 22, rY + 11, 3.5, 0, Math.PI * 2);
    x.fill();
    label(x, t, X + 32, rY + 15, 8.5, "#374151", "500");
  });
  label(x, "inbox temporary, token page + signature", X + 10, Y + H - 8, 8, "#6b7280", "500");
}

function drawList(x, X, Y, W, H) {
  const rows = ["preset elitis", "preset velocity", "preset jj slowmo"];
  rows.forEach((t, i) => {
    const rY = Y + 8 + i * 26;
    panel(x, X + 10, rY, W - 20, 22, 5);
    label(x, t, X + 22, rY + 15, 8.5, "#374151", "600");
    pillBtn(x, "XML", X + W - 60, rY + 3, 40, 16, "#90c2ff", INK);
  });
  label(x, "minimal 10 preset unik per pencarian", X + 10, Y + H - 8, 8, "#6b7280", "500");
}

const DRAW = { chat: drawChat, download: drawDownload, profile: drawProfile, inbox: drawInbox, list: drawList };

export default function CodeThumb({ snippet }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const kind = kindOf(snippet ?? {});
    const dpr = window.devicePixelRatio || 1;
    const cssW = canvas.parentElement?.clientWidth || 320;
    const cssH = 150;
    canvas.width = cssW * dpr;
    canvas.height = cssH * dpr;
    canvas.style.width = cssW + "px";
    canvas.style.height = cssH + "px";
    const x = canvas.getContext("2d");
    x.scale(dpr, dpr);

    // latar krem kartu
    x.fillStyle = "#fffbEB";
    x.fillRect(0, 0, cssW, cssH);

    const X = 12, Y = 12, W = cssW - 24, H = cssH - 24;
    // strip header warna kategori + judul
    x.fillStyle = ACCENT[kind] ?? "#ffd02f";
    x.fillRect(X, Y, W, 24);
    x.lineWidth = 2;
    x.strokeStyle = INK;
    x.strokeRect(X, Y, W, 24);
    label(x, String(snippet?.file ?? "snippet.js").slice(0, 30), X + 8, Y + 16.5, 9, INK, "700");
    // mockup output
    panel(x, X, Y + 32, W, H - 32, 8);
    DRAW[kind]?.(x, X + 6, Y + 40, W - 12, H - 48);
  }, [snippet]);

  return (
    <div className="overflow-hidden rounded-t-xl border-b-2 border-black">
      <canvas ref={ref} aria-label={`mockup output ${snippet?.file ?? ""}`} role="img" />
    </div>
  );
}
