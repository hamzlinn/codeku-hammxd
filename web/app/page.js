import Link from "next/link";
import { Header, Footer } from "./chrome.jsx";
import { SNIPPETS, rawUrl } from "./snippets.js";

export const metadata = {
  title: "Koleksi Snippet — Scraper Hub",
};

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="flex-1">
        {/* Kepala koleksi */}
        <section className="border-b border-border bg-card">
          <div className="mx-auto max-w-5xl px-4 py-12">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Koleksi Snippet — Scraper Hub
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-fg">
              Kumpulan kode scraper multi-platform: TikTok, Instagram, YouTube,
              Douyin, Spotify, dan inbox temporary. Semua siap copas: lihat
              kode aslinya, salin, atau unduh langsung.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 font-mono text-xs">
              <Link
                href="/dashboard"
                className="rounded-lg bg-accent px-4 py-2 font-semibold text-on-accent transition-opacity hover:opacity-90"
              >
                Coba Dashboard →
              </Link>
              <a
                href="https://github.com/hamzlinn/codeku-hammxd"
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-border bg-card px-4 py-2 text-muted-fg transition-colors hover:border-accent hover:text-accent"
              >
                GitHub ↗
              </a>
            </div>
          </div>
        </section>

        {/* Grid koleksi */}
        <section className="mx-auto max-w-5xl px-4 py-12">
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {SNIPPETS.map((s) => (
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
          </ul>
        </section>

        {/* API publik */}
        <section className="border-t border-border bg-card">
          <div className="mx-auto max-w-5xl px-4 py-12">
            <h2 className="font-mono text-lg font-semibold">
              API publik — tanpa key
            </h2>
            <p className="mt-1 text-sm text-muted-fg">
              Endpoint dashboard ini terbuka: kirim JSON, dapat hasil scrape.
            </p>
            <div className="code-dark mt-5 overflow-x-auto rounded-xl p-5 font-mono text-xs leading-relaxed">
              <code>{`curl -X POST ${"https://codeku.hammxd.my.id"}/api/scrape \\
  -H "Content-Type: application/json" \\
  --data '{"url":"https://vt.tiktok.com/xxxx/"}'`}</code>
            </div>
            <p className="mt-3 text-xs text-muted-fg">
              Gunakan dengan bijak — hormati rate limit dan ToS layanan
              masing-masing.
            </p>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
