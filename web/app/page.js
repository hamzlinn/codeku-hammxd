import Link from "next/link";
import { Header, Footer } from "./chrome.jsx";

const PROVIDERS = [
  {
    name: "tiktokio",
    platform: "TikTok",
    desc: "MP4 with/without watermark, HD, MP3",
    note: "Plain fetch",
  },
  {
    name: "instadlp",
    platform: "Instagram",
    desc: "Video, foto carousel, thumbnail, metadata lengkap",
    note: "Plain fetch",
  },
  {
    name: "savetubeco",
    platform: "YouTube",
    desc: "MP4 per kualitas, MP3 via /download, thumbnail",
    note: "Headless Chromium",
  },
  {
    name: "savetube",
    platform: "Douyin",
    desc: "MP4, MP4 HD, MP3",
    note: "Plain fetch",
  },
  {
    name: "snapinsta",
    platform: "Instagram (fallback)",
    desc: "Foto semua ukuran, video reel",
    note: "Headless Chromium",
  },
  {
    name: "spotify",
    platform: "Spotify",
    desc: "Search, metadata, cover art, preview 30 detik resmi",
    note: "Tanpa download full-track",
  },
];

const STATS = [
  { label: "provider", value: "6" },
  { label: "platform", value: "5" },
  { label: "dependency core", value: "0" },
  { label: "node", value: "≥18" },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-5xl px-4 pt-20 pb-16">
          <p className="font-mono text-xs text-accent">
            $ npx scraper-hub &quot;https://...&quot; --json hasil.json
          </p>
          <h1 className="glow mt-4 max-w-3xl font-mono text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
            Satu scraper.
            <br />
            Lima platform.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-fg">
            Scraper multi-provider untuk TikTok, Instagram, YouTube, Douyin,
            dan metadata Spotify. Core Node.js tanpa dependency — situs yang
            butuh anti-bot dilewati pakai Chromium headless. Hasil rapi:
            judul, thumbnail, dan semua link download, siap diekspor JSON/CSV.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/dashboard"
              className="rounded-lg bg-accent px-5 py-2.5 font-mono text-sm font-semibold text-on-accent transition-colors hover:brightness-110"
            >
              Buka Dashboard →
            </Link>
            <a
              href="https://github.com/hamzlinn/codeku-hammxd"
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border border-border px-5 py-2.5 font-mono text-sm text-foreground transition-colors hover:bg-muted"
            >
              Lihat kode di GitHub
            </a>
          </div>

          {/* Stats */}
          <dl className="mt-14 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-4">
            {STATS.map((s) => (
              <div key={s.label} className="bg-card px-5 py-4">
                <dt className="font-mono text-xs text-muted-fg">{s.label}</dt>
                <dd className="glow mt-1 font-mono text-2xl font-bold text-accent">
                  {s.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Provider grid */}
        <section className="border-t border-border/60 bg-card/40">
          <div className="mx-auto max-w-5xl px-4 py-16">
            <h2 className="font-mono text-lg font-semibold">
              Provider yang didukung
            </h2>
            <p className="mt-1 font-mono text-xs text-muted-fg">
              auto-routing: URL ditentukan otomatis ke provider yang tepat
            </p>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {PROVIDERS.map((p) => (
                <li
                  key={p.name}
                  className="rounded-xl border border-border bg-card p-5 transition-colors hover:border-accent/50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-semibold text-accent">
                      {p.platform}
                    </span>
                    <span className="rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-muted-fg">
                      {p.note}
                    </span>
                  </div>
                  <p className="mt-3 font-mono text-xs text-muted-fg">
                    src/{p.name}.js
                  </p>
                  <p className="mt-2 text-sm leading-relaxed">{p.desc}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Cara pakai */}
        <section className="mx-auto max-w-5xl px-4 py-16">
          <h2 className="font-mono text-lg font-semibold">Dari terminal</h2>
          <pre className="mt-6 overflow-x-auto rounded-xl border border-border bg-card p-5 font-mono text-xs leading-relaxed text-muted-fg">
            <code>{`# satu url, provider otomatis
node src/cli.js "https://vt.tiktok.com/xxxx/"

# banyak url, simpan json + csv
node src/cli.js "url1" "url2" --json hasil.json --csv hasil.csv

# cari di spotify
node src/cli.js --search "rick astley" --limit 10

# baca inbox temporary generator.email
node src/cli.js --mail "nama@somoj.com"`}</code>
          </pre>
        </section>
      </main>

      <Footer />
    </div>
  );
}
