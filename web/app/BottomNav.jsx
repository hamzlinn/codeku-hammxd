"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/", label: "Kode" },
  { href: "/request", label: "Request" },
  { href: "/owner", label: "Owner" },
];

/** Navigasi bawah ala app mobile — pil kaca melayang, item aktif disorot. */
export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="glass-nav fixed bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full px-2 py-1.5"
      aria-label="Navigasi utama"
    >
      {ITEMS.map((item) => {
        const active =
          item.href === "/"
            ? pathname === "/"
            : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
              active
                ? "bg-white/20 text-foreground"
                : "text-muted-fg hover:bg-white/10 hover:text-foreground"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
