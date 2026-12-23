import Link from "next/link";
import { Header, Footer } from "../chrome.jsx";

export const metadata = {
  title: "Owner — Scraper Hub",
};

export default function OwnerPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
        <h1 className="text-2xl font-semibold tracking-tight">Owner</h1>

        <div className="mt-6 rounded-xl border border-2 border-black glass p-6">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-accent/10 font-mono text-lg font-bold text-accent">
              HX
            </div>
            <div>
              <p className="text-lg font-semibold">HammXD</p>
              <p className="font-mono text-xs text-muted-fg">
                creator of Scraper Hub · codeku-hammxd
              </p>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted-fg">
            Scraper Hub dibangun HammXD dari nol: membedah API satu per satu,
            dari TikTok sampai inbox temporary, sebagai proyek belajar scraping
            dan pengembangan web. Semua kode terbuka di GitHub.
          </p>
          <div className="mt-5 flex flex-wrap gap-2 font-mono text-xs">
            <a
              href="https://github.com/hamzlinn"
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border border-2 border-black px-4 py-2 text-muted-fg transition-colors hover:shadow-[3px_3px_0_#0a0a0a] hover:-translate-y-0.5"
            >
              GitHub
            </a>
            <a
              href="https://whatsapp.com/channel/0029Vb8RLk6Bqbr1Wopspu3N"
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border border-2 border-black px-4 py-2 text-muted-fg transition-colors hover:shadow-[3px_3px_0_#0a0a0a] hover:-translate-y-0.5"
            >
              WhatsApp Channel
            </a>
          </div>
        </div>

        {/* Credit header ala komunitas */}
        <div className="mt-8">
          <h2 className="font-mono text-sm text-muted-fg">Credit header</h2>
          <div className="code-dark mt-3 rounded-xl p-5 font-mono text-xs leading-relaxed">
            <code>{`/**
 * Name: Scraper Hub
 * Creator: HammXD
 * Base: codeku.hammxd.my.id
 * Code: https://codeku.hammxd.my.id
 * Saluran: https://whatsapp.com/channel/0029Vb8RLk6Bqbr1Wopspu3N
 * Note: error fix sendiri
 */`}</code>
          </div>
          <Link href="/" className="mt-3 inline-block font-mono text-xs text-accent hover:underline">
            kembali ke koleksi
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
