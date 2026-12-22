import Link from "next/link";

const NAV = [
  { href: "/", label: "Beranda" },
  { href: "/dashboard", label: "Dashboard" },
];

export function Header() {
  return (
    <header className="border-b border-border/60 bg-background/80 backdrop-blur sticky top-0 z-10">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link
          href="/"
          className="font-mono text-sm font-semibold tracking-tight text-accent"
        >
          ~/scraper-hub
        </Link>
        <nav className="flex gap-1 font-mono text-xs">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-md px-3 py-1.5 text-muted-fg transition-colors hover:bg-muted hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
          <a
            href="https://github.com/hamzlinn/codeku-hammxd"
            target="_blank"
            rel="noreferrer"
            className="rounded-md px-3 py-1.5 text-muted-fg transition-colors hover:bg-muted hover:text-foreground"
          >
            GitHub ↗
          </a>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-border/60 py-8">
      <div className="mx-auto max-w-5xl px-4 font-mono text-xs text-muted-fg">
        <p>
          scraper-hub · Node.js ≥18 · core tanpa dependency · MIT ·{" "}
          <a
            className="text-accent hover:underline"
            href="https://github.com/hamzlinn/codeku-hammxd"
            target="_blank"
            rel="noreferrer"
          >
            hamzlinn/codeku-hammxd
          </a>
        </p>
        <p className="mt-2">
          Gunakan sesuai kebutuhan pribadi dan hormati ToS serta hak cipta
          pemilik konten masing-masing platform.
        </p>
      </div>
    </footer>
  );
}
