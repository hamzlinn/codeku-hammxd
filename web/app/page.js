import Link from "next/link";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { Header, Footer } from "./chrome.jsx";
import SearchFilter from "./SearchFilter.jsx";
import { SNIPPETS } from "./snippets.js";

export const metadata = {
  title: "HammXD Code — Kumpulan snippet scraper",
};

/** Baca preview kode tiap file: lewati header credit, ambil kode aslinya */
async function withPreviews(snippets) {
  return Promise.all(
    snippets.map(async (s) => {
      let preview = [];
      try {
        const code = await readFile(
          path.join(process.cwd(), "..", "src", s.file),
          "utf8"
        );
        // buang blok komentar header credit di awal file
        const body = code.replace(/^\/\*\*[\s\S]*?\*\/\s*/, "");
        preview = body.split("\n").filter((l) => l.trim()).slice(0, 14);
      } catch {
        /* file tidak terbaca: thumbnail kosong */
      }
      return { ...s, preview };
    })
  );
}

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
    href: "https://whatsapp.com/channel/0029Vb8RLk6Bqbr1Wopspu3N",
    title: "Channel WhatsApp",
    desc: "kabar & update terbaru",
    internal: false,
  },
];

export default async function HomePage() {
  const snippets = await withPreviews(SNIPPETS);

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      {/* ambient blobs liquid glass */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="blob blob-blue h-[28rem] w-[28rem] -top-40 -left-24" />
        <div className="blob blob-purple h-96 w-96 top-1/3 -right-28" />
        <div className="blob blob-teal h-80 w-80 bottom-0 left-1/4" />
      </div>

      <div className="relative flex flex-1 flex-col">
        <Header />

      <main className="flex-1">
        {/* Intro */}
        <section className="border-b border-2 border-black glass">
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
                href="/request"
                className="rounded-lg bg-foreground px-4 py-2 font-semibold text-background transition-opacity hover:opacity-85"
              >
                Request Kode 
              </Link>
              <a
                href="https://whatsapp.com/channel/0029Vb8RLk6Bqbr1Wopspu3N"
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-2 border-black glass px-4 py-2 text-muted-fg transition-colors hover:shadow-[3px_3px_0_#0a0a0a] hover:-translate-y-0.5"
              >
                Channel WhatsApp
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
                "block h-full rounded-xl border border-2 border-black glass p-4 transition-colors hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#0a0a0a]";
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
                        {e.title}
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
            <SearchFilter snippets={snippets} />
          </div>
        </section>
      </main>

        <Footer />
      </div>
    </div>
  );
}
