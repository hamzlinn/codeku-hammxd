"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import CodeThumb from "./CodeThumb.jsx";

/**
 * Pencarian & filter koleksi snippet — client-side, instan.
 * Chip kategori otomatis mengikuti tag semua snippet: tambah snippet baru
 * dengan tag baru, chip nya muncul sendiri tanpa ubah komponen ini.
 *
 * Fitur share: link #snippet-<slug> membuka arsip dan langsung melompat
 * ke kartu kode nya dengan sorotan.
 */
export default function SearchFilter({ snippets }) {
  const [q, setQ] = useState("");
  const [tag, setTag] = useState("semua");
  const [highlight, setHighlight] = useState(null);
  const [shared, setShared] = useState(null);

  // buka link dengan #snippet-<slug> -> lompat ke kartu + sorot
  useEffect(() => {
    const hash = window.location.hash.replace("#", "");
    if (!hash.startsWith("snippet-")) return;
    setHighlight(hash);
    const el = document.getElementById(hash);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    const t = setTimeout(() => setHighlight(null), 2500);
    return () => clearTimeout(t);
  }, []);

  const shareSnippet = async (slug) => {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/#snippet-${slug}`
      );
      setShared(slug);
      setTimeout(() => setShared(null), 1500);
    } catch {
      /* clipboard bisa ditolak */
    }
  };

  const tags = ["semua", ...new Set(snippets.flatMap((s) => s.tags))];
  const needle = q.toLowerCase().trim();
  // terbaru di atas: entry terakhir di daftar = paling baru
  const ordered = [...snippets].reverse();
  const filtered = ordered.filter((s) => {
    const matchTag = tag === "semua" || s.tags.includes(tag);
    const matchQ =
      !needle ||
      s.title.toLowerCase().includes(needle) ||
      s.desc.toLowerCase().includes(needle) ||
      s.file.toLowerCase().includes(needle) ||
      s.tags.some((t) => t.toLowerCase().includes(needle));
    return matchTag && matchQ;
  });

  return (
    <div>
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Cari snippet: tiktok, instagram, aes, inbox..."
        aria-label="Cari snippet"
        className="glass w-full rounded-full px-5 py-2.5 text-sm placeholder:text-muted-fg/60"
      />

      {/* chip kategori — otomatis dari tag semua snippet */}
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filter kategori">
        {tags.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTag(t)}
            aria-pressed={tag === t}
            className={`rounded-full px-3.5 py-1.5 font-mono text-[11px] transition-colors ${
              tag === t
                ? "bg-foreground font-semibold text-background"
                : "glass text-muted-fg hover:text-foreground"
            }`}
          >
            {t === "semua" ? "Semua" : t}
          </button>
        ))}
      </div>

      <p className="mt-4 font-mono text-xs text-muted-fg" aria-live="polite">
        {filtered.length} snippet
      </p>

      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((s) => {
          const cardId = `snippet-${s.slug}`;
          return (
            <li
              key={s.slug}
              id={cardId}
              className={`relative scroll-mt-24 rounded-xl transition-all ${
                highlight === cardId
                  ? "ring-2 ring-accent ring-offset-2 ring-offset-background"
                  : ""
              }`}
            >
              <button
                type="button"
                onClick={() => shareSnippet(s.slug)}
                aria-label={`Bagikan tautan ${s.title}`}
                className="glass absolute bottom-3 right-3 z-10 rounded-full px-3 py-1.5 font-mono text-[10px] text-muted-fg transition-colors hover:text-accent"
              >
                {shared === s.slug ? "tautan tersalin ✓" : "Bagikan"}
              </button>
              <Link
                href={`/snippet/${s.slug}`}
                className="glass block h-full overflow-hidden rounded-xl transition-colors hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#0a0a0a]"
              >
                <CodeThumb preview={s.preview} file={s.file} />
                <div className="p-4 pb-10">
                  <div className="flex flex-wrap gap-1.5">
                    {s.tags.map((t) => (
                      <span
                        key={t}
                        className="rounded-full border-2 border-black bg-[#ffd02f] px-2 py-0.5 font-mono text-[10px] font-semibold text-black"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                  <h2 className="mt-2.5 text-sm font-semibold leading-snug">
                    {s.title}
                  </h2>
                </div>
              </Link>
            </li>
          );
        })}
        {filtered.length === 0 && (
          <li className="col-span-full rounded-xl border border-2 border-black bg-card p-8 text-center text-sm text-muted-fg">
            Tidak ada snippet yang cocok dengan pencarian kamu.
          </li>
        )}
      </ul>
    </div>
  );
}
