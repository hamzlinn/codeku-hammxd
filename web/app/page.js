import Link from "next/link";
import { Header, Footer } from "./chrome.jsx";
import CodeBlock from "./CodeBlock.jsx";

const RAW_BASE =
  "https://raw.githubusercontent.com/hamzlinn/codeku-hammxd/main";

const SNIPPET = `# Scraper Hub — multi-platform media scraper
# Core Node.js tanpa dependency (provider browser opsional pakai playwright-core)

# clone & jalankan
git clone https://github.com/hamzlinn/codeku-hammxd.git
cd codeku-hammxd

# satu url, provider otomatis
node src/cli.js "https://vt.tiktok.com/xxxx/"

# banyak url, simpan json + csv
node src/cli.js "url1" "url2" --json hasil.json --csv hasil.csv

# cari di spotify (metadata)
node src/cli.js --search "rick astley" --limit 10

# baca inbox temporary generator.email
node src/cli.js --mail "nama@somoj.com"`;

const TAGS = ["Scraper", "Downloader", "Node.js", "Zero-dependency core"];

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

/* ---- Credits — format header ala script komunitas ---- */
const CREDITS_HEADER = `/**
 * Name: Scraper Hub — Multi-platform Media Scraper
 * Creator: HammXD
 * Base: codeku.hammxd.my.id
 * Code: https://github.com/hamzlinn/codeku-hammxd.git
 * Channel: https://whatsapp.com/channel/0029Vb8RLk6Bqbr1Wopspu3N
 * Note: Error fix sendiri
 */`;

const CREDITS = {
  creator: { name: "HammXD", url: "https://github.com/hamzlinn" },
  base: { name: "codeku-hammxd", url: "https://github.com/hamzlinn/codeku-hammxd" },
  saluran: [
    { name: "WhatsApp Channel", url: "https://whatsapp.com/channel/0029Vb8RLk6Bqbr1Wopspu3N" },
  ],
  sumber: [
    { name: "tiktokio.com", url: "https://tiktokio.com" },
    { name: "instadlp.com", url: "https://instadlp.com" },
    { name: "savetube.io", url: "https://savetube.io" },
    { name: "savetube.co", url: "https://savetube.co" },
    { name: "snapinsta.to", url: "https://snapinsta.to" },
    { name: "generator.email", url: "https://generator.email" },
  ],
};

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="flex-1">
        {/* Kepala snippet */}
        <section className="border-b border-border bg-card">
          <div className="mx-auto max-w-5xl px-4 py-10">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Scraper Hub — Multi-platform Media Scraper
            </h1>
            <div className="mt-3 flex flex-wrap gap-2">
              {TAGS.map((t) => (
                <span
                  key={t}
                  className="rounded-full bg-accent/10 px-3 py-0.5 font-mono text-xs text-accent"
                >
                  {t}
                </span>
              ))}
            </div>

            {/* Tombol aksi ala halaman snippet */}
            <div className="mt-5 flex flex-wrap gap-2 font-mono text-xs">
              <Link
                href="/dashboard"
                className="rounded-lg bg-accent px-4 py-2 font-semibold text-on-accent transition-colors hover:opacity-90"
              >
                Buka Dashboard →
              </Link>
              <a
                href={`${RAW_BASE}/src/cli.js`}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-border bg-card px-4 py-2 text-muted-fg transition-colors hover:border-accent hover:text-accent"
              >
                Raw
              </a>
              <a
                href={`${RAW_BASE}/src/providers.js`}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-border bg-card px-4 py-2 text-muted-fg transition-colors hover:border-accent hover:text-accent"
              >
                Download .js
              </a>
              <a
                href="https://github.com/hamzlinn/codeku-hammxd"
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-border bg-card px-4 py-2 text-muted-fg transition-colors hover:border-accent hover:text-accent"
              >
                GitHub ↗
              </a>
            </div>

            <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {STATS.map((s) => (
                <div
                  key={s.label}
                  className="rounded-lg border border-border bg-background px-4 py-3"
                >
                  <dt className="font-mono text-xs text-muted-fg">{s.label}</dt>
                  <dd className="mt-1 font-mono text-2xl font-bold text-accent">
                    {s.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Snippet kode */}
        <section className="mx-auto max-w-5xl px-4 py-12">
          <h2 className="font-mono text-lg font-semibold">Instalasi &amp; pakai</h2>
          <p className="mt-1 text-sm text-muted-fg">
            Satu perintah per kebutuhan — provider dipilih otomatis dari URL.
          </p>
          <div className="mt-6">
            <CodeBlock code={SNIPPET} label="scraper-hub.sh" />
          </div>
        </section>

        {/* Provider grid */}
        <section className="border-t border-border bg-card">
          <div className="mx-auto max-w-5xl px-4 py-12">
            <h2 className="font-mono text-lg font-semibold">
              Provider yang didukung
            </h2>
            <p className="mt-1 text-sm text-muted-fg">
              auto-routing: URL ditentukan otomatis ke provider yang tepat
            </p>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {PROVIDERS.map((p) => (
                <li
                  key={p.name}
                  className="rounded-xl border border-border bg-background p-5 transition-colors hover:border-accent/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-semibold text-accent">
                      {p.platform}
                    </span>
                    <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] text-muted-fg">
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
        {/* Credits */}
        <section className="border-t border-border bg-card">
          <div className="mx-auto max-w-5xl px-4 py-12">
            <h2 className="font-mono text-lg font-semibold">Credits</h2>
            <div className="mt-6">
              <CodeBlock code={CREDITS_HEADER} label="credits.js" />
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-background p-5">
                <p className="font-mono text-xs text-muted-fg">Creator</p>
                <a
                  href={CREDITS.creator.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-block font-mono text-sm font-semibold text-accent hover:underline"
                >
                  {CREDITS.creator.name}
                </a>
              </div>
              <div className="rounded-xl border border-border bg-background p-5">
                <p className="font-mono text-xs text-muted-fg">Base / Repo</p>
                <a
                  href={CREDITS.base.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-block font-mono text-sm font-semibold text-accent hover:underline"
                >
                  {CREDITS.base.name}
                </a>
              </div>
              <div className="rounded-xl border border-border bg-background p-5">
                <p className="font-mono text-xs text-muted-fg">Saluran</p>
                <ul className="mt-2 space-y-1">
                  {CREDITS.saluran.map((s) =>
                    s.url ? (
                      <li key={s.name}>
                        <a
                          href={s.url}
                          target="_blank"
                          rel="noreferrer"
                          className="font-mono text-sm font-semibold text-accent hover:underline"
                        >
                          {s.name} ↗
                        </a>
                      </li>
                    ) : (
                      <li key={s.name} className="font-mono text-sm text-muted-fg">
                        {s.name}
                      </li>
                    )
                  )}
                </ul>
              </div>
            </div>
            <div className="mt-3 rounded-xl border border-border bg-background p-5">
              <p className="font-mono text-xs text-muted-fg">
                Sumber layanan (web yang di-scrape oleh provider masing-masing)
              </p>
              <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                {CREDITS.sumber.map((s) => (
                  <li key={s.name}>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-xs text-accent hover:underline"
                    >
                      {s.name} ↗
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
