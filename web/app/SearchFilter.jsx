"use client";

import { useState } from "react";
import Link from "next/link";
import CodeThumb from "./CodeThumb.jsx";

/**
 * Pencarian & filter koleksi snippet — client-side, instan.
 * Chip kategori otomatis mengikuti tag semua snippet: tambah snippet baru
 * dengan tag baru, chip nya muncul sendiri tanpa ubah komponen ini.
 */
export default function SearchFilter({ snippets }) {
  const [q, setQ] = useState("");
  const [tag, setTag] = useState("semua");

  const tags = ["semua", ...new Set(snippets.flatMap((s) => s.tags))];
  const needle = q.toLowerCase().trim();
  const filtered = snippets.filter((s) => {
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
        {filtered.map((s) => (
          <li key={s.slug}>
            <Link
              href={`/snippet/${s.slug}`}
              className="glass block h-full overflow-hidden rounded-xl transition-colors hover:border-accent/60"
            >
              <CodeThumb preview={s.preview} file={s.file} />
              <div className="p-4">
                <div className="flex flex-wrap gap-1.5">
                  {s.tags.map((t) => (
                    <span
                      key={t}
                      className="rounded-full bg-accent/10 px-2 py-0.5 font-mono text-[10px] text-accent"
                    >
                      {t}
                    </span>
                  ))}
                </div>
                <h2 className="mt-2.5 text-sm font-semibold leading-snug">
                  {s.title}
                </h2>
                <p className="mt-2 font-mono text-[10px] text-muted-fg">
                  src/{s.file}
                </p>
              </div>
            </Link>
          </li>
        ))}
        {filtered.length === 0 && (
          <li className="col-span-full rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-fg">
            Tidak ada snippet yang cocok dengan pencarian kamu.
          </li>
        )}
      </ul>
    </div>
  );
}
