import Link from "next/link";
import { Header, Footer } from "./chrome.jsx";
import SearchFilter from "./SearchFilter.jsx";
import { SNIPPETS } from "./snippets.js";

export const metadata = {
  title: "HammXD Code — Kumpulan snippet scraper",
};

const EKOSISTEM = [
  {
    href: "/",
    title: "Arsip Kode",
    desc: "cari, filter, preview, dan salin snippet",
    internal: true,
  },
  {
    href: "/request",
    title: "Request Kode",
    desc: "minta script atau modul baru ke admin",
    internal: true,
  },
  {
    href: "/owner",
    title: "Owner",
    desc: "profil creator & link komunitas",
    internal: true,
  },
  {
    href: "/api-docs",
    title: "HammXD API",
    desc: "rest api gratis & dokumentasi",
    internal: true,
  },
  {
    href: "https://whatsapp.com/channel/0029Vb8RLk6Bqbr1Wopspu3N",
    title: "Channel WhatsApp",
    desc: "kabar & update terbaru",
    internal: false,
  },
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="flex-1">
        {/* Intro */}
        <section className="border-b border-border bg-card">
          <div className="mx-auto max-w-5xl px-4 py-10">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              HAMMXD CODE
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-fg">
              cari, filter, preview, dan salin snippet scraper multi-platform:
              TikTok, Instagram, YouTube, Douyin, Spotify, dan inbox temporary.
              Semua kode asli, siap copas.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs font-mono">
              <Link
                href="/dashboard"
                className="rounded-lg bg-foreground px-4 py-2 font-semibold text-background transition-opacity hover:opacity-85"
              >
                Coba Dashboard →
              </Link>
              <a
                href="https://whatsapp.com/channel/0029Vb8RLk6Bqbr1Wopspu3N"
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-border bg-card px-4 py-2 text-muted-fg transition-colors hover:border-accent hover:text-accent"
              >
                Channel WhatsApp ↗
              </a>
            </div>
          </div>
        </section>

        {/* Ekosistem */}
        <section className="mx-auto max-w-5xl px-4 py-10">
          <h2 className="font-mono text-xs uppercase tracking-wider text-muted-fg">
            Ekosistem
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {EKOSISTEM.map((e) => {
              const cls =
                "block h-full rounded-xl border border-border bg-card p-4 transition-colors hover:border-accent/60";
              return (
                <li key={e.title}>
                  {e.internal ? (
                    <Link href={e.href} className={cls}>
                      <span className="text-sm font-semibold">{e.title}</span>
                      <p className="mt-1 text-xs text-muted-fg">{e.desc}</p>
                    </Link>
                  ) : (
                    <a href={e.href} target="_blank" rel="noreferrer" className={cls}>
                      <span className="text-sm font-semibold">
                        {e.title} ↗
                      </span>
                      <p className="mt-1 text-xs text-muted-fg">{e.desc}</p>
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        {/* Arsip kode: cari + filter + grid */}
        <section className="mx-auto max-w-5xl px-4 pb-16">
          <h2 className="font-mono text-xs uppercase tracking-wider text-muted-fg">
            Arsip kode
          </h2>
          <div className="mt-4">
            <SearchFilter snippets={SNIPPETS} />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
