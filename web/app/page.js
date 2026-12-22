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
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      {/* ambient blobs — sumber cahaya untuk glass panels */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="blob blob-emerald h-96 w-96 -top-24 -left-24" />
        <div className="blob blob-blue h-[28rem] w-[28rem] top-1/3 -right-32" />
        <div className="blob blob-violet h-80 w-80 bottom-0 left-1/3" />
      </div>

      <div className="relative flex flex-1 flex-col">
        <Header />

        <main className="flex-1">
          {/* Hero */}
          <section className="mx-auto max-w-5xl px-4 pt-24 pb-20">
            <p className="inline-block rounded-full glass px-4 py-1.5 font-mono text-xs text-accent">
              $ npx scraper-hub &quot;https://...&quot; --json hasil.json
            </p>
            <h1 className="mt-6 max-w-3xl font-mono text-5xl font-bold leading-[1.05] tracking-tight sm:text-7xl">
              Satu scraper.
              <br />
              <span className="text-gradient glow">Lima platform.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-fg">
              Scraper multi-provider untuk TikTok, Instagram, YouTube, Douyin,
              dan metadata Spotify. Core Node.js tanpa dependency — situs yang
              butuh anti-bot dilewati pakai Chromium headless. Hasil rapi:
              judul, thumbnail, dan semua link download, siap diekspor JSON/CSV.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link
                href="/dashboard"
                className="rounded-xl bg-accent px-6 py-3 font-mono text-sm font-semibold text-on-accent shadow-[0_8px_30px_rgb(34,197,94,0.25)] transition-transform hover:-translate-y-0.5"
              >
                Buka Dashboard →
              </Link>
              <a
                href="https://github.com/hamzlinn/codeku-hammxd"
                target="_blank"
                rel="noreferrer"
                className="glass rounded-xl px-6 py-3 font-mono text-sm text-foreground transition-colors hover:bg-white/10"
              >
                Lihat kode di GitHub
              </a>
            </div>

            {/* Stats — glass tiles */}
            <dl className="mt-16 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {STATS.map((s) => (
                <div key={s.label} className="glass rounded-2xl px-5 py-5">
                  <dt className="font-mono text-xs text-muted-fg">{s.label}</dt>
                  <dd className="glow mt-2 font-mono text-3xl font-bold text-accent">
                    {s.value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Provider grid */}
          <section className="mx-auto max-w-5xl px-4 pb-20">
            <h2 className="font-mono text-2xl font-semibold">
              Provider yang didukung
            </h2>
            <p className="mt-1 font-mono text-xs text-muted-fg">
              auto-routing: URL ditentukan otomatis ke provider yang tepat
            </p>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {PROVIDERS.map((p) => (
                <li
                  key={p.name}
                  className="glass rounded-2xl p-5 transition-all hover:-translate-y-1 hover:bg-white/10"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-semibold text-accent">
                      {p.platform}
                    </span>
                    <span className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-muted-fg">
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
          </section>

          {/* Cara pakai */}
          <section className="mx-auto max-w-5xl px-4 pb-24">
            <h2 className="font-mono text-2xl font-semibold">Dari terminal</h2>
            <pre className="glass mt-6 overflow-x-auto rounded-2xl p-6 font-mono text-xs leading-relaxed text-muted-fg">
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
    </div>
  );
}
