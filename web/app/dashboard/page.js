"use client";

import { useState, useEffect } from "react";
import { Header, Footer } from "../chrome.jsx";

const ALL_PROVIDERS = [
  { value: "auto", label: "auto (deteksi dari URL)", browser: false },
  { value: "tiktokio", label: "tiktokio — TikTok", browser: false },
  { value: "instadlp", label: "instadlp — Instagram", browser: false },
  { value: "savetubeco", label: "savetubeco — YouTube", browser: true },
  { value: "savetube", label: "savetube — TikTok/Douyin", browser: false },
  { value: "spotify", label: "spotify — metadata & preview", browser: false },
  { value: "snapinsta", label: "snapinsta — Instagram (fallback)", browser: true },
];

const HISTORY_KEY = "scraper-hub-history";

function typeBadge(type) {
  const map = {
    video: "bg-accent/15 text-accent border-accent/30",
    photo: "bg-sky-400/15 text-sky-300 border-sky-400/30",
    audio: "bg-amber-400/15 text-amber-300 border-amber-400/30",
    image: "bg-slate-400/15 text-slate-300 border-slate-400/30",
  };
  return map[type] ?? "bg-muted text-muted-fg border-border";
}

function ResultCard({ data }) {
  const [copied, setCopied] = useState(null);

  const copy = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(url);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      /* clipboard bisa ditolak tanpa https/permission */
    }
  };

  return (
    <section className="glass mt-8 rounded-2xl p-5">
      <div className="flex flex-col gap-5 sm:flex-row">
        {data.thumbnail && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={data.thumbnail}
            alt={data.title || "thumbnail"}
            className="h-40 w-auto max-w-full shrink-0 rounded-lg border border-border object-cover"
            referrerPolicy="no-referrer"
          />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded border border-accent/30 bg-accent/15 px-2 py-0.5 font-mono text-xs text-accent">
              {data.provider}
            </span>
            {data.duration && (
              <span className="font-mono text-xs text-muted-fg">
                {data.duration}
              </span>
            )}
            {data.stats?.likes != null && (
              <span className="font-mono text-xs text-muted-fg">
                {Number(data.stats.likes).toLocaleString("id-ID")} likes
              </span>
            )}
          </div>
          <h2 className="mt-2 font-mono text-base font-semibold leading-snug break-words">
            {data.title || "(tanpa judul)"}
          </h2>
          {data.artists?.length > 0 && (
            <p className="mt-1 text-sm text-muted-fg">
              {data.artists.join(", ")}
            </p>
          )}
          <p className="mt-2 truncate font-mono text-xs text-muted-fg">
            {data.query}
          </p>
        </div>
      </div>

      <ul className="mt-5 divide-y divide-white/10 overflow-hidden rounded-xl border border-white/10">
        {data.links.map((link, i) => (
          <li
            key={i}
            className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:gap-3"
          >
            <span
              className={`w-fit rounded border px-2 py-0.5 font-mono text-[10px] uppercase ${typeBadge(link.type)}`}
            >
              {link.type}
            </span>
            <span className="font-mono text-xs text-muted-fg">
              {link.quality}
            </span>
            <a
              href={link.url}
              target="_blank"
              rel="noreferrer"
              className="min-w-0 flex-1 truncate font-mono text-xs text-foreground/80 hover:text-accent"
            >
              {link.url}
            </a>
            <button
              type="button"
              onClick={() => copy(link.url)}
              className="w-fit rounded-lg border border-white/15 bg-white/5 px-2 py-1 font-mono text-[10px] text-muted-fg transition-colors hover:border-accent/50 hover:text-accent"
            >
              {copied === link.url ? "tersalin" : "salin"}
            </button>
          </li>
        ))}
      </ul>

      {data.items?.length > 1 && (
        <p className="mt-3 font-mono text-xs text-muted-fg">
          {data.items.length} item di post ini (carousel)
        </p>
      )}
    </section>
  );
}

