"use client";

import { useState } from "react";

/**
 * Blok kode dengan tombol salin + unduh — gaya halaman snippet.
 * "use client" karena pakai clipboard dan blob download.
 * Unduhan dibuat dari kode yang sudah ter-embed di halaman, jadi tetap
 * bekerja walaupun repo GitHub nya private.
 */
export default function CodeBlock({ code, label = "kode", filename = null }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard bisa ditolak */
    }
  };

  const download = () => {
    const blob = new Blob([code], { type: "text/javascript;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename ?? (label.replace(/[^\w.-]/g, "_") || "snippet.js");
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-2 border-black">
      <div className="flex items-center justify-between border-b border-2 border-black bg-card px-4 py-2">
        <span className="font-mono text-xs text-muted-fg">{label}</span>
        <div className="flex gap-2">
          {filename && (
            <button
              type="button"
              onClick={download}
              className="rounded-md border border-2 border-black px-2.5 py-1 font-mono text-xs text-muted-fg transition-colors hover:shadow-[3px_3px_0_#0a0a0a] hover:-translate-y-0.5"
            >
              Download .js
            </button>
          )}
          <button
            type="button"
            onClick={copy}
            className="rounded-md border border-2 border-black px-2.5 py-1 font-mono text-xs text-muted-fg transition-colors hover:shadow-[3px_3px_0_#0a0a0a] hover:-translate-y-0.5"
          >
            {copied ? "tersalin ✓" : "Salin Kode"}
          </button>
        </div>
      </div>
      <pre className="code-dark overflow-x-auto p-5 font-mono text-xs leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}
