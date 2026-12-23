import Link from "next/link";
import BottomNav from "./BottomNav.jsx";

export function Header() {
  return (
    <header className="flex items-center justify-between px-4 pt-5 pb-1">
      <Link href="/" className="font-mono text-sm font-bold tracking-tight">
        HAMMXD CODE
      </Link>
      <a
        href="https://github.com/hamzlinn/codeku-hammxd"
        target="_blank"
        rel="noreferrer"
        className="font-mono text-xs text-muted-fg transition-colors hover:text-foreground"
      >
        GitHub
      </a>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-2 border-black py-8">
      <BottomNav />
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
