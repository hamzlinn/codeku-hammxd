import { Header, Footer } from "../chrome.jsx";

export const metadata = {
  title: "HammXD API — dokumentasi",
};

const BASE = "https://codeku.hammxd.my.id";

export default function ApiDocsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
        <h1 className="text-2xl font-semibold tracking-tight">
          HammXD API — rest api gratis
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-fg">
          API dashboard scraper ini terbuka untuk publik, tanpa key. Gunakan
          dengan bijak: hormati rate limit dan ToS layanan sumber.
        </p>

        {/* Endpoint utama */}
        <section className="mt-8 rounded-xl border border-border bg-card p-5">
          <h2 className="font-mono text-sm font-semibold">
            POST /api/scrape
          </h2>
          <p className="mt-2 text-sm text-muted-fg">
            Scrape satu URL. Provider dipilih otomatis, atau dipaksa lewat
            field <code className="font-mono">provider</code>.
          </p>

          <h3 className="mt-4 font-mono text-xs uppercase tracking-wider text-muted-fg">
            Request body
          </h3>
          <pre className="code-dark mt-2 overflow-x-auto rounded-lg p-4 font-mono text-xs leading-relaxed">
            <code>{`{
  "url": "https://vt.tiktok.com/xxxx/",   // wajib
  "provider": "auto"                       // opsional: auto | tiktokio | instadlp | savetube | spotify
}`}</code>
          </pre>

          <h3 className="mt-4 font-mono text-xs uppercase tracking-wider text-muted-fg">
            Contoh
          </h3>
          <pre className="code-dark mt-2 overflow-x-auto rounded-lg p-4 font-mono text-xs leading-relaxed">
            <code>{`curl -X POST ${BASE}/api/scrape \\
  -H "Content-Type: application/json" \\
  --data '{"url":"https://vt.tiktok.com/xxxx/"}'`}</code>
          </pre>

          <h3 className="mt-4 font-mono text-xs uppercase tracking-wider text-muted-fg">
            Respons sukses
          </h3>
          <pre className="code-dark mt-2 overflow-x-auto rounded-lg p-4 font-mono text-xs leading-relaxed">
            <code>{`{
  "ok": true,
  "data": {
    "provider": "tiktokio",
    "query": "https://...",
    "title": "judul video",
    "thumbnail": "https://...",
    "links": [
      { "label": "Download MP4 HD", "type": "mp4", "quality": "hd", "url": "https://..." }
    ],
    "scrapedAt": "2026-12-22T10:00:00.000Z"
  }
}`}</code>
          </pre>

          <h3 className="mt-4 font-mono text-xs uppercase tracking-wider text-muted-fg">
            Respons gagal
          </h3>
          <pre className="code-dark mt-2 overflow-x-auto rounded-lg p-4 font-mono text-xs leading-relaxed">
            <code>{`{ "error": "pesan penyebab" }   // HTTP 400/422`}</code>
          </pre>
        </section>

        {/* Daftar provider */}
        <section className="mt-4 rounded-xl border border-border bg-card p-5">
          <h2 className="font-mono text-sm font-semibold">Provider</h2>
          <ul className="mt-3 space-y-1 font-mono text-xs text-muted-fg">
            <li>
              <code className="text-foreground">tiktokio</code> — TikTok (MP4
              no-watermark, HD, watermark, MP3)
            </li>
            <li>
              <code className="text-foreground">instadlp</code> — Instagram
              (video, foto carousel, thumbnail, metadata)
            </li>
            <li>
              <code className="text-foreground">savetube</code> — TikTok/Douyin
              (MP4, MP4 HD, MP3)
            </li>
            <li>
              <code className="text-foreground">spotify</code> — metadata,
              cover art, preview 30 detik (tanpa download full-track)
            </li>
            <li>
              <code className="text-foreground">savetubeco</code> ·{" "}
              <code className="text-foreground">snapinsta</code> — hanya jalan
              di environment dengan Chromium (nonaktif di serverless)
            </li>
          </ul>
          <p className="mt-3 text-xs text-muted-fg">
            Cek ketersediaan live:{" "}
            <a
              href={`${BASE}/api/scrape`}
              className="font-mono text-accent hover:underline"
            >
              GET /api/scrape
            </a>
          </p>
        </section>

        {/* Catatan */}
        <section className="mt-4 rounded-xl border border-border bg-card p-5">
          <h2 className="font-mono text-sm font-semibold">Catatan</h2>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-xs leading-relaxed text-muted-fg">
            <li>Batas waktu server: 60 detik per request.</li>
            <li>
              Untuk inbox temporary generator.email, gunakan CLI:{" "}
              <code className="font-mono">node src/cli.js --mail &quot;nama@domain&quot;</code>
            </li>
            <li>
              Rate limit sumber berlaku — kalau mendapat error 429, tunggu
              sejenak lalu coba lagi.
            </li>
          </ul>
        </section>
      </main>

      <Footer />
    </div>
  );
}
