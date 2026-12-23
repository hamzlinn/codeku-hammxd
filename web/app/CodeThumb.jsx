"use client";

import { useEffect, useRef } from "react";

/**
 * CodeThumb — thumbnail mini code editor, digambar di canvas dari
 * baris-baris kode yang ter-embed saat build. Repo private tetap aman.
 */
export default function CodeThumb({ preview = [], file = "snippet.js" }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const cssW = canvas.parentElement.clientWidth || 320;
    const cssH = 170;
    canvas.width = cssW * dpr;
    canvas.height = cssH * dpr;
    canvas.style.width = cssW + "px";
    canvas.style.height = cssH + "px";
    const x = canvas.getContext("2d");
    x.scale(dpr, dpr);

    // latar editor
    x.fillStyle = "#0a0e13";
    x.fillRect(0, 0, cssW, cssH);

    // title bar + 3 titik jendela
    x.fillStyle = "rgba(255,255,255,0.06)";
    x.fillRect(0, 0, cssW, 26);
    const dots = ["#ff5f56", "#ffbd2e", "#27c93f"];
    dots.forEach((c, i) => {
      x.beginPath();
      x.arc(14 + i * 14, 13, 4, 0, Math.PI * 2);
      x.fillStyle = c;
      x.fill();
    });
    x.fillStyle = "#9aa7b4";
    x.font = "10px ui-monospace, monospace";
    x.fillText(file, 58, 17);

    // garis kode
    x.font = "10px ui-monospace, monospace";
    const lh = 13.5;
    let y = 26 + 16;
    const maxLines = Math.floor((cssH - 26 - 10) / lh);
    const lines = (preview.length ? preview : [""]).slice(0, maxLines);
    lines.forEach((line, i) => {
      const t = line.replace(/\t/g, "  ");
      // pewarnaan sederhana: baris komentar/header -> redup, "Name:" -> aksen
      if (/^\s*(\/\*|\*|\/\/)/.test(t)) {
        x.fillStyle = "#6e7d8d";
      } else if (/^\s*\*?\s*(Name|Creator|Base|Code|Saluran):/.test(t)) {
        x.fillStyle = "#7ee787";
      } else if (/^\s*(import|export|const|function|async)/.test(t)) {
        x.fillStyle = "#c8a6ff";
      } else {
        x.fillStyle = "#dbe5ee";
      }
      // nomor baris
      x.fillStyle = "rgba(255,255,255,0.18)";
      x.fillText(String(i + 1).padStart(2, " "), 12, y);
      x.fillStyle = x.fillStyle; // (di-set ulang di bawah)
      const isComment = /^\s*(\/\*|\*|\/\/)/.test(t);
      const isMeta = /^\s*\*?\s*(Name|Creator|Base|Code|Saluran):/.test(t);
      const isKeyword = /^\s*(import|export|const|function|async)/.test(t);
      x.fillStyle = isComment
        ? "#6e7d8d"
        : isMeta
          ? "#7ee787"
          : isKeyword
            ? "#c8a6ff"
            : "#dbe5ee";
      x.fillText(t.slice(0, 64), 34, y);
      y += lh;
    });

    // gradasi fade di bawah biar terasa "berlanjut"
    const grad = x.createLinearGradient(0, cssH - 40, 0, cssH);
    grad.addColorStop(0, "rgba(10,14,19,0)");
    grad.addColorStop(1, "rgba(10,14,19,0.95)");
    x.fillStyle = grad;
    x.fillRect(0, cssH - 40, cssW, 40);
  }, [preview, file]);

  return (
    <div className="overflow-hidden rounded-t-xl border-b border-2 border-black">
      <canvas ref={ref} aria-label={`preview kode ${file}`} role="img" />
    </div>
  );
}
