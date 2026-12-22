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
    <div className="overflow-hidden rounded-xl border border-border">
      <div className="flex items-center justify-between border-b border-border bg-card px-4 py-2">
        <span className="font-mono text-xs text-muted-fg">{label}</span>
        <div className="flex gap-2">
          {filename && (
            <button
              type="button"
              onClick={download}
              className="rounded-md border border-border px-2.5 py-1 font-mono text-xs text-muted-fg transition-colors hover:border-accent hover:text-accent"
            >
              Download .js
            </button>
          )}
          <button
            type="button"
            onClick={copy}
            className="rounded-md border border-border px-2.5 py-1 font-mono text-xs text-muted-fg transition-colors hover:border-accent hover:text-accent"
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
