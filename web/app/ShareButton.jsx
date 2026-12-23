"use client";

import { useState } from "react";

/** Tombol Share — salin URL halaman ini ke clipboard. */
export default function ShareButton() {
  const [copied, setCopied] = useState(false);

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard bisa ditolak */
    }
  };

  return (
    <button
      type="button"
      onClick={share}
      className="rounded-lg border border-2 border-black bg-card px-4 py-2 text-muted-fg transition-colors hover:shadow-[3px_3px_0_#0a0a0a] hover:-translate-y-0.5"
    >
      {copied ? "tautan tersalin ✓" : "Share"}
    </button>
  );
}