export default function DashboardPage() {
  const [url, setUrl] = useState("");
  const [browserEnabled, setBrowserEnabled] = useState(true);
  const [provider, setProvider] = useState("auto");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    // tanya server provider mana yang tersedia (di serverless, provider
    // berbasis browser dinonaktifkan lewat env SCRAPER_DISABLE_BROWSER)
    fetch("/api/scrape")
      .then((r) => (r.ok ? r.json() : null))
      .then((info) => {
        if (info && typeof info.browserEnabled === "boolean") {
          setBrowserEnabled(info.browserEnabled);
          // kalau user sudah memilih provider browser lalu server nonaktif,
          // kembalikan ke auto supaya tidak mengirim request yang pasti gagal
          setProvider((p) =>
            info.browserEnabled ? p : ["savetubeco", "snapinsta"].includes(p) ? "auto" : p
          );
        }
      })
      .catch(() => {});
    try {
      const saved = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]");
      if (Array.isArray(saved)) setHistory(saved.slice(0, 8));
    } catch {
      /* history rusak, abaikan */
    }
  }, []);

  const saveHistory = (data) => {
    const entry = {
      url: data.query,
      provider: data.provider,
      title: data.title,
      at: new Date().toISOString(),
    };
    const next = [entry, ...history.filter((h) => h.url !== entry.url)].slice(0, 8);
    setHistory(next);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch {
      /* storage penuh, abaikan */
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!url.trim() || loading) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim(), provider }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error ?? `HTTP ${res.status}`);
      }
      setResult(json.data);
      saveHistory(json.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="blob blob-emerald h-96 w-96 -top-20 right-0" />
        <div className="blob blob-blue h-80 w-80 top-1/2 -left-24" />
      </div>

      <div className="relative flex flex-1 flex-col">
        <Header />

        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
          <h1 className="font-mono text-2xl font-bold">
            Dashboard <span className="text-accent glow">scrape</span>
          </h1>
        <p className="mt-1 font-mono text-xs text-muted-fg">
          paste URL → provider dipilih otomatis → hasil + link download
        </p>
        {!browserEnabled && (
          <p className="mt-3 rounded-lg border border-border bg-muted/50 px-3 py-2 font-mono text-[11px] leading-relaxed text-muted-fg">
            mode serverless: provider berbasis browser (YouTube, snapinsta)
            tidak tersedia di sini — jalankan secara lokal untuk provider
            tersebut.
          </p>
        )}

        <form onSubmit={submit} className="mt-6 flex flex-col gap-3">
          <label htmlFor="url" className="font-mono text-xs text-muted-fg">
            URL video / post
          </label>
          <input
            id="url"
            type="url"
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://www.tiktok.com/@user/video/123"
            className="glass w-full rounded-xl px-4 py-3 font-mono text-sm placeholder:text-muted-fg/50"
          />
          <div className="flex flex-col gap-3 sm:flex-row">
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              aria-label="Provider"
              className="glass rounded-xl px-3 py-2.5 font-mono text-xs"
            >
              {ALL_PROVIDERS.filter((o) => o.browser === false || browserEnabled).map(
                (o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                )
              )}
            </select>
            <button
              type="submit"
              disabled={loading || !url.trim()}
              className="rounded-xl bg-accent px-6 py-2.5 font-mono text-sm font-semibold text-on-accent shadow-[0_8px_30px_rgb(34,197,94,0.25)] transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
            >
              {loading ? "scraping…" : "scrape"}
            </button>
          </div>
        </form>

        {error && (
          <p
            role="alert"
            className="glass mt-5 rounded-xl border-destructive/40 bg-destructive/10 px-4 py-3 font-mono text-xs text-destructive"
          >
            error: {error}
          </p>
        )}

        {loading && (
          <p className="mt-8 font-mono text-xs text-muted-fg" aria-live="polite">
            menghubungi provider…<span className="animate-pulse">▮</span>
          </p>
        )}

        {result && <ResultCard data={result} />}

        {history.length > 0 && (
          <section className="mt-10">
            <h2 className="font-mono text-xs text-muted-fg">riwayat (lokal)</h2>
            <ul className="mt-3 divide-y divide-white/10 rounded-xl glass">
              {history.map((h) => (
                <li key={h.url} className="flex items-center gap-3 px-4 py-2.5">
                  <span className="rounded border border-accent/30 bg-accent/15 px-1.5 py-0.5 font-mono text-[10px] text-accent">
                    {h.provider}
                  </span>
                  <button
                    type="button"
                    onClick={() => setUrl(h.url)}
                    className="min-w-0 flex-1 truncate text-left font-mono text-xs text-muted-fg hover:text-accent"
                    title={h.url}
                  >
                    {h.title || h.url}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>

      <Footer />
      </div>
    </div>
  );
}
