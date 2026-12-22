"use client";

import { useState } from "react";

/**
 * Blok kode dengan tombol salin — gaya halaman snippet.
 * "use client" karena pakai clipboard.
 */
export default function CodeBlock({ code, label = "kode" }) {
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

  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <div className="flex items-center justify-between border-b border-border bg-card px-4 py-2">
        <span className="font-mono text-xs text-muted-fg">{label}</span>
        <button
          type="button"
          onClick={copy}
          className="rounded-md border border-border px-2.5 py-1 font-mono text-xs text-muted-fg transition-colors hover:border-accent hover:text-accent"
        >
          {copied ? "tersalin ✓" : "Salin Kode"}
        </button>
      </div>
      <pre className="code-dark overflow-x-auto p-5 font-mono text-xs leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}
