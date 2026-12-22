"use client";

import { useState } from "react";
import Link from "next/link";

/**
 * Pencarian & filter koleksi snippet — client-side, instan.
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
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cari snippet: tiktok, instagram, aes, inbox..."
          aria-label="Cari snippet"
          className="w-full rounded-xl border border-border bg-card px-4 py-2.5 text-sm placeholder:text-muted-fg/60"
        />
        <select
          value={tag}
          onChange={(e) => setTag(e.target.value)}
          aria-label="Filter tag"
          className="rounded-xl border border-border bg-card px-3 py-2.5 font-mono text-xs"
        >
          {tags.map((t) => (
            <option key={t} value={t}>
              {t === "semua" ? "semua tag" : t}
            </option>
          ))}
        </select>
      </div>

      <p className="mt-3 font-mono text-xs text-muted-fg" aria-live="polite">
        {filtered.length} snippet
      </p>

      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((s) => (
          <li key={s.slug}>
            <Link
              href={`/snippet/${s.slug}`}
              className="block h-full rounded-xl border border-border bg-card p-5 transition-colors hover:border-accent/60"
            >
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
              <h2 className="mt-3 text-sm font-semibold leading-snug">
                {s.title}
              </h2>
              <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-muted-fg">
                {s.desc}
              </p>
              <p className="mt-3 font-mono text-[10px] text-muted-fg">
                src/{s.file} · baca selengkapnya →
              </p>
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
