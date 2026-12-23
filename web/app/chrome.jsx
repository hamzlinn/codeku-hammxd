import Link from "next/link";

const NAV = [
  { href: "/", label: "Kode" },
  { href: "/request", label: "Request" },
  { href: "/owner", label: "Owner" },
];

export function Header() {
  return (
    <div className="sticky top-3 z-20 flex justify-center px-4">
      <nav
        className="glass-nav flex w-full max-w-2xl items-center justify-between gap-1 rounded-full px-3 py-2"
        aria-label="Navigasi utama"
      >
        <Link
          href="/"
          className="rounded-full px-3 py-1.5 font-mono text-xs font-bold tracking-tight text-foreground"
        >
          HAMMXD CODE
        </Link>
        <div className="flex items-center gap-0.5 text-xs">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full px-3 py-1.5 text-muted-fg transition-colors hover:bg-white/10 hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
          <a
            href="https://github.com/hamzlinn/codeku-hammxd"
            target="_blank"
            rel="noreferrer"
            className="rounded-full px-3 py-1.5 text-muted-fg transition-colors hover:bg-white/10 hover:text-foreground"
          >
            GitHub ↗
          </a>
        </div>
      </nav>
    </div>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-white/10 py-8">
      <div className="mx-auto max-w-5xl px-4 text-xs text-muted-fg">
        <p>
          HAMMXD CODE · Node.js ≥18 · core tanpa dependency · MIT ·{" "}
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
