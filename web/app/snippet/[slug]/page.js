import Link from "next/link";
import { notFound } from "next/navigation";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { Header, Footer } from "../../chrome.jsx";
import CodeBlock from "../../CodeBlock.jsx";
import { SNIPPETS, findSnippet, rawUrl } from "../../snippets.js";

export function generateStaticParams() {
  return SNIPPETS.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }) {
  const snippet = findSnippet(params.slug);
  return { title: snippet ? `${snippet.title} — Scraper Hub` : "Snippet" };
}

export default async function SnippetPage({ params }) {
  const snippet = findSnippet(params.slug);
  if (!snippet) notFound();

  // baca kode asli dari folder src/ saat build — yang tampil kode beneran
  let code = `// gagal memuat src/${snippet.file} — lihat versi raw di GitHub`;
  try {
    code = await readFile(
      path.join(process.cwd(), "..", "src", snippet.file),
      "utf8"
    );
  } catch {
    /* fallback text di atas */
  }

  const other = SNIPPETS.filter((s) => s.slug !== snippet.slug).slice(0, 3);

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10">
        <p className="font-mono text-xs text-muted-fg">
          <Link href="/" className="hover:text-accent">
            koleksi
          </Link>{" "}
          / {snippet.slug}
        </p>

        <h1 className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">
          {snippet.title}
        </h1>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {snippet.tags.map((t) => (
            <span
              key={t}
              className="rounded-full bg-accent/10 px-2.5 py-0.5 font-mono text-xs text-accent"
            >
              {t}
            </span>
          ))}
        </div>

        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-fg">
          {snippet.desc}
        </p>

        {/* Tombol aksi ala halaman snippet */}
        <div className="mt-5 flex flex-wrap gap-2 font-mono text-xs">
          <a
            href={rawUrl(snippet.file)}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg border border-border bg-card px-4 py-2 text-muted-fg transition-colors hover:border-accent hover:text-accent"
          >
            Raw ↗
          </a>
          <a
            href={rawUrl(snippet.file)}
            download
            className="rounded-lg border border-border bg-card px-4 py-2 text-muted-fg transition-colors hover:border-accent hover:text-accent"
          >
            Download .js
          </a>
          <a
            href="https://github.com/hamzlinn/codeku-hammxd/tree/main/src"
            target="_blank"
            rel="noreferrer"
            className="rounded-lg border border-border bg-card px-4 py-2 text-muted-fg transition-colors hover:border-accent hover:text-accent"
          >
            Semua file ↗
          </a>
        </div>

        {/* Kode asli */}
        <div className="mt-6">
          <CodeBlock code={code} label={`src/${snippet.file}`} />
        </div>

        {/* Snippet lain */}
        <section className="mt-12">
          <h2 className="font-mono text-sm text-muted-fg">Snippet lainnya</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-3">
            {other.map((s) => (
              <li key={s.slug}>
                <Link
                  href={`/snippet/${s.slug}`}
                  className="block rounded-xl border border-border bg-card p-4 transition-colors hover:border-accent/60"
                >
                  <span className="text-xs font-semibold">{s.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <Footer />
    </div>
  );
}
